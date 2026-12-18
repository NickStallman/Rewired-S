#pragma once
// CSIP-AUS (SA TS 5573 / IEEE 2030.5) client core: the XML resources a direct DER client exchanges
// with a utility server, and the control rules (which DERControl applies now, which responses
// the server asked for, which inverter writes enact it). Pure C++17, host-testable, no ESP-IDF /
// ESPHome dependencies.
//
// References: CSIP-AUS v1.2 (csipaus.org), the IEEE 2030.5 schema, and the reference server
// (github.com/bsgip/envoy, github.com/bsgip/envoy-schema). URIs in the documents are absolute
// paths from the server root (e.g. "/edev/1/derp/1/derc/2") or full URLs.

#include <cstdint>
#include <map>
#include <string>
#include <vector>

namespace esphome::csip_aus {

// ---- XML helpers --------------------------------------------------------------------------------
std::string xml_unescape(const std::string &s);
/// Text of the first <tag ...>text</tag> (namespace prefix ignored: "ns:tag" matches "tag").
std::string xml_text(const std::string &xml, const char *tag);
/// Attribute `attr` of the first <tag ...> (empty when absent).
std::string xml_attr(const std::string &xml, const char *tag, const char *attr);
/// Inner XML of every <tag ...>...</tag> element (nesting of the same tag handled).
std::vector<std::string> xml_elements(const std::string &xml, const char *tag);
/// Resolve a server path ("/derp/1", "derp/1" or an absolute URL) against the base URL.
std::string resolve_url(const std::string &base, const std::string &path);

// ---- IEEE 2030.5 resources ----------------------------------------------------------------------
struct DeviceCapability {
  std::string time_link;
  std::string end_device_list_link;
  std::string mirror_usage_point_list_link;
};
DeviceCapability parse_dcap(const std::string &xml);

/// currentTime of a Time resource (seconds since the epoch), 0 when absent.
int64_t parse_time(const std::string &xml);

struct EndDevice {
  std::string href;
  std::string lfdi;  ///< Long Form Device Identifier, hex (40 chars)
  std::string der_list;  ///< DERListLink href
  std::string fsa_list;  ///< FunctionSetAssignmentsListLink href
};
std::vector<EndDevice> parse_end_devices(const std::string &xml);
/// The EndDevice with this LFDI, else the first one; nullptr when the list is empty.
const EndDevice *find_end_device(const std::vector<EndDevice> &devs, const std::string &lfdi);

struct Fsa {
  std::string href;
  std::string der_program_list;  ///< DERProgramListLink href
};
std::vector<Fsa> parse_fsa_list(const std::string &xml);

struct Program {
  std::string href;
  std::string derc_list;  ///< DERControlListLink href
  std::string dderc;      ///< DefaultDERControlLink href
  int primacy{0};         ///< lower value = higher priority
};
std::vector<Program> parse_derp_list(const std::string &xml);

/// One DERControl (or DefaultDERControl) base: the controls a utility server can set.
struct Control {
  std::string mrid;
  int64_t start{0};    ///< epoch seconds
  int64_t duration{0}; ///< seconds
  int response_required{0};
  std::string reply_to;  ///< URL the DERControlResponse is POSTed to
  int primacy{0};        ///< program primacy (set by the caller)
  int program_index{0};  ///< index of the program it came from
  bool is_default{false};  ///< came from a DefaultDERControl (no responses)

  bool has_exp_lim{false};   ///< csipaus:opModExpLimW, site export limit (W)
  double exp_lim_w{0};
  bool has_imp_lim{false};   ///< csipaus:opModImpLimW, site import limit (W)
  double imp_lim_w{0};
  bool has_gen_lim{false};   ///< csipaus:opModGenLimW, generation limit (W)
  double gen_lim_w{0};
  bool has_load_lim{false};  ///< csipaus:opModLoadLimW, load limit (W)
  double load_lim_w{0};
  bool has_max_lim{false};   ///< opModMaxLimW, max active power (hundredths of a percent)
  double max_lim_pct{0};     ///< raw PerCent: hundredths of a percent (10000 = 100 %)
  bool has_connect{false};   ///< opModConnect (false = disconnect)
  bool connect{true};
  bool has_energize{false};  ///< opModEnergize (false = de-energize)
  bool energize{true};
  double ramp_s{0};          ///< rampTms (hundredths of a second) in seconds

  bool active(int64_t now) const { return this->duration > 0 && now >= this->start && now < this->start + this->duration; }
  int64_t end() const { return this->start + this->duration; }
};

/// DERControls of one DERControlList (primacy / program filled in by the caller).
std::vector<Control> parse_derc_list(const std::string &xml);
/// DefaultDERControl (false when the element is absent or has no DERControlBase).
bool parse_dderc(const std::string &xml, Control &out);

/// The control that applies at `now`:
///  - among the active DERControls the one of the lowest primacy (lower value wins; on a tie
///    the later-starting one, else a control with a limit over one without);
///  - otherwise the default control of the lowest-primacy program that has one;
///  - false when there is nothing to apply.
bool select_control(const std::vector<Control> &controls, const std::vector<Control> &defaults, int64_t now,
                    Control &out);

// ---- responses ----------------------------------------------------------------------------------
/// IEEE 2030.5 ResponseType values used for DERControlResponse.
enum class ResponseStatus : uint8_t {
  RECEIVED = 1,   ///< event received
  STARTED = 2,    ///< event started
  COMPLETED = 3,  ///< event completed
  OPT_OUT = 4,    ///< opted out
  CANCELLED = 6,  ///< event cancelled
  SUPERSEDED = 7, ///< event superseded
};

/// <DERControlResponse> document for one control. `subject` is the control's mRID, `lfdi` the
/// client's LFDI (40 hex chars), `created` the epoch second of the response.
std::string build_control_response(const std::string &mrid, ResponseStatus status, const std::string &lfdi,
                                   int64_t created);
/// True when the control's responseRequired bit for this status is set:
/// bit 0 = received, bit 1 = started, bit 2 = completed.
bool response_wanted(const Control &c, ResponseStatus status);

/// What has been answered so far (kept by the client between polls).
struct ResponseState {
  std::map<std::string, int> seen;  ///< mRID -> bitmask: 1 received, 2 started, 4 completed
  std::string active;               ///< mRID of the previously started control
};

struct PlannedResponse {
  std::string mrid;
  std::string url;  ///< replyTo path from the control
  ResponseStatus status;
};

/// The responses to POST after one poll: received for new controls, started for the newly chosen
/// one, completed for started controls whose interval has passed, superseded for the previously
/// active control replaced by another; nothing for a DefaultDERControl. Updates `state`.
std::vector<PlannedResponse> plan_responses(const std::vector<Control> &controls, const Control *chosen, int64_t now,
                                            ResponseState &state);

// ---- DER resources the client publishes ---------------------------------------------------------
/// DERControlType bitmap bits (IEEE 2030.5-2018, CSIP-AUS): bit 2 opModConnect, bit 3
/// opModEnergize, bit 7 opModFixedW, bit 20 opModMaxLimW. 32-bit HexBinary, 8 hex digits.
enum ModeBit : uint32_t {
  MODE_CONNECT = 1u << 2,
  MODE_ENERGIZE = 1u << 3,
  MODE_FIXED_W = 1u << 7,
  MODE_MAX_LIM_W = 1u << 20,
};
/// CSIP-AUS DOE extension bits (csipaus:doeModesSupported / doeModesEnabled, HexBinary8): bit 0
/// opModExpLimW, bit 1 opModImpLimW, bit 2 opModGenLimW, bit 3 opModLoadLimW.
enum DoeModeBit : uint32_t {
  DOE_EXP_LIM_W = 1u << 0,
  DOE_IMP_LIM_W = 1u << 1,
  DOE_GEN_LIM_W = 1u << 2,
  DOE_LOAD_LIM_W = 1u << 3,
};

/// A minimal DERCapability: a PV system (`type` 4), `rtg_max_w` rated, the modes the client can
/// enact (`modes` of ModeBit) and the CSIP-AUS DOE modes (`doe_modes` of DoeModeBit), with the
/// CSIP-AUS extension namespace `csip_ns` ("https://csipaus.org/ns", v1.3 servers use ".../v1.3").
std::string build_der_capability(double rtg_max_w, uint32_t modes, uint32_t doe_modes,
                                 const std::string &csip_ns = "https://csipaus.org/ns");
/// A minimal DERSettings: the same modes, `set_max_w` (W), `set_grad_w` (hundredths of a percent
/// per second), the update time (epoch seconds).
std::string build_der_settings(double set_max_w, uint32_t modes, uint32_t doe_modes, int set_grad_w,
                               int64_t updated, const std::string &csip_ns = "https://csipaus.org/ns");
/// A minimal DERStatus: connected+available+operating (`0x07`) or disconnected (`0x00`), the
/// operational mode (2 operational, 1 off) and the reading time.
std::string build_der_status(bool connected, int64_t timestamp);

// ---- inverter control mapping -------------------------------------------------------------------
/// What the client last wrote to the inverter.
struct AppliedState {
  bool stopped{false};     ///< start/stop (5006 on string, 13000 hybrid): true = stopped
  int limit_tenths{-1};    ///< power limitation (0.1 %), -1 = not limited
};

enum class CommandKind : uint8_t {
  STOP,         ///< open the power stage / disconnect
  START,        ///< start the inverter
  SET_LIMIT,    ///< enable the power limitation at limit_tenths
  CLEAR_LIMIT,  ///< disable the power limitation
};

struct InverterCommand {
  CommandKind kind;
  int limit_tenths{0};  ///< SET_LIMIT: 0..999 (0.1 % steps)
};

/// Commands that bring the inverter from `state` to what `control` asks for (nullptr = no active
/// control and no default control: release limits and restart if a control stopped it).
/// Only site export limit (opModExpLimW, W of `rated_w`), opModMaxLimW (hundredths of a percent)
/// and connect/energize map to inverter registers; the other limits have no string-inverter
/// equivalent. A limit of 100 % or more is sent as CLEAR_LIMIT. Nothing is emitted when the state
/// already matches. `state` is not modified: call mark_applied() for every command that was
/// accepted, so a refused write is retried on the next poll.
std::vector<InverterCommand> plan_commands(const Control *control, double rated_w, const AppliedState &state);
/// Record that `cmd` was accepted by the inverter.
void mark_applied(AppliedState *state, const InverterCommand &cmd);

}  // namespace esphome::csip_aus
