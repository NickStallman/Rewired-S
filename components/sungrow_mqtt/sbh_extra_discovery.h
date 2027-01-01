#pragma once

#include <bitset>
#include <cstddef>
#include <cstdint>
#include <limits>
#include <string_view>

namespace esphome::sungrow_mqtt {

struct SbhExtraSignal {
  uint16_t wire;
  const char *name;
  const char *slug;
};

constexpr SbhExtraSignal SBH_EXTRA_SIGNALS[] = {
    {19804, "BCU 19804 raw U32", "bcu_19804_raw_u32"},
    {19806, "BCU 19806 raw U32", "bcu_19806_raw_u32"},
    {19808, "BCU 19808 raw U32", "bcu_19808_raw_u32"},
    {19810, "BCU 19810 raw U32", "bcu_19810_raw_u32"},
    {19812, "BCU 19812 raw U32", "bcu_19812_raw_u32"},
    {19820, "BCU 19820 raw U32", "bcu_19820_raw_u32"},
    {19822, "BCU 19822 raw U32", "bcu_19822_raw_u32"},
    {19824, "BCU 19824 raw U32", "bcu_19824_raw_u32"},
    {19826, "BCU 19826 raw U32", "bcu_19826_raw_u32"},
    {19828, "BCU 19828 raw U32", "bcu_19828_raw_u32"},
    {19938, "BCU 19938 raw U32", "bcu_19938_raw_u32"},
    {19940, "BCU 19940 raw U32", "bcu_19940_raw_u32"},
    {19942, "BCU 19942 raw U32", "bcu_19942_raw_u32"},
};
constexpr size_t SBH_EXTRA_COUNT = sizeof(SBH_EXTRA_SIGNALS) / sizeof(SBH_EXTRA_SIGNALS[0]);
constexpr uint32_t SBH_EXTRA_REFRESH_MS = 10000;
constexpr uint8_t SBH_EXTRA_EXPIRE_SECONDS = 25;

// The diagnostic source returns true only for an available value at the requested wire address.
using SbhExtraProvider = bool (*)(uint16_t wire, uint32_t &value);

inline bool parse_sbh_extra_value(std::string_view text, uint32_t &value) {
  if (text.empty() || text.size() > 10)
    return false;
  uint64_t number = 0;
  for (char c : text) {
    if (c < '0' || c > '9')
      return false;
    number = number * 10 + static_cast<unsigned>(c - '0');
  }
  if (number >= std::numeric_limits<uint32_t>::max())  // all-ones sentinel
    return false;
  value = static_cast<uint32_t>(number);
  return true;
}

// The existing MQTT loop calls this only for an opted-in, settled and online battery.
// One signal per iteration leaves the regular publication path and its outbox pacing intact.
class SbhExtraCycle {
 public:
  void reset() {
    this->configured_.reset();
    this->cursor_ = 0;
    this->started_ = false;
  }

  template<typename Configure, typename Publish>
  void step(uint32_t now, SbhExtraProvider provider, Configure configure, Publish publish) {
    if (this->cursor_ == SBH_EXTRA_COUNT) {
      if (now - this->last_start_ < SBH_EXTRA_REFRESH_MS)
        return;
      this->cursor_ = 0;
      this->started_ = false;
    }
    if (!this->started_) {
      this->last_start_ = now;
      this->started_ = true;
    }
    const auto &signal = SBH_EXTRA_SIGNALS[this->cursor_];
    uint32_t value = 0;
    if (provider(signal.wire, value)) {
      if (!this->configured_[this->cursor_]) {
        if (!configure(signal))
          return;
        this->configured_.set(this->cursor_);
      }
      if (!publish(signal, value))
        return;
    }
    this->cursor_++;
  }

 protected:
  std::bitset<SBH_EXTRA_COUNT> configured_;
  size_t cursor_{0};
  uint32_t last_start_{0};
  bool started_{false};
};

}  // namespace esphome::sungrow_mqtt
