#pragma once
// sungrow_csip: a direct CSIP-AUS (SA TS 5573 / IEEE 2030.5) client for the WiNet dongles.
//
// Polls the utility server the dongle was given (the utility's handbook provides the base URL
// and the client certificate/key): DeviceCapability -> Time -> EndDevice -> FunctionSetAssignments
// -> DERPrograms -> DERControls + DefaultDERControl. The control that applies now (interval and
// primacy) is enacted on the inverter through sungrow_control: site export (opModExpLimW) and
// maximum active power (opModMaxLimW) become the string inverter's power limitation (5007/5008,
// 0.1 %), opModConnect / opModEnergize become start/stop (5006). Import, generation and load
// limits have no string-inverter equivalent; they are parsed and ignored.
// DERControlResponses are POSTed to the control's replyTo URL; DERCapability, DERSettings and
// DERStatus are PUT to the links of the server's DER resource. docs/csip_aus.md has the details
// and the limitations.
//
// The HTTPS exchanges run in a short-lived worker task (TLS takes seconds and the loop task has
// a watchdog); the loop task applies the resulting commands and publishes status.

#include <atomic>
#include <cstdint>
#include <map>
#include <string>

#include "esphome/core/component.h"
#include "esphome/core/defines.h"
#include "csip_core.h"
#include "csip_settings.h"

#ifdef USE_TEXT_SENSOR
#include "esphome/components/text_sensor/text_sensor.h"
#endif
#ifdef CSIP_AUS_BIND_CONTROL
#include "../sungrow_control/sungrow_control.h"
#endif

namespace esphome::csip_aus {

/// One poll's result, handed from the worker task to the loop.
struct PollResult {
  bool ok{false};
  bool has_control{false};
  Control control;
  int64_t now{0};
  std::string error;
};

class SungrowCsip : public Component {
 public:
  void setup() override;
  void loop() override;
  void dump_config() override;
  float get_setup_priority() const override { return setup_priority::AFTER_WIFI; }

  // ---- configuration (generated code) ---------------------------------------------------------
  void set_base_url(const char *url) { this->base_url_ = url != nullptr ? url : ""; }
  void set_client_cert(const char *pem) { this->client_cert_ = pem != nullptr ? pem : ""; }
  void set_client_key(const char *pem) { this->client_key_ = pem != nullptr ? pem : ""; }
  void set_ca_cert(const char *pem) { this->ca_cert_ = pem != nullptr ? pem : ""; }
  void set_lfdi(const char *lfdi) { this->lfdi_ = lfdi != nullptr ? lfdi : ""; }
  void set_poll_interval(uint32_t ms) { this->poll_ms_ = ms; }
  void set_device(uint8_t device) { this->device_ = device; }
  void set_rated_w(double w) { this->rated_w_ = w; }
  void set_set_grad_w(int v) { this->set_grad_w_ = v; }
  void set_csip_namespace(const char *ns) { this->csip_ns_ = ns != nullptr ? ns : ""; }
  void set_enabled(bool on) { this->enabled_ = on; }
  /// Pre-built images: take base_url / certificates / rating from NVS (POST /api/csip_settings)
  /// instead of YAML. Starts unconfigured and idle until settings are stored.
  void set_runtime_settings(bool on) { this->runtime_settings_ = on; }
#ifdef CSIP_AUS_BIND_CONTROL
  void set_control(sungrow_control::SungrowControl *c) { this->control_ = c; }
#endif
#ifdef USE_TEXT_SENSOR
  void set_state_sensor(text_sensor::TextSensor *s) { this->state_sensor_ = s; }
  void set_active_control_sensor(text_sensor::TextSensor *s) { this->active_control_sensor_ = s; }
  void set_last_error_sensor(text_sensor::TextSensor *s) { this->last_error_sensor_ = s; }
#endif

  // ---- status (web / diagnostics) ------------------------------------------------------------
  /// "unconfigured", "idle", "polling", "active", "error".
  const char *state() const { return this->state_; }
  const std::string &active_control() const { return this->active_control_; }
  const std::string &last_error() const { return this->last_error_; }
  uint32_t polls() const { return this->polls_; }
  bool enabled() const { return this->enabled_; }
  bool runtime_settings() const { return this->runtime_settings_; }
  /// GET /api/csip_settings: status without secrets.
  std::string settings_json() const;
  /// POST /api/csip_settings: parse, validate, store in NVS and apply on the next loop tick.
  /// False (with `why`) when runtime settings are not compiled in or the body is invalid.
  bool apply_settings_body(const std::string &body, std::string *why);

 protected:
  static void poll_task_(void *arg);
  void poll_once_();
  void apply_(const PollResult &r);
  void publish_();
  bool configure_(const RuntimeSettings &s);
  void apply_pending_();
  bool save_runtime_(const RuntimeSettings &s, std::string *why);
  bool load_runtime_(RuntimeSettings *s);
  std::string lfdi_from_cert_() const;

  std::string base_url_;
  std::string client_cert_, client_key_, ca_cert_;
  std::string lfdi_;
  uint32_t poll_ms_{30000};
  uint8_t device_{0};
  double rated_w_{5000};
  int set_grad_w_{100};
  std::string csip_ns_{"https://csipaus.org/ns"};
  bool enabled_{true};
  bool runtime_settings_{false};
  bool configured_{false};
  bool settings_pending_{false};
  bool settings_from_runtime_{false};
  RuntimeSettings pending_;

  // Worker task hand-off; result_ is written by the worker before poll_done_ is released.
  std::atomic<bool> poll_running_{false};
  std::atomic<bool> poll_done_{false};
  PollResult result_;
  ResponseState responses_;  ///< worker-owned between polls
  std::string der_cap_url_, der_set_url_, der_status_url_;  ///< worker-owned
  bool der_discovered_{false};
  bool der_cap_put_{false}, der_set_put_{false};
  bool status_sent_{false};
  int64_t last_status_ts_{0};
  bool last_status_connected_{true};
  std::atomic<bool> connected_{true};  ///< written by the loop, read by the worker

  // Loop-owned.
  AppliedState applied_;
  const char *state_{"idle"};
  std::string active_control_;
  std::string last_error_;
  uint32_t polls_{0};
  bool polled_once_{false};
  uint32_t next_poll_ms_{0};

#ifdef CSIP_AUS_BIND_CONTROL
  sungrow_control::SungrowControl *control_{nullptr};
#endif
#ifdef USE_TEXT_SENSOR
  text_sensor::TextSensor *state_sensor_{nullptr};
  text_sensor::TextSensor *active_control_sensor_{nullptr};
  text_sensor::TextSensor *last_error_sensor_{nullptr};
  std::string pub_state_, pub_active_, pub_error_;
#endif
};

}  // namespace esphome::csip_aus
