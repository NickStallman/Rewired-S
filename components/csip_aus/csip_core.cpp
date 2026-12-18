#include "csip_core.h"

#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>

namespace esphome::csip_aus {

namespace {

bool is_name_char(char c) { return std::isalnum(static_cast<unsigned char>(c)) || c == '_' || c == '-' || c == ':' || c == '.'; }

/// Does the tag name `raw` ("ns2:opModExpLimW") match the wanted local name?
bool name_matches(const char *raw, size_t len, const char *local) {
  const size_t ll = std::strlen(local);
  if (len < ll)
    return false;
  const char *end = raw + len;
  const char *start = raw;
  for (const char *p = raw; p < end; ++p)
    if (*p == ':')
      start = p + 1;
  return static_cast<size_t>(end - start) == ll && std::memcmp(start, local, ll) == 0;
}

struct OpenTag {
  size_t begin{std::string::npos};  ///< position of '<'
  size_t end{std::string::npos};    ///< position after '>'
  bool self_closing{false};
  std::string text;  ///< the opening tag itself ("<tag a='1'>")
};

/// First opening tag with this local name at or after `from`.
OpenTag find_open(const std::string &xml, const char *local, size_t from = 0) {
  OpenTag out;
  for (size_t i = from; i < xml.size(); ++i) {
    if (xml[i] != '<')
      continue;
    if (i + 1 < xml.size() && (xml[i + 1] == '/' || xml[i + 1] == '!' || xml[i + 1] == '?'))
      continue;
    const size_t n0 = i + 1;
    size_t n1 = n0;
    while (n1 < xml.size() && is_name_char(xml[n1]))
      n1++;
    if (n1 == n0)
      continue;
    if (!name_matches(xml.data() + n0, n1 - n0, local))
      continue;
    // The tag must end at whitespace, '>' or '/'.
    if (n1 < xml.size() && !(std::isspace(static_cast<unsigned char>(xml[n1])) || xml[n1] == '>' || xml[n1] == '/'))
      continue;
    const size_t gt = xml.find('>', n1);
    if (gt == std::string::npos)
      return out;
    out.begin = i;
    out.end = gt + 1;
    out.self_closing = gt > n1 && xml[gt - 1] == '/';
    out.text = xml.substr(i, gt + 1 - i);
    return out;
  }
  return out;
}

/// End of the element opened by `open` (position after its closing tag), or npos.
size_t find_element_end(const std::string &xml, const OpenTag &open, const char *local) {
  if (open.begin == std::string::npos)
    return std::string::npos;
  if (open.self_closing)
    return open.end;
  int depth = 1;
  size_t pos = open.end;
  while (pos < xml.size()) {
    const size_t lt = xml.find('<', pos);
    if (lt == std::string::npos)
      return std::string::npos;
    if (lt + 1 < xml.size() && xml[lt + 1] == '/') {
      size_t n0 = lt + 2, n1 = n0;
      while (n1 < xml.size() && is_name_char(xml[n1]))
        n1++;
      if (name_matches(xml.data() + n0, n1 - n0, local)) {
        if (--depth == 0) {
          const size_t gt = xml.find('>', n1);
          return gt == std::string::npos ? std::string::npos : gt + 1;
        }
      }
      pos = lt + 2;
      continue;
    }
    if (lt + 1 < xml.size() && (xml[lt + 1] == '!' || xml[lt + 1] == '?')) {
      pos = lt + 1;
      continue;
    }
    const OpenTag child = find_open(xml, local, lt);
    if (child.begin == lt && !child.self_closing) {
      depth++;
      pos = child.end;
    } else {
      pos = lt + 1;
    }
  }
  return std::string::npos;
}

/// Inner XML of an element (raw, entities NOT decoded).
std::string element_inner(const std::string &xml, const OpenTag &open, const char *local) {
  if (open.begin == std::string::npos || open.self_closing)
    return "";
  const size_t end = find_element_end(xml, open, local);
  if (end == std::string::npos)
    return "";
  const size_t close = end >= 2 ? xml.rfind("</", end - 2) : std::string::npos;
  if (close == std::string::npos || close < open.end)
    return "";
  return xml.substr(open.end, close - open.end);
}

std::string trim(const std::string &s) {
  size_t a = 0, b = s.size();
  while (a < b && std::isspace(static_cast<unsigned char>(s[a])))
    a++;
  while (b > a && std::isspace(static_cast<unsigned char>(s[b - 1])))
    b--;
  return s.substr(a, b - a);
}

/// Raw attribute value from an opening tag text.
std::string attr_from_tag(const std::string &tag, const char *attr) {
  const size_t al = std::strlen(attr);
  size_t pos = 0;
  while ((pos = tag.find(attr, pos)) != std::string::npos) {
    if (pos == 0 || !std::isspace(static_cast<unsigned char>(tag[pos - 1]))) {
      pos += al;
      continue;
    }
    size_t p = pos + al;
    while (p < tag.size() && std::isspace(static_cast<unsigned char>(tag[p])))
      p++;
    if (p >= tag.size() || tag[p] != '=') {
      pos += al;
      continue;
    }
    p++;
    while (p < tag.size() && std::isspace(static_cast<unsigned char>(tag[p])))
      p++;
    if (p >= tag.size())
      return "";
    const char q = tag[p];
    if (q == '"' || q == '\'') {
      const size_t e = tag.find(q, p + 1);
      if (e == std::string::npos)
        return "";
      return xml_unescape(tag.substr(p + 1, e - p - 1));
    }
    size_t e = p;
    while (e < tag.size() && !std::isspace(static_cast<unsigned char>(tag[e])) && tag[e] != '>' && tag[e] != '/')
      e++;
    return xml_unescape(tag.substr(p, e - p));
  }
  return "";
}

/// Text of a scalar element: a compound `<value>` child when present, else the element's own
/// trimmed text (PerCent, boolean, rampTms are simple types).
std::string scalar_text(const std::string &inner) {
  const OpenTag v = find_open(inner, "value");
  if (v.begin != std::string::npos) {
    std::string t = xml_text(inner, "value");
    if (!t.empty())
      return t;
  }
  return trim(xml_unescape(inner));
}

/// A 2030.5 ActivePower value: value * 10^multiplier; false when absent.
bool read_scaled(const std::string &inner, double *out) {
  const std::string vs = scalar_text(inner);
  if (vs.empty())
    return false;
  char *endp = nullptr;
  double v = std::strtod(vs.c_str(), &endp);
  if (endp == vs.c_str())
    return false;
  const std::string ms = xml_text(inner, "multiplier");
  if (!ms.empty())
    v *= std::pow(10.0, std::strtod(ms.c_str(), nullptr));
  if (!std::isfinite(v))
    return false;
  *out = v;
  return true;
}

bool read_bool(const std::string &inner, bool *out) {
  std::string vs = scalar_text(inner);
  for (auto &c : vs)
    c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  if (vs == "1" || vs == "true") {
    *out = true;
    return true;
  }
  if (vs == "0" || vs == "false") {
    *out = false;
    return true;
  }
  return false;
}

/// Parse the DERControlBase element (inside `xml`) into `out`.
void read_control_base(const std::string &xml, Control *out) {
  const OpenTag base = find_open(xml, "DERControlBase");
  if (base.begin == std::string::npos)
    return;
  const std::string inner = element_inner(xml, base, "DERControlBase");
  if (inner.empty())
    return;
  auto field = [&](const char *name, bool *has, double *dst) {
    const OpenTag o = find_open(inner, name);
    if (o.begin == std::string::npos)
      return;
    double v = 0;
    if (read_scaled(element_inner(inner, o, name), &v)) {
      *has = true;
      *dst = v;
    }
  };
  field("opModExpLimW", &out->has_exp_lim, &out->exp_lim_w);
  field("opModImpLimW", &out->has_imp_lim, &out->imp_lim_w);
  field("opModGenLimW", &out->has_gen_lim, &out->gen_lim_w);
  field("opModLoadLimW", &out->has_load_lim, &out->load_lim_w);
  field("opModMaxLimW", &out->has_max_lim, &out->max_lim_pct);
  OpenTag o = find_open(inner, "opModConnect");
  if (o.begin != std::string::npos) {
    bool b = true;
    if (read_bool(element_inner(inner, o, "opModConnect"), &b)) {
      out->has_connect = true;
      out->connect = b;
    }
  }
  o = find_open(inner, "opModEnergize");
  if (o.begin != std::string::npos) {
    bool b = true;
    if (read_bool(element_inner(inner, o, "opModEnergize"), &b)) {
      out->has_energize = true;
      out->energize = b;
    }
  }
  std::string ramp = xml_text(inner, "rampTms");
  if (ramp.empty())
    ramp = xml_text(inner, "rampTMS");
  if (!ramp.empty())
    out->ramp_s = std::strtod(ramp.c_str(), nullptr) / 100.0;  // hundredths of a second
}

Control parse_control(const std::string &el) {
  Control c;
  const OpenTag open = find_open(el, "DERControl");
  if (open.begin != std::string::npos) {
    c.response_required = static_cast<int>(std::strtol(attr_from_tag(open.text, "responseRequired").c_str(), nullptr, 16));
    c.reply_to = attr_from_tag(open.text, "replyTo");
  }
  c.mrid = xml_text(el, "mRID");
  const OpenTag iv = find_open(el, "interval");
  if (iv.begin != std::string::npos) {
    const std::string in = element_inner(el, iv, "interval");
    const std::string s = xml_text(in, "start");
    const std::string d = xml_text(in, "duration");
    if (!s.empty())
      c.start = static_cast<int64_t>(std::strtoll(s.c_str(), nullptr, 10));
    if (!d.empty())
      c.duration = static_cast<int64_t>(std::strtoll(d.c_str(), nullptr, 10));
  }
  read_control_base(el, &c);
  return c;
}

std::string hex_escape(const std::string &s) {
  std::string out;
  out.reserve(s.size());
  for (char c : s) {
    switch (c) {
      case '&': out += "&amp;"; break;
      case '<': out += "&lt;"; break;
      case '>': out += "&gt;"; break;
      case '"': out += "&quot;"; break;
      default: out += c; break;
    }
  }
  return out;
}

/// ActivePower element `<tag><multiplier>m</multiplier><value>v</value></tag>` for watts.
std::string active_power_xml(const char *tag, double watts) {
  if (!std::isfinite(watts))
    watts = 0;
  if (watts < 0)
    watts = 0;
  int mult = 0;
  double v = std::round(watts);
  while (v > 32767.0 && mult < 6) {
    v = std::round(v / 10.0);
    mult++;
  }
  char buf[96];
  std::snprintf(buf, sizeof(buf), "<%s><multiplier>%d</multiplier><value>%.0f</value></%s>", tag, mult, v, tag);
  return buf;
}

std::string hex32(uint32_t v) {
  char buf[16];
  std::snprintf(buf, sizeof(buf), "%08X", static_cast<unsigned>(v));
  return buf;
}

std::string hex8(uint32_t v) {
  char buf[8];
  std::snprintf(buf, sizeof(buf), "%02X", static_cast<unsigned>(v & 0xFF));
  return buf;
}

bool has_any_limit(const Control &c) {
  return c.has_exp_lim || c.has_imp_lim || c.has_gen_lim || c.has_load_lim || c.has_max_lim || c.has_connect ||
         c.has_energize;
}

}  // namespace

std::string xml_unescape(const std::string &s) {
  std::string out;
  out.reserve(s.size());
  for (size_t i = 0; i < s.size(); ++i) {
    if (s[i] == '&') {
      if (s.compare(i, 5, "&amp;") == 0) {
        out += '&';
        i += 4;
        continue;
      }
      if (s.compare(i, 4, "&lt;") == 0) {
        out += '<';
        i += 3;
        continue;
      }
      if (s.compare(i, 4, "&gt;") == 0) {
        out += '>';
        i += 3;
        continue;
      }
      if (s.compare(i, 6, "&quot;") == 0) {
        out += '"';
        i += 5;
        continue;
      }
      if (s.compare(i, 6, "&apos;") == 0) {
        out += '\'';
        i += 5;
        continue;
      }
    }
    out += s[i];
  }
  return out;
}

std::string xml_text(const std::string &xml, const char *tag) {
  const OpenTag open = find_open(xml, tag);
  if (open.begin == std::string::npos || open.self_closing)
    return "";
  const std::string inner = element_inner(xml, open, tag);
  return trim(xml_unescape(inner));
}

std::string xml_attr(const std::string &xml, const char *tag, const char *attr) {
  const OpenTag open = find_open(xml, tag);
  if (open.begin == std::string::npos)
    return "";
  return attr_from_tag(open.text, attr);
}

std::vector<std::string> xml_elements(const std::string &xml, const char *tag) {
  std::vector<std::string> out;
  size_t pos = 0;
  while (pos < xml.size()) {
    const OpenTag open = find_open(xml, tag, pos);
    if (open.begin == std::string::npos)
      break;
    const size_t end = find_element_end(xml, open, tag);
    if (end == std::string::npos)
      break;
    out.push_back(xml.substr(open.begin, end - open.begin));
    pos = end;
  }
  return out;
}

std::string resolve_url(const std::string &base, const std::string &path) {
  if (path.rfind("http://", 0) == 0 || path.rfind("https://", 0) == 0)
    return path;
  std::string b = base;
  while (!b.empty() && b.back() == '/')
    b.pop_back();
  if (!path.empty() && path.front() == '/') {
    // Root-relative: keep scheme://host[:port] of the base only.
    const size_t p = b.find("://");
    if (p != std::string::npos) {
      const size_t slash = b.find('/', p + 3);
      if (slash != std::string::npos)
        b = b.substr(0, slash);
    }
    return b + path;
  }
  return b + "/" + path;
}

DeviceCapability parse_dcap(const std::string &xml) {
  DeviceCapability d;
  d.time_link = xml_attr(xml, "TimeLink", "href");
  d.end_device_list_link = xml_attr(xml, "EndDeviceListLink", "href");
  d.mirror_usage_point_list_link = xml_attr(xml, "MirrorUsagePointListLink", "href");
  return d;
}

int64_t parse_time(const std::string &xml) {
  const std::string t = xml_text(xml, "currentTime");
  if (t.empty())
    return 0;
  return static_cast<int64_t>(std::strtoll(t.c_str(), nullptr, 10));
}

std::vector<EndDevice> parse_end_devices(const std::string &xml) {
  std::vector<EndDevice> out;
  for (const auto &el : xml_elements(xml, "EndDevice")) {
    EndDevice d;
    d.href = xml_attr(el, "EndDevice", "href");
    d.lfdi = xml_text(el, "LFDI");
    d.der_list = xml_attr(el, "DERListLink", "href");
    d.fsa_list = xml_attr(el, "FunctionSetAssignmentsListLink", "href");
    out.push_back(d);
  }
  return out;
}

const EndDevice *find_end_device(const std::vector<EndDevice> &devs, const std::string &lfdi) {
  for (const auto &d : devs) {
    if (!lfdi.empty() && d.lfdi.size() == lfdi.size()) {
      bool same = true;
      for (size_t i = 0; i < lfdi.size(); ++i)
        if (std::toupper(static_cast<unsigned char>(d.lfdi[i])) != std::toupper(static_cast<unsigned char>(lfdi[i]))) {
          same = false;
          break;
        }
      if (same)
        return &d;
    }
  }
  return devs.empty() ? nullptr : &devs.front();
}

std::vector<Fsa> parse_fsa_list(const std::string &xml) {
  std::vector<Fsa> out;
  for (const auto &el : xml_elements(xml, "FunctionSetAssignments")) {
    Fsa f;
    f.href = xml_attr(el, "FunctionSetAssignments", "href");
    f.der_program_list = xml_attr(el, "DERProgramListLink", "href");
    out.push_back(f);
  }
  return out;
}

std::vector<Program> parse_derp_list(const std::string &xml) {
  std::vector<Program> out;
  for (const auto &el : xml_elements(xml, "DERProgram")) {
    Program p;
    p.href = xml_attr(el, "DERProgram", "href");
    p.derc_list = xml_attr(el, "DERControlListLink", "href");
    p.dderc = xml_attr(el, "DefaultDERControlLink", "href");
    const std::string pr = xml_text(el, "primacy");
    if (!pr.empty())
      p.primacy = static_cast<int>(std::strtol(pr.c_str(), nullptr, 10));
    out.push_back(p);
  }
  return out;
}

std::vector<Control> parse_derc_list(const std::string &xml) {
  std::vector<Control> out;
  for (const auto &el : xml_elements(xml, "DERControl"))
    out.push_back(parse_control(el));
  return out;
}

bool parse_dderc(const std::string &xml, Control &out) {
  if (find_open(xml, "DefaultDERControl").begin == std::string::npos)
    return false;
  Control c;
  c.mrid = xml_text(xml, "mRID");
  c.is_default = true;
  read_control_base(xml, &c);
  if (!has_any_limit(c))
    return false;
  out = c;
  return true;
}

bool select_control(const std::vector<Control> &controls, const std::vector<Control> &defaults, int64_t now,
                    Control &out) {
  const Control *best = nullptr;
  for (const auto &c : controls) {
    if (!c.active(now))
      continue;
    bool better = false;
    if (best == nullptr)
      better = true;
    else if (c.primacy != best->primacy)
      better = c.primacy < best->primacy;
    else if (c.start != best->start)
      better = c.start > best->start;
    else if (has_any_limit(c) != has_any_limit(*best))
      better = has_any_limit(c);
    if (better)
      best = &c;
  }
  if (best != nullptr) {
    out = *best;
    return true;
  }
  for (const auto &c : defaults) {
    if (best == nullptr || c.primacy < best->primacy)
      best = &c;
  }
  if (best != nullptr) {
    out = *best;
    return true;
  }
  return false;
}

bool response_wanted(const Control &c, ResponseStatus status) {
  switch (status) {
    case ResponseStatus::RECEIVED:
      return (c.response_required & 1) != 0;
    case ResponseStatus::STARTED:
      return (c.response_required & 2) != 0;
    case ResponseStatus::COMPLETED:
      return (c.response_required & 4) != 0;
    default:
      return false;
  }
}

std::string build_control_response(const std::string &mrid, ResponseStatus status, const std::string &lfdi,
                                   int64_t created) {
  std::string s = "<DERControlResponse xmlns=\"urn:ieee:std:2030.5:ns\">";
  s += "<createdDateTime>" + std::to_string(created) + "</createdDateTime>";
  s += "<endDeviceLFDI>" + hex_escape(lfdi) + "</endDeviceLFDI>";
  s += "<status>" + std::to_string(static_cast<int>(status)) + "</status>";
  s += "<subject>" + hex_escape(mrid) + "</subject>";
  s += "</DERControlResponse>";
  return s;
}

std::vector<PlannedResponse> plan_responses(const std::vector<Control> &controls, const Control *chosen, int64_t now,
                                            ResponseState &state) {
  std::vector<PlannedResponse> out;
  std::map<std::string, const Control *> by_mrid;
  for (const auto &c : controls)
    if (!c.mrid.empty())
      by_mrid.emplace(c.mrid, &c);

  // Received and completed for every control the client has seen.
  for (const auto &c : controls) {
    if (c.mrid.empty() || c.is_default)
      continue;
    int &bits = state.seen[c.mrid];
    if ((bits & 1) == 0 && response_wanted(c, ResponseStatus::RECEIVED)) {
      bits |= 1;
      if (!c.reply_to.empty())
        out.push_back({c.mrid, c.reply_to, ResponseStatus::RECEIVED});
    }
    if (c.end() <= now && (bits & 2) != 0 && (bits & 4) == 0 && response_wanted(c, ResponseStatus::COMPLETED)) {
      bits |= 4;
      if (!c.reply_to.empty())
        out.push_back({c.mrid, c.reply_to, ResponseStatus::COMPLETED});
    }
  }

  if (chosen != nullptr && !chosen->mrid.empty() && !chosen->is_default) {
    if (!state.active.empty() && state.active != chosen->mrid) {
      const auto it = by_mrid.find(state.active);
      if (it != by_mrid.end() && it->second->end() > now && !it->second->reply_to.empty())
        out.push_back({state.active, it->second->reply_to, ResponseStatus::SUPERSEDED});
    }
    int &bits = state.seen[chosen->mrid];
    if ((bits & 2) == 0 && response_wanted(*chosen, ResponseStatus::STARTED)) {
      bits |= 2;
      if (!chosen->reply_to.empty())
        out.push_back({chosen->mrid, chosen->reply_to, ResponseStatus::STARTED});
    } else if ((bits & 2) == 0) {
      bits |= 2;  // started bookkeeping even when the server asked for no response
    }
    state.active = chosen->mrid;
  } else if (!state.active.empty()) {
    state.active.clear();
  }

  // Forget controls the server no longer lists.
  for (auto it = state.seen.begin(); it != state.seen.end();) {
    if (by_mrid.find(it->first) == by_mrid.end())
      it = state.seen.erase(it);
    else
      ++it;
  }
  return out;
}

std::string build_der_capability(double rtg_max_w, uint32_t modes, uint32_t doe_modes, const std::string &csip_ns) {
  std::string s = "<DERCapability xmlns=\"urn:ieee:std:2030.5:ns\" xmlns:csipaus=\"" + csip_ns + "\">";
  s += "<modesSupported>" + hex32(modes) + "</modesSupported>";
  s += active_power_xml("rtgMaxW", rtg_max_w);
  s += "<type>4</type>";  // 4 = photovoltaic system
  s += "<csipaus:doeModesSupported>" + hex8(doe_modes) + "</csipaus:doeModesSupported>";
  s += "</DERCapability>";
  return s;
}

std::string build_der_settings(double set_max_w, uint32_t modes, uint32_t doe_modes, int set_grad_w,
                               int64_t updated, const std::string &csip_ns) {
  std::string s = "<DERSettings xmlns=\"urn:ieee:std:2030.5:ns\" xmlns:csipaus=\"" + csip_ns + "\">";
  s += "<modesEnabled>" + hex32(modes) + "</modesEnabled>";
  s += "<setGradW>" + std::to_string(std::max(0, set_grad_w)) + "</setGradW>";
  s += active_power_xml("setMaxW", set_max_w);
  s += "<updatedTime>" + std::to_string(updated) + "</updatedTime>";
  s += "<csipaus:doeModesEnabled>" + hex8(doe_modes) + "</csipaus:doeModesEnabled>";
  s += "</DERSettings>";
  return s;
}

std::string build_der_status(bool connected, int64_t timestamp) {
  std::string s = "<DERStatus xmlns=\"urn:ieee:std:2030.5:ns\">";
  s += "<genConnectStatus><dateTime>" + std::to_string(timestamp) + "</dateTime><value>" +
       (connected ? "07" : "00") + "</value></genConnectStatus>";
  s += "<operationalModeStatus><dateTime>" + std::to_string(timestamp) + "</dateTime><value>" +
       (connected ? "2" : "1") + "</value></operationalModeStatus>";
  s += "<readingTime>" + std::to_string(timestamp) + "</readingTime>";
  s += "</DERStatus>";
  return s;
}

std::vector<InverterCommand> plan_commands(const Control *control, double rated_w, const AppliedState &state) {
  std::vector<InverterCommand> out;
  bool want_stop = false;
  bool want_limit = false;
  int tenths = 0;
  if (control != nullptr) {
    want_stop = (control->has_connect && !control->connect) || (control->has_energize && !control->energize);
    double pct = 100.0;
    bool limited = false;
    if (control->has_exp_lim && rated_w > 0) {
      pct = std::min(pct, control->exp_lim_w / rated_w * 100.0);
      limited = true;
    }
    if (control->has_max_lim) {
      pct = std::min(pct, control->max_lim_pct / 100.0);
      limited = true;
    }
    if (limited) {
      pct = std::max(0.0, std::min(100.0, pct));
      tenths = static_cast<int>(std::lround(pct * 10.0));
      if (tenths < 1000)
        want_limit = true;
    }
  }
  if (want_limit) {
    if (state.limit_tenths != tenths)
      out.push_back({CommandKind::SET_LIMIT, tenths});
  } else if (state.limit_tenths >= 0) {
    out.push_back({CommandKind::CLEAR_LIMIT, 0});
  }
  if (want_stop && !state.stopped)
    out.push_back({CommandKind::STOP, 0});
  else if (!want_stop && state.stopped)
    out.push_back({CommandKind::START, 0});
  return out;
}

void mark_applied(AppliedState *state, const InverterCommand &cmd) {
  if (state == nullptr)
    return;
  switch (cmd.kind) {
    case CommandKind::SET_LIMIT: state->limit_tenths = cmd.limit_tenths; break;
    case CommandKind::CLEAR_LIMIT: state->limit_tenths = -1; break;
    case CommandKind::STOP: state->stopped = true; break;
    case CommandKind::START: state->stopped = false; break;
  }
}

}  // namespace esphome::csip_aus
