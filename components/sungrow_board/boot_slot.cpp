// IDF side of "Boot other slot" (boot_slot.h): slot descriptors and THE otadata write.
// esp_ota_set_boot_partition() verifies the target image and then rewrites one otadata sector; it
// never touches the app slots, nvs, the partition table, the bootloader or the external flash.
#include "boot_slot.h"
#include "sungrow_board.h"

#include <cinttypes>
#include <cstdio>

#include <esp_ota_ops.h>

#include "esphome/core/application.h"
#include "esphome/core/helpers.h"
#include "esphome/core/log.h"

namespace esphome {
namespace sungrow_board {

static const char *const TAG = "sungrow_board";

static void fill_slot(const esp_partition_t *p, SlotInfo *out) {
  *out = SlotInfo{};
  if (p == nullptr)
    return;
  out->present = true;
  std::snprintf(out->label, sizeof(out->label), "%s", p->label);
  out->address = p->address;
  esp_app_desc_t d;
  if (esp_ota_get_partition_description(p, &d) != ESP_OK)
    return;
  out->valid_image = true;
  std::snprintf(out->project, sizeof(out->project), "%.*s", static_cast<int>(sizeof(d.project_name)), d.project_name);
  std::snprintf(out->version, sizeof(out->version), "%.*s", static_cast<int>(sizeof(d.version)), d.version);
  std::snprintf(out->idf, sizeof(out->idf), "%.*s", static_cast<int>(sizeof(d.idf_ver)), d.idf_ver);
}

SlotInfo read_running_slot() {
  SlotInfo s;
  fill_slot(esp_ota_get_running_partition(), &s);
  return s;
}

SlotInfo read_other_slot() {
  SlotInfo s;
  const esp_partition_t *run = esp_ota_get_running_partition();
  const esp_partition_t *other = esp_ota_get_next_update_partition(nullptr);
  if (run == nullptr || other == nullptr || other->address == run->address)
    return s;  // no other OTA slot
  fill_slot(other, &s);
  return s;
}

BootSwitchVerdict switch_boot_to_other_slot() {
  const SlotInfo other = read_other_slot();
  const BootSwitchVerdict v = check_boot_switch(true, other);
  if (v != BootSwitchVerdict::OK) {
    ESP_LOGE(TAG, "boot_other_slot refused: %s", boot_switch_verdict_text(v));
    return v;
  }
  const esp_partition_t *target = esp_ota_get_next_update_partition(nullptr);
  const esp_partition_t *run = esp_ota_get_running_partition();
  ESP_LOGW(TAG, "boot_other_slot: switching boot partition %s -> %s @0x%" PRIX32 " (app '%s' %s, IDF %s)",
           run != nullptr ? run->label : "?", other.label, other.address, other.project, other.version, other.idf);
  const esp_err_t err = esp_ota_set_boot_partition(target);  // verifies the image, writes otadata only
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "boot_other_slot: esp_ota_set_boot_partition failed: %s", esp_err_to_name(err));
    return BootSwitchVerdict::SET_FAILED;
  }
  ESP_LOGW(TAG, "boot_other_slot: otadata updated; the caller restarts the board", other.label);
  return BootSwitchVerdict::OK;
}

// ---- SungrowBoard glue ----

void SungrowBoard::arm_boot_switch(bool on) {
  this->boot_guard_.arm(on);
  if (on)
    ESP_LOGW(TAG, "Boot switch ARMED: the next 'Boot other slot' rewrites otadata and reboots");
}

bool SungrowBoard::store_boot_retries_(uint32_t left) {
  this->boot_retry_data_ = {BOOT_RETRY_MAGIC, left};
  return this->boot_retry_pref_.save(&this->boot_retry_data_) && global_preferences->sync();
}

void SungrowBoard::boot_retry_setup_() {
  this->boot_retry_pref_ = global_preferences->make_preference<BootRetryPref>(fnv1_hash("sungrow_board_boot_retry"), true);
  if (!this->boot_retry_pref_.load(&this->boot_retry_data_) || this->boot_retry_data_.left == 0)
    return;
  const SlotInfo other = read_other_slot();
  esp_ota_img_states_t state = ESP_OTA_IMG_UNDEFINED;
  const esp_partition_t *target = esp_ota_get_next_update_partition(nullptr);
  const bool aborted = other.valid_image && target != nullptr &&
                       esp_ota_get_state_partition(target, &state) == ESP_OK && state == ESP_OTA_IMG_ABORTED;
  this->boot_retries_ = boot_retries_due(this->boot_retry_data_, aborted, is_stock_version_string(other.version));
  if (this->boot_retries_ == 0) {
    this->store_boot_retries_(0);
    return;
  }
  ESP_LOGW(TAG, "The stock app did not start in time, %" PRIu32 " retries left", this->boot_retries_);
  this->set_timeout("boot_retry", BOOT_RETRY_DELAY_MS, [this]() {
    // Count first: without a stored count the retries would not be bounded.
    // boot_retries_ stays set until the restart, so that the web page keeps waiting.
    if (!this->store_boot_retries_(this->boot_retries_ - 1)) {
      ESP_LOGE(TAG, "Boot retry dropped: the count could not be stored");
      this->boot_retries_ = 0;
      return;
    }
    if (this->boot_other_slot_(true) != BootSwitchVerdict::OK) {
      // No restart follows: a count left behind would switch after some later restart.
      this->boot_retries_ = 0;
      this->store_boot_retries_(0);
    }
  });
}

BootSwitchVerdict SungrowBoard::boot_other_slot(bool confirmed) {
  // A refused request must never persist an automatic boot or cancel a pending one.
  if (!confirmed && !this->boot_guard_.armed())
    return BootSwitchVerdict::NOT_ARMED;
  // A new request replaces a retry that still waits.
  this->cancel_timeout("boot_retry");
  this->boot_retries_ = 0;
  const BootSwitchVerdict v = this->boot_other_slot_(confirmed, true);
  if (v != BootSwitchVerdict::OK && this->boot_retry_data_.left != 0)
    this->store_boot_retries_(0);
  return v;
}

BootSwitchVerdict SungrowBoard::boot_other_slot_(bool confirmed, bool manual) {
  const bool armed = this->boot_guard_.take() || confirmed;
  const SlotInfo other = read_other_slot();
  const BootSwitchVerdict pre = check_boot_switch(armed, other);
#ifdef USE_SWITCH
  if (this->boot_switch_ != nullptr && this->boot_switch_->state)
    this->boot_switch_->publish_state(false);  // one shot, whatever the outcome
#endif
  if (pre != BootSwitchVerdict::OK) {
    ESP_LOGW(TAG, "boot_other_slot refused: %s", boot_switch_verdict_text(pre));
    return pre;
  }
  const BootSwitchVerdict v = switch_boot_to_other_slot();
  if (v == BootSwitchVerdict::OK) {
    // Only arm a fresh retry budget once the selector was updated. A reset
    // before that must not turn a previous ABORTED slot into a new request.
    if (manual && !this->store_boot_retries_(is_stock_version_string(other.version) ? BOOT_RETRIES : 0))
      ESP_LOGW(TAG, "Could not persist the new boot retry count");
    ESP_LOGW(TAG, "Rebooting into the other slot in 3 s");
    this->set_timeout("boot_switch", 3000, []() { App.safe_reboot(); });
  }
  return v;
}

#ifdef USE_SWITCH
void BootSwitchArmSwitch::setup() {
  // ALWAYS_OFF restore mode: the switch starts off on every boot (get_initial_state_with_restore_mode
  // yields false); never arm from a restored state.
  this->publish_state(false);
}
void BootSwitchArmSwitch::dump_config() { LOG_SWITCH("", "Allow boot switch", this); }
void BootSwitchArmSwitch::write_state(bool state) {
  this->parent_->arm_boot_switch(state);
  this->publish_state(state);
}
#endif

#ifdef USE_BUTTON
void BootOtherSlotButton::press_action() { this->parent_->boot_other_slot(false); }
#endif

}  // namespace sungrow_board
}  // namespace esphome
