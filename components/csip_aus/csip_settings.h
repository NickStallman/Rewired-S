#pragma once
// Runtime CSIP-AUS settings for pre-built images (docs/csip_aus.md, docs/prebuilt.md).
//
// Header-only and free of ESPHome / IDF includes so the host tests build it directly. The web API
// (POST /api/csip_settings, text/plain body) and tools/configure_csip.py use the text format
// below; the component stores the result in NVS. Fields before the first marker are `key=value`
// lines; the PEM blocks follow their marker lines:
//
//   base_url=https://utility.example/api/v2
//   rated_w=5000
//   enabled=1
//   lfdi=
//   poll_ms=30000
//   set_grad_w=100
//   device=0
//   csip_namespace=https://csipaus.org/ns
//   ---CERT---
//   -----BEGIN CERTIFICATE-----
//   ...
//   -----END CERTIFICATE-----
//   ---KEY---
//   -----BEGIN PRIVATE KEY-----
//   ...
//   -----END PRIVATE KEY-----
//   ---CA---
//   (optional CA PEM; empty block = use the ESP-IDF certificate bundle)

#include <cctype>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <string>

namespace esphome::csip_aus {

/// One complete runtime configuration (also the YAML fields the component holds).
struct RuntimeSettings {
  std::string base_url;
  std::string client_cert;
  std::string client_key;
  std::string ca_cert;
  std::string lfdi;
  std::string csip_namespace{"https://csipaus.org/ns"};
  double rated_w{0};
  uint32_t poll_ms{30000};
  int set_grad_w{100};
  uint8_t device{0};
  bool enabled{true};
};

namespace settings_detail {
inline std::string trim_ws(const std::string &s) {
  size_t a = 0, b = s.size();
  while (a < b && std::isspace(static_cast<unsigned char>(s[a])))
    a++;
  while (b > a && std::isspace(static_cast<unsigned char>(s[b - 1])))
    b--;
  return s.substr(a, b - a);
}
inline bool is_hex40(const std::string &s) {
  if (s.size() != 40)
    return false;
  for (unsigned char c : s)
    if (!std::isxdigit(c))
      return false;
  return true;
}
inline bool has_pem(const std::string &s) {
  return s.find("-----BEGIN ") != std::string::npos && s.find("-----END ") != std::string::npos;
}
inline bool parse_long(const std::string &s, long *out) {
  if (s.empty())
    return false;
  char *end = nullptr;
  const long v = std::strtol(s.c_str(), &end, 10);
  if (end == s.c_str() || *end != '\0')
    return false;
  *out = v;
  return true;
}
}  // namespace settings_detail

/// Validate a complete configuration (after normalisation), writing a short reason on failure.
inline bool validate_runtime_settings(const RuntimeSettings &s, std::string *why) {
  using namespace settings_detail;
  auto fail = [&](const char *m) {
    if (why != nullptr)
      *why = m;
    return false;
  };
  if (s.base_url.rfind("https://", 0) != 0)
    return fail("base_url must be an https:// URL");
  if (s.base_url.size() > 256 || s.base_url.find_first_of(" \t\r\n") != std::string::npos)
    return fail("base_url must be one URL without spaces (256 characters at most)");
  if (s.client_cert.empty() || !has_pem(s.client_cert))
    return fail("client_cert must be a PEM certificate");
  if (s.client_key.empty() || !has_pem(s.client_key))
    return fail("client_key must be a PEM private key");
  if (s.client_cert.size() > 8192)
    return fail("client_cert is too large (8192 bytes at most)");
  if (s.client_key.size() > 8192)
    return fail("client_key is too large (8192 bytes at most)");
  if (!s.ca_cert.empty() && (!has_pem(s.ca_cert) || s.ca_cert.size() > 8192))
    return fail("ca_cert must be a PEM certificate (8192 bytes at most) or empty");
  if (!s.lfdi.empty() && !is_hex40(s.lfdi))
    return fail("lfdi must be 40 hex characters, or empty to derive it from client_cert");
  if (!(s.rated_w >= 1.0 && s.rated_w <= 100000.0))
    return fail("rated_w must be 1-100000 watts");
  if (s.poll_ms < 5000 || s.poll_ms > 3600000)
    return fail("poll_ms must be 5000-3600000");
  if (s.set_grad_w < 0 || s.set_grad_w > 65535)
    return fail("set_grad_w must be 0-65535");
  if (s.csip_namespace.empty() || s.csip_namespace.size() > 128 ||
      s.csip_namespace.find_first_of(" \t\r\n") != std::string::npos)
    return fail("csip_namespace must be a single namespace URL (128 characters at most)");
  return true;
}

/// Parse the POST /api/csip_settings text body into a validated configuration. `why` gets the
/// reason on failure. Defaults: enabled=1, poll_ms=30000, set_grad_w=100, device=0,
/// csip_namespace=https://csipaus.org/ns, no CA (ESP-IDF bundle).
inline bool parse_runtime_settings_body(const std::string &body, RuntimeSettings *out, std::string *why) {
  using namespace settings_detail;
  auto fail = [&](const std::string &m) {
    if (why != nullptr)
      *why = m;
    return false;
  };
  if (body.empty())
    return fail("empty settings body");
  if (body.size() > 16384)
    return fail("settings body too large");
  RuntimeSettings s;
  bool has_url = false, has_rated = false, has_cert = false, has_key = false;
  enum class Section { FIELDS, CERT, KEY, CA };
  Section sec = Section::FIELDS;
  std::string cert, key, ca;
  size_t pos = 0;
  while (pos <= body.size()) {
    size_t nl = body.find('\n', pos);
    if (nl == std::string::npos)
      nl = body.size();
    std::string line = body.substr(pos, nl - pos);
    if (!line.empty() && line.back() == '\r')
      line.pop_back();
    pos = nl + 1;
    if (line == "---CERT---") {
      sec = Section::CERT;
      has_cert = true;
      continue;
    }
    if (line == "---KEY---") {
      sec = Section::KEY;
      has_key = true;
      continue;
    }
    if (line == "---CA---") {
      sec = Section::CA;
      continue;
    }
    auto append_pem = [](std::string *dst, const std::string &l) {
      if (!dst->empty() || !l.empty())
        *dst += l + "\n";
    };
    if (sec == Section::CERT) {
      append_pem(&cert, line);
      continue;
    }
    if (sec == Section::KEY) {
      append_pem(&key, line);
      continue;
    }
    if (sec == Section::CA) {
      append_pem(&ca, line);
      continue;
    }
    if (line.empty() || line[0] == '#')
      continue;
    const size_t eq = line.find('=');
    if (eq == std::string::npos)
      return fail("expected key=value: " + line.substr(0, 32));
    const std::string k = trim_ws(line.substr(0, eq));
    const std::string v = trim_ws(line.substr(eq + 1));
    long n = 0;
    if (k == "base_url") {
      s.base_url = v;
      has_url = true;
    } else if (k == "rated_w") {
      if (!parse_long(v, &n))
        return fail("rated_w must be an integer number of watts");
      s.rated_w = static_cast<double>(n);
      has_rated = true;
    } else if (k == "enabled") {
      if (v != "0" && v != "1" && v != "true" && v != "false")
        return fail("enabled must be 1 or 0");
      s.enabled = v == "1" || v == "true";
    } else if (k == "lfdi") {
      s.lfdi = v;
    } else if (k == "poll_ms") {
      if (!parse_long(v, &n) || n < 0 || n > 86400000)
        return fail("poll_ms must be an integer");
      s.poll_ms = static_cast<uint32_t>(n);
    } else if (k == "set_grad_w") {
      if (!parse_long(v, &n))
        return fail("set_grad_w must be an integer");
      s.set_grad_w = static_cast<int>(n);
    } else if (k == "device") {
      if (!parse_long(v, &n) || n < 0 || n > 255)
        return fail("device must be 0-255");
      s.device = static_cast<uint8_t>(n);
    } else if (k == "csip_namespace") {
      if (!v.empty())
        s.csip_namespace = v;
    } else {
      return fail("unknown setting: " + k);
    }
  }
  if (!has_url)
    return fail("base_url is required");
  if (!has_rated)
    return fail("rated_w is required");
  if (!has_cert || cert.find("-----BEGIN ") == std::string::npos || cert.find("-----END ") == std::string::npos)
    return fail("---CERT--- with a PEM certificate is required");
  if (!has_key || key.find("-----BEGIN ") == std::string::npos || key.find("-----END ") == std::string::npos)
    return fail("---KEY--- with a PEM private key is required");
  // Normalise like the YAML path: no trailing slash, uppercase LFDI when given.
  while (s.base_url.size() > 1 && s.base_url.back() == '/')
    s.base_url.pop_back();
  for (auto &c : s.lfdi)
    c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
  s.client_cert = trim_ws(cert);
  s.client_key = trim_ws(key);
  s.ca_cert = trim_ws(ca);
  if (!validate_runtime_settings(s, why))
    return false;
  *out = s;
  return true;
}

}  // namespace esphome::csip_aus
