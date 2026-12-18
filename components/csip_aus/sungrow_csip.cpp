#include "sungrow_csip.h"

#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>

#include "esphome/core/hal.h"
#include "esphome/core/log.h"
#ifdef USE_NETWORK
#include "esphome/components/network/util.h"
#endif
#if defined(USE_ESP32)
#include <esp_http_client.h>
#include <esp_system.h>
#include <nvs.h>
#include <nvs_flash.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <mbedtls/pk.h>
#include <mbedtls/sha256.h>
#include <mbedtls/x509_crt.h>
#include <sdkconfig.h>
#if CONFIG_MBEDTLS_CERTIFICATE_BUNDLE
#include <esp_crt_bundle.h>
#endif
#include <sys/time.h>
#include <time.h>
#endif

namespace esphome::csip_aus {

static const char *const TAG = "csip_aus";

namespace {

std::string trim(const std::string &s) {
  size_t a = 0, b = s.size();
  while (a < b && std::isspace(static_cast<unsigned char>(s[a])))
    a++;
  while (b > a && std::isspace(static_cast<unsigned char>(s[b - 1])))
    b--;
  return s.substr(a, b - a);
}

struct HttpResponse {
  int status{0};
  std::string body;
  std::string error;
  bool ok() const { return this->status >= 200 && this->status < 300; }
  bool transport_ok() const { return this->error.empty(); }
};

/// One HTTPS request with the optional client certificate/key and CA. Runs on the worker task.
HttpResponse http_request(const char *method, const std::string &url, const std::string &body,
                          const std::string &content_type, const std::string &cert, const std::string &key,
                          const std::string &ca) {
  HttpResponse out;
#if defined(USE_ESP32)
  esp_http_client_config_t cfg = {};
  cfg.url = url.c_str();
  cfg.timeout_ms = 15000;
  cfg.disable_auto_redirect = true;
  cfg.buffer_size = 2048;
  cfg.buffer_size_tx = 2048;
  cfg.user_agent = "rewired-s";
  const bool is_post = std::strcmp(method, "POST") == 0;
  const bool is_put = std::strcmp(method, "PUT") == 0;
  cfg.method = is_post ? HTTP_METHOD_POST : is_put ? HTTP_METHOD_PUT : HTTP_METHOD_GET;
  if (!cert.empty() && !key.empty()) {
    cfg.client_cert_pem = cert.c_str();
    cfg.client_key_pem = key.c_str();
  }
  if (!ca.empty()) {
    cfg.cert_pem = ca.c_str();
  } else {
#if CONFIG_MBEDTLS_CERTIFICATE_BUNDLE
    cfg.crt_bundle_attach = esp_crt_bundle_attach;
#else
    out.error = "no CA certificate configured";
    return out;
#endif
  }
  esp_http_client_handle_t client = esp_http_client_init(&cfg);
  if (client == nullptr) {
    out.error = "http init failed";
    return out;
  }
  esp_http_client_set_header(client, "Accept", "application/sep+xml");
  if (!content_type.empty())
    esp_http_client_set_header(client, "Content-Type", content_type.c_str());
  const int body_len = static_cast<int>(is_post || is_put ? body.size() : 0);
  esp_err_t err = esp_http_client_open(client, body_len);
  if (err != ESP_OK) {
    out.error = std::string("connect failed: ") + esp_err_to_name(err);
    esp_http_client_cleanup(client);
    return out;
  }
  if (body_len > 0) {
    size_t off = 0;
    while (off < body.size()) {
      const size_t chunk = body.size() - off < 1024 ? body.size() - off : 1024;
      const int w = esp_http_client_write(client, body.data() + off, static_cast<int>(chunk));
      if (w <= 0) {
        out.error = "write failed";
        esp_http_client_close(client);
        esp_http_client_cleanup(client);
        return out;
      }
      off += static_cast<size_t>(w);
    }
  }
  if (esp_http_client_fetch_headers(client) < 0) {
    out.error = "no response";
  } else {
    out.status = esp_http_client_get_status_code(client);
    char buf[512];
    int n = 0;
    while ((n = esp_http_client_read(client, buf, sizeof(buf))) > 0) {
      out.body.append(buf, static_cast<size_t>(n));
      if (out.body.size() > 65536)
        break;
    }
  }
  esp_http_client_close(client);
  esp_http_client_cleanup(client);
#else
  (void) method;
  (void) url;
  (void) body;
  (void) content_type;
  (void) cert;
  (void) key;
  (void) ca;
  out.error = "no transport on this platform";
#endif
  return out;
}

std::string ensure_newline(std::string s) {
  if (!s.empty() && s.back() != '\n')
    s += '\n';
  return s;
}

void json_str(std::string &o, const std::string &s) {
  o += '"';
  for (unsigned char c : s) {
    if (c == '"' || c == '\\') {
      o += '\\';
      o += static_cast<char>(c);
    } else if (c < 0x20) {
      char b[8];
      std::snprintf(b, sizeof(b), "\\u%04x", c);
      o += b;
    } else {
      o += static_cast<char>(c);
    }
  }
  o += '"';
}

std::string normalize_url(std::string url) {
  url = trim(url);
  while (!url.empty() && url.back() == '/')
    url.pop_back();
  const std::string tail = "/dcap";
  if (url.size() > tail.size() && url.compare(url.size() - tail.size(), tail.size(), tail) == 0)
    url.resize(url.size() - tail.size());
  while (!url.empty() && url.back() == '/')
    url.pop_back();
  return url;
}

#if defined(USE_ESP32)
bool nvs_get_string_value(nvs_handle_t h, const char *key, std::string *out) {
  size_t len = 0;
  if (nvs_get_str(h, key, nullptr, &len) != ESP_OK || len == 0)
    return false;
  std::string s(len, '\0');
  if (nvs_get_str(h, key, s.data(), &len) != ESP_OK)
    return false;
  s.resize(len > 0 ? len - 1 : 0);
  *out = std::move(s);
  return true;
}
// PEM blocks are stored as a NUL-terminated blob (no 4000-byte string limit).
bool nvs_get_blob_value(nvs_handle_t h, const char *key, std::string *out) {
  size_t len = 0;
  if (nvs_get_blob(h, key, nullptr, &len) != ESP_OK || len == 0)
    return false;
  std::string s(len, '\0');
  if (nvs_get_blob(h, key, s.data(), &len) != ESP_OK)
    return false;
  s.resize(len);
  while (!s.empty() && s.back() == '\0')
    s.pop_back();
  *out = std::move(s);
  return true;
}
bool nvs_set_blob_value(nvs_handle_t h, const char *key, const std::string &value) {
  return nvs_set_blob(h, key, value.c_str(), value.size() + 1) == ESP_OK;
}
#endif

}  // namespace

bool SungrowCsip::configure_(const RuntimeSettings &in) {
  RuntimeSettings s = in;
  s.base_url = normalize_url(s.base_url);
  s.client_cert = ensure_newline(trim(s.client_cert));
  s.client_key = ensure_newline(trim(s.client_key));
  s.ca_cert = ensure_newline(trim(s.ca_cert));
  s.lfdi = trim(s.lfdi);
  for (auto &ch : s.lfdi)
    ch = static_cast<char>(std::toupper(static_cast<unsigned char>(ch)));
  s.csip_namespace = trim(s.csip_namespace);
  if (s.csip_namespace.empty())
    s.csip_namespace = "https://csipaus.org/ns";
  if (s.poll_ms < 5000)
    s.poll_ms = 5000;
  if (s.poll_ms > 3600000)
    s.poll_ms = 3600000;
  if (s.rated_w < 0)
    s.rated_w = 0;
  this->base_url_ = s.base_url;
  this->client_cert_ = s.client_cert;
  this->client_key_ = s.client_key;
  this->ca_cert_ = s.ca_cert;
  this->lfdi_ = s.lfdi;
  this->csip_ns_ = s.csip_namespace;
  this->rated_w_ = s.rated_w;
  this->poll_ms_ = s.poll_ms;
  this->set_grad_w_ = s.set_grad_w;
  this->device_ = s.device;
  this->enabled_ = s.enabled;
  if (this->lfdi_.empty())
    this->lfdi_ = this->lfdi_from_cert_();
  this->configured_ = !this->base_url_.empty() && this->base_url_.rfind("https://", 0) == 0 &&
                      !this->client_cert_.empty() && !this->client_key_.empty() && this->rated_w_ >= 1.0;
  return this->configured_;
}

#if defined(USE_ESP32)
bool SungrowCsip::load_runtime_(RuntimeSettings *s) {
  nvs_handle_t h;
  if (nvs_open("csip_aus", NVS_READONLY, &h) != ESP_OK)
    return false;
  RuntimeSettings r;
  bool ok = nvs_get_string_value(h, "url", &r.base_url) && nvs_get_blob_value(h, "cert", &r.client_cert) &&
            nvs_get_blob_value(h, "key", &r.client_key);
  if (ok) {
    (void) nvs_get_blob_value(h, "ca", &r.ca_cert);
    (void) nvs_get_string_value(h, "lfdi", &r.lfdi);
    (void) nvs_get_string_value(h, "ns", &r.csip_namespace);
    uint32_t u = 0;
    if (nvs_get_u32(h, "rated", &u) == ESP_OK)
      r.rated_w = static_cast<double>(u);
    else
      ok = false;
    if (nvs_get_u32(h, "poll", &u) == ESP_OK)
      r.poll_ms = u;
    if (nvs_get_u32(h, "grad", &u) == ESP_OK)
      r.set_grad_w = static_cast<int>(u);
    if (nvs_get_u32(h, "device", &u) == ESP_OK)
      r.device = static_cast<uint8_t>(u);
    uint8_t en = 1;
    if (nvs_get_u8(h, "enabled", &en) == ESP_OK)
      r.enabled = en != 0;
  }
  nvs_close(h);
  if (!ok || !validate_runtime_settings(r, nullptr)) {
    if (ok)
      ESP_LOGW(TAG, "stored CSIP-AUS settings are invalid; ignoring them");
    return false;
  }
  *s = r;
  return true;
}

bool SungrowCsip::save_runtime_(const RuntimeSettings &s, std::string *why) {
  nvs_handle_t h;
  esp_err_t err = nvs_open("csip_aus", NVS_READWRITE, &h);
  if (err != ESP_OK) {
    if (why != nullptr)
      *why = std::string("NVS open failed: ") + esp_err_to_name(err);
    return false;
  }
  bool ok = nvs_set_str(h, "url", s.base_url.c_str()) == ESP_OK;
  ok = ok && nvs_set_blob_value(h, "cert", s.client_cert);
  ok = ok && nvs_set_blob_value(h, "key", s.client_key);
  ok = ok && nvs_set_blob_value(h, "ca", s.ca_cert);
  ok = ok && nvs_set_str(h, "lfdi", s.lfdi.c_str()) == ESP_OK;
  ok = ok && nvs_set_str(h, "ns", s.csip_namespace.c_str()) == ESP_OK;
  ok = ok && nvs_set_u32(h, "rated", static_cast<uint32_t>(std::lround(s.rated_w))) == ESP_OK;
  ok = ok && nvs_set_u32(h, "poll", s.poll_ms) == ESP_OK;
  ok = ok && nvs_set_u32(h, "grad", static_cast<uint32_t>(std::max(0, s.set_grad_w))) == ESP_OK;
  ok = ok && nvs_set_u32(h, "device", s.device) == ESP_OK;
  uint8_t en = s.enabled ? 1 : 0;
  ok = ok && nvs_set_u8(h, "enabled", en) == ESP_OK;
  if (ok)
    err = nvs_commit(h);
  else
    err = ESP_FAIL;
  nvs_close(h);
  if (!ok) {
    if (why != nullptr)
      *why = std::string("NVS write failed: ") + esp_err_to_name(err);
    return false;
  }
  return true;
}
#else
bool SungrowCsip::load_runtime_(RuntimeSettings *) { return false; }
bool SungrowCsip::save_runtime_(const RuntimeSettings &, std::string *why) {
  if (why != nullptr)
    *why = "runtime settings need ESP32 NVS";
  return false;
}
#endif

void SungrowCsip::setup() {
  RuntimeSettings s;
  s.base_url = this->base_url_;
  s.client_cert = this->client_cert_;
  s.client_key = this->client_key_;
  s.ca_cert = this->ca_cert_;
  s.lfdi = this->lfdi_;
  s.csip_namespace = this->csip_ns_;
  s.rated_w = this->rated_w_;
  s.poll_ms = this->poll_ms_;
  s.set_grad_w = this->set_grad_w_;
  s.device = this->device_;
  s.enabled = this->enabled_;
  if (this->runtime_settings_) {
    RuntimeSettings stored;
    if (load_runtime_(&stored)) {
      s = stored;
      this->settings_from_runtime_ = true;
    }
  }
  if (this->configure_(s)) {
    this->state_ = "idle";
    if (this->lfdi_.empty())
      ESP_LOGW(TAG, "no LFDI derived from the client certificate (or configured lfdi): using the server's first EndDevice");
    ESP_LOGI(TAG, "CSIP-AUS client: server %s, LFDI %s, rated %d W, poll every %u s", this->base_url_.c_str(),
             this->lfdi_.empty() ? "(server)" : this->lfdi_.c_str(), static_cast<int>(this->rated_w_),
             static_cast<unsigned>(this->poll_ms_ / 1000));
  } else {
    this->state_ = "unconfigured";
    if (this->runtime_settings_) {
      ESP_LOGI(TAG, "CSIP-AUS client not configured yet; POST base_url, rated_w and the client certificate/key to "
                    "/api/csip_settings (tools/configure_csip.py)");
    } else {
      ESP_LOGW(TAG, "CSIP-AUS client has incomplete settings");
    }
  }
  this->publish_();
}

void SungrowCsip::dump_config() {
  ESP_LOGCONFIG(TAG, "CSIP-AUS client:");
  ESP_LOGCONFIG(TAG, "  runtime settings: %s", this->runtime_settings_ ? "yes (POST /api/csip_settings)" : "no");
  ESP_LOGCONFIG(TAG, "  server: %s", this->base_url_.empty() ? "(not configured)" : this->base_url_.c_str());
  ESP_LOGCONFIG(TAG, "  rated power: %d W", static_cast<int>(this->rated_w_));
  ESP_LOGCONFIG(TAG, "  inverter device: %u", static_cast<unsigned>(this->device_));
  ESP_LOGCONFIG(TAG, "  CSIP-AUS namespace: %s", this->csip_ns_.c_str());
  ESP_LOGCONFIG(TAG, "  poll interval: %u ms", static_cast<unsigned>(this->poll_ms_));
  ESP_LOGCONFIG(TAG, "  enabled: %s", this->enabled_ ? "yes" : "no");
  ESP_LOGCONFIG(TAG, "  configured: %s", this->configured_ ? "yes" : "no");
}

std::string SungrowCsip::settings_json() const {
  std::string j = "{\"available\":true,\"runtime_settings\":";
  j += this->runtime_settings_ ? "true" : "false";
  j += ",\"managed_by_yaml\":";
  j += this->runtime_settings_ ? "false" : "true";
  j += ",\"configured\":";
  j += this->configured_ ? "true" : "false";
  j += ",\"source\":\"";
  if (!this->runtime_settings_)
    j += "yaml";
  else if (this->settings_pending_ || this->settings_from_runtime_)
    j += "runtime";
  else if (this->configured_)
    j += "yaml";
  else
    j += "none";
  j += "\",\"base_url\":";
  json_str(j, this->base_url_);
  j += ",\"rated_w\":";
  j += std::to_string(static_cast<int>(std::lround(this->rated_w_)));
  j += ",\"enabled\":";
  j += this->enabled_ ? "true" : "false";
  j += ",\"poll_ms\":";
  j += std::to_string(this->poll_ms_);
  j += ",\"set_grad_w\":";
  j += std::to_string(this->set_grad_w_);
  j += ",\"device\":";
  j += std::to_string(static_cast<unsigned>(this->device_));
  j += ",\"csip_namespace\":";
  json_str(j, this->csip_ns_);
  j += ",\"lfdi\":";
  json_str(j, this->lfdi_);
  j += ",\"has_cert\":";
  j += this->client_cert_.empty() ? "false" : "true";
  j += ",\"has_key\":";
  j += this->client_key_.empty() ? "false" : "true";
  j += ",\"has_ca\":";
  j += this->ca_cert_.empty() ? "false" : "true";
  j += ",\"state\":";
  json_str(j, this->state_);
  j += ",\"active_control\":";
  json_str(j, this->active_control_);
  j += ",\"last_error\":";
  json_str(j, this->last_error_);
  j += '}';
  return j;
}

bool SungrowCsip::apply_settings_body(const std::string &body, std::string *why) {
  if (!this->runtime_settings_) {
    if (why != nullptr)
      *why = "CSIP settings are compiled into the configuration (runtime_settings is off)";
    return false;
  }
  RuntimeSettings s;
  if (!parse_runtime_settings_body(body, &s, why))
    return false;
  if (!save_runtime_(s, why))
    return false;
  this->pending_ = s;
  this->settings_pending_ = true;
  return true;
}

void SungrowCsip::apply_pending_() {
  const RuntimeSettings s = this->pending_;
  this->settings_pending_ = false;
  const bool ok = this->configure_(s);
  this->settings_from_runtime_ = ok;
  this->polled_once_ = false;
  this->next_poll_ms_ = 0;
  this->responses_ = ResponseState{};
  this->der_discovered_ = false;
  this->der_cap_put_ = false;
  this->der_set_put_ = false;
  this->der_cap_url_.clear();
  this->der_set_url_.clear();
  this->der_status_url_.clear();
  this->status_sent_ = false;
  this->result_ = PollResult{};
  this->active_control_.clear();
  this->last_error_.clear();
  this->state_ = ok ? "idle" : "unconfigured";
  ESP_LOGI(TAG, "CSIP-AUS settings applied: server %s, LFDI %s, rated %d W", this->base_url_.c_str(),
           this->lfdi_.empty() ? "(server)" : this->lfdi_.c_str(), static_cast<int>(this->rated_w_));
  this->publish_();
}

std::string SungrowCsip::lfdi_from_cert_() const {
#if defined(USE_ESP32)
  // LFDI: the first 20 bytes of the SHA-256 of the DER SubjectPublicKeyInfo, uppercase hex.
  if (this->client_cert_.empty())
    return "";
  auto *crt = static_cast<mbedtls_x509_crt *>(calloc(1, sizeof(mbedtls_x509_crt)));
  if (crt == nullptr)
    return "";
  std::string out;
  mbedtls_x509_crt_init(crt);
  if (mbedtls_x509_crt_parse(crt, reinterpret_cast<const unsigned char *>(this->client_cert_.c_str()),
                             this->client_cert_.size() + 1) == 0) {
    unsigned char der[1024];
    const int n = mbedtls_pk_write_pubkey_der(&crt->pk, der, sizeof(der));
    if (n > 0) {
      unsigned char hash[32];
      mbedtls_sha256_context ctx;
      mbedtls_sha256_init(&ctx);
      mbedtls_sha256_starts(&ctx, 0);
      mbedtls_sha256_update(&ctx, der + sizeof(der) - n, static_cast<size_t>(n));
      mbedtls_sha256_finish(&ctx, hash);
      mbedtls_sha256_free(&ctx);
      char hex[41];
      for (int i = 0; i < 20; i++)
        std::snprintf(hex + 2 * i, 3, "%02X", hash[i]);
      hex[40] = '\0';
      out = hex;
    } else {
      ESP_LOGW(TAG, "cannot extract the public key from the client certificate");
    }
  } else {
    ESP_LOGW(TAG, "cannot parse the client certificate (PEM)");
  }
  mbedtls_x509_crt_free(crt);
  free(crt);
  return out;
#else
  return "";
#endif
}

void SungrowCsip::poll_task_(void *arg) {
  auto *self = static_cast<SungrowCsip *>(arg);
  self->poll_once_();
  self->poll_done_.store(true, std::memory_order_release);
  vTaskDelete(nullptr);
}

void SungrowCsip::poll_once_() {
  PollResult r;
  const std::string &cert = this->client_cert_;
  const std::string &key = this->client_key_;
  const std::string &ca = this->ca_cert_;
  auto request = [&](const char *method, const std::string &url, const std::string &body,
                     const std::string &ctype) { return http_request(method, url, body, ctype, cert, key, ca); };
  auto get = [&](const std::string &url) { return request("GET", url, "", ""); };

  // 1. Discovery: DeviceCapability -> Time -> EndDeviceList.
  HttpResponse resp = get(resolve_url(this->base_url_, "dcap"));
  if (resp.status != 200) {
    r.error = resp.transport_ok() ? "dcap: HTTP " + std::to_string(resp.status) : "dcap: " + resp.error;
    this->result_ = r;
    return;
  }
  const DeviceCapability dcap = parse_dcap(resp.body);
  int64_t server_now = 0;
  if (!dcap.time_link.empty()) {
    resp = get(resolve_url(this->base_url_, dcap.time_link));
    if (resp.ok())
      server_now = parse_time(resp.body);
  }
#if defined(USE_ESP32)
  if (server_now > 0) {
    const time_t cur = ::time(nullptr);
    const long long diff = static_cast<long long>(server_now) - static_cast<long long>(cur);
    if (diff > 5 || diff < -5) {
      struct timeval tv = {static_cast<time_t>(server_now), 0};
      if (settimeofday(&tv, nullptr) == 0)
        ESP_LOGI(TAG, "system clock set from the utility server (was off by %lld s)", diff);
    }
  }
  const int64_t now = server_now > 0 ? server_now : static_cast<int64_t>(::time(nullptr));
#else
  const int64_t now = server_now > 0 ? server_now : static_cast<int64_t>(::time(nullptr));
#endif
  if (dcap.end_device_list_link.empty()) {
    r.error = "no EndDeviceListLink in dcap";
    this->result_ = r;
    return;
  }
  resp = get(resolve_url(this->base_url_, dcap.end_device_list_link));
  if (!resp.ok()) {
    r.error = resp.transport_ok() ? "edev: HTTP " + std::to_string(resp.status) : "edev: " + resp.error;
    this->result_ = r;
    return;
  }
  const auto devs = parse_end_devices(resp.body);
  const EndDevice *ed = find_end_device(devs, this->lfdi_);
  if (ed == nullptr) {
    r.error = "no EndDevice at the server";
    this->result_ = r;
    return;
  }
  if (this->lfdi_.empty() && !ed->lfdi.empty())
    this->lfdi_ = ed->lfdi;

  // 2. FunctionSetAssignments -> DERPrograms -> DERControls + DefaultDERControl.
  std::vector<Control> controls, defaults;
  if (!ed->fsa_list.empty()) {
    resp = get(resolve_url(this->base_url_, ed->fsa_list));
    if (resp.ok()) {
      int program_index = 0;
      for (const auto &fsa : parse_fsa_list(resp.body)) {
        if (fsa.der_program_list.empty())
          continue;
        HttpResponse presp = get(resolve_url(this->base_url_, fsa.der_program_list));
        if (!presp.ok())
          continue;
        for (const auto &p : parse_derp_list(presp.body)) {
          if (!p.derc_list.empty()) {
            HttpResponse cresp = get(resolve_url(this->base_url_, p.derc_list));
            if (cresp.ok()) {
              for (auto &c : parse_derc_list(cresp.body)) {
                c.primacy = p.primacy;
                c.program_index = program_index;
                controls.push_back(c);
              }
            }
          }
          if (!p.dderc.empty()) {
            HttpResponse dresp = get(resolve_url(this->base_url_, p.dderc));
            Control d;
            if (dresp.ok() && parse_dderc(dresp.body, d)) {
              d.primacy = p.primacy;
              d.program_index = program_index;
              defaults.push_back(d);
            }
          }
          program_index++;
        }
      }
    }
  }

  // 3. Pick the active control and send the responses it asks for.
  Control chosen;
  const bool has = select_control(controls, defaults, now, chosen);
  for (const auto &pr : plan_responses(controls, has ? &chosen : nullptr, now, this->responses_)) {
    const std::string url = resolve_url(this->base_url_, pr.url);
    HttpResponse presp =
        request("POST", url, build_control_response(pr.mrid, pr.status, this->lfdi_, now), "application/sep+xml");
    if (!presp.ok()) {
      ESP_LOGW(TAG, "response %u for %s failed: %s", static_cast<unsigned>(pr.status), pr.mrid.c_str(),
               presp.transport_ok() ? ("HTTP " + std::to_string(presp.status)).c_str() : presp.error.c_str());
      // Let RECEIVED / STARTED / COMPLETED be retried on the next poll.
      if (pr.status == ResponseStatus::RECEIVED || pr.status == ResponseStatus::STARTED ||
          pr.status == ResponseStatus::COMPLETED) {
        const int bit = pr.status == ResponseStatus::RECEIVED ? 1 : pr.status == ResponseStatus::STARTED ? 2 : 4;
        auto it = this->responses_.seen.find(pr.mrid);
        if (it != this->responses_.seen.end())
          it->second &= ~bit;
        if (pr.status == ResponseStatus::STARTED && this->responses_.active == pr.mrid)
          this->responses_.active.clear();
      }
    } else {
      ESP_LOGI(TAG, "control %s: response %u sent (HTTP %d)", pr.mrid.c_str(), static_cast<unsigned>(pr.status),
               presp.status);
    }
  }

  // 4. Publish DERCapability / DERSettings / DERStatus to the server's DER resources.
  if (!ed->der_list.empty() && !this->der_discovered_) {
    HttpResponse dresp = get(resolve_url(this->base_url_, ed->der_list));
    if (dresp.ok()) {
      this->der_cap_url_ = xml_attr(dresp.body, "DERCapabilityLink", "href");
      this->der_set_url_ = xml_attr(dresp.body, "DERSettingsLink", "href");
      this->der_status_url_ = xml_attr(dresp.body, "DERStatusLink", "href");
      this->der_discovered_ = true;
      ESP_LOGI(TAG, "DER resources: capability %s, settings %s, status %s",
               this->der_cap_url_.empty() ? "-" : this->der_cap_url_.c_str(),
               this->der_set_url_.empty() ? "-" : this->der_set_url_.c_str(),
               this->der_status_url_.empty() ? "-" : this->der_status_url_.c_str());
    } else {
      ESP_LOGW(TAG, "DER resource %s: %s", ed->der_list.c_str(),
               dresp.transport_ok() ? ("HTTP " + std::to_string(dresp.status)).c_str() : dresp.error.c_str());
    }
  }
  const uint32_t modes = MODE_CONNECT | MODE_ENERGIZE | MODE_MAX_LIM_W;
  const uint32_t doe = DOE_EXP_LIM_W;
  if (!this->der_cap_url_.empty() && !this->der_cap_put_) {
    HttpResponse presp = request("PUT", resolve_url(this->base_url_, this->der_cap_url_),
                                 build_der_capability(this->rated_w_, modes, doe, this->csip_ns_), "application/sep+xml");
    if (presp.ok()) {
      this->der_cap_put_ = true;
      ESP_LOGI(TAG, "DERCapability uploaded (HTTP %d)", presp.status);
    } else {
      ESP_LOGW(TAG, "DERCapability PUT failed: %s",
               presp.transport_ok() ? ("HTTP " + std::to_string(presp.status)).c_str() : presp.error.c_str());
    }
  }
  if (!this->der_set_url_.empty() && !this->der_set_put_) {
    HttpResponse presp =
        request("PUT", resolve_url(this->base_url_, this->der_set_url_),
                build_der_settings(this->rated_w_, modes, doe, this->set_grad_w_, now, this->csip_ns_),
                "application/sep+xml");
    if (presp.ok()) {
      this->der_set_put_ = true;
      ESP_LOGI(TAG, "DERSettings uploaded (HTTP %d)", presp.status);
    } else {
      ESP_LOGW(TAG, "DERSettings PUT failed: %s",
               presp.transport_ok() ? ("HTTP " + std::to_string(presp.status)).c_str() : presp.error.c_str());
    }
  }
  if (!this->der_status_url_.empty()) {
    const bool connected = this->connected_.load(std::memory_order_relaxed);
    if (!this->status_sent_ || connected != this->last_status_connected_ ||
        (now - this->last_status_ts_) >= 300) {
      HttpResponse presp = request("PUT", resolve_url(this->base_url_, this->der_status_url_),
                                   build_der_status(connected, now), "application/sep+xml");
      if (presp.ok()) {
        this->status_sent_ = true;
        this->last_status_ts_ = now;
        this->last_status_connected_ = connected;
        ESP_LOGI(TAG, "DERStatus uploaded: %s (HTTP %d)", connected ? "connected" : "disconnected", presp.status);
      } else {
        ESP_LOGW(TAG, "DERStatus PUT failed: %s",
                 presp.transport_ok() ? ("HTTP " + std::to_string(presp.status)).c_str() : presp.error.c_str());
      }
    }
  }

  // 5. Hand the chosen control to the loop.
  r.ok = true;
  r.has_control = has;
  r.control = chosen;
  r.now = now;
  this->result_ = r;
}

void SungrowCsip::loop() {
  if (this->poll_done_.exchange(false, std::memory_order_acquire)) {
    this->poll_running_.store(false, std::memory_order_relaxed);
    if (!this->settings_pending_) {
      const PollResult &r = this->result_;
      if (r.ok) {
        this->state_ = r.has_control ? "active" : "idle";
        this->last_error_.clear();
        this->active_control_ =
            r.has_control ? (r.control.mrid.empty() || r.control.is_default ? "default" : r.control.mrid) : "";
        this->apply_(r);
        this->connected_.store(!this->applied_.stopped, std::memory_order_relaxed);
      } else {
        this->state_ = "error";
        this->last_error_ = r.error;
        ESP_LOGW(TAG, "poll failed: %s", r.error.c_str());
      }
      this->polls_++;
      this->publish_();
    }
  }
  if (this->settings_pending_ && !this->poll_running_.load(std::memory_order_relaxed))
    this->apply_pending_();
  if (!this->configured_ || !this->enabled_ || this->base_url_.empty())
    return;
#ifdef USE_NETWORK
  if (!network::is_connected())
    return;
#endif
  const uint32_t now = millis();
  if (!this->poll_running_.load(std::memory_order_relaxed) &&
      (!this->polled_once_ || static_cast<int32_t>(now - this->next_poll_ms_) >= 0)) {
    this->polled_once_ = true;
    this->next_poll_ms_ = now + this->poll_ms_;
    this->result_ = PollResult{};
    this->poll_running_.store(true, std::memory_order_relaxed);
    if (xTaskCreate(&SungrowCsip::poll_task_, "csip_poll", 8192, this, 2, nullptr) != pdPASS) {
      this->poll_running_.store(false, std::memory_order_relaxed);
      this->state_ = "error";
      this->last_error_ = "poll task start failed";
      ESP_LOGW(TAG, "cannot start the poll task");
      this->publish_();
    } else {
      this->state_ = "polling";
      this->publish_();
    }
  }
}

void SungrowCsip::apply_(const PollResult &r) {
#ifdef CSIP_AUS_BIND_CONTROL
  if (this->control_ == nullptr)
    return;
  const Control *c = r.has_control ? &r.control : nullptr;
  const auto cmds = plan_commands(c, this->rated_w_, this->applied_);
  static const auto noop = [](const sungrow_control::WriteResult &) {};
  const char *profile = this->control_->core().profile_name(this->device_);
  const bool string_profile = profile != nullptr && std::strcmp(profile, "string") == 0;
  for (const auto &cmd : cmds) {
    if (cmd.kind == CommandKind::STOP || cmd.kind == CommandKind::START) {
      uint16_t addr = 0;
      if (!this->control_->core().address_for_key(this->device_, "start_stop", &addr) &&
          !this->control_->core().address_for_key(this->device_, "hybrid_start_stop", &addr) &&
          !this->control_->core().address_for_key(this->device_, "power_switch", &addr)) {
        ESP_LOGW(TAG, "no start/stop register for device %u", static_cast<unsigned>(this->device_));
        continue;
      }
      const uint16_t v = cmd.kind == CommandKind::STOP ? 0xCE : 0xCF;
      const auto verdict = this->control_->write(this->device_, addr, &v, 1, false, "csip-aus", noop);
      if (verdict == sungrow_control::Verdict::OK) {
        mark_applied(&this->applied_, cmd);
        ESP_LOGI(TAG, "inverter %s (register %u)", cmd.kind == CommandKind::STOP ? "stopped" : "started", addr);
      } else
        ESP_LOGW(TAG, "inverter %s refused: %s", cmd.kind == CommandKind::STOP ? "stop" : "start",
                 sungrow_control::verdict_name(verdict));
      continue;
    }
    // Power limitation: string profile only (5007 switch, 5008 setting in 0.1 %).
    if (!string_profile) {
      ESP_LOGW(TAG, "device %u profile %s has no power limitation mapping; CSIP limit ignored",
               static_cast<unsigned>(this->device_), profile != nullptr ? profile : "(none)");
      // A known non-string profile cannot enact limits: remember the target so it is not retried
      // every poll. An unknown profile (inverter not discovered yet) is retried.
      if (profile != nullptr)
        mark_applied(&this->applied_, cmd);
      continue;
    }
    uint16_t sw = 0, pct = 0;
    if (!this->control_->core().address_for_key(this->device_, "power_limit_switch", &sw) ||
        !this->control_->core().address_for_key(this->device_, "power_limit_pct", &pct)) {
      ESP_LOGW(TAG, "device %u has no power_limit rules", static_cast<unsigned>(this->device_));
      continue;
    }
    if (cmd.kind == CommandKind::SET_LIMIT) {
      const uint16_t tenths = static_cast<uint16_t>(std::max(0, std::min(1000, cmd.limit_tenths)));
      sungrow_control::Verdict verdict;
      if (pct == sw + 1) {
        const uint16_t vals[2] = {0xAA, tenths};
        verdict = this->control_->write(this->device_, sw, vals, 2, true, "csip-aus", noop);
      } else {
        const uint16_t vals[2] = {0xAA, tenths};
        verdict = this->control_->write(this->device_, sw, &vals[0], 1, true, "csip-aus", noop);
        if (verdict == sungrow_control::Verdict::OK)
          verdict = this->control_->write(this->device_, pct, &vals[1], 1, true, "csip-aus", noop);
      }
      if (verdict == sungrow_control::Verdict::OK) {
        mark_applied(&this->applied_, cmd);
        ESP_LOGI(TAG, "power limit %u.%u %%", tenths / 10, tenths % 10);
      } else
        ESP_LOGW(TAG, "power limit refused: %s", sungrow_control::verdict_name(verdict));
    } else if (cmd.kind == CommandKind::CLEAR_LIMIT) {
      const uint16_t v = 0x55;
      const auto verdict = this->control_->write(this->device_, sw, &v, 1, true, "csip-aus", noop);
      if (verdict == sungrow_control::Verdict::OK) {
        mark_applied(&this->applied_, cmd);
        ESP_LOGI(TAG, "power limit cleared");
      } else
        ESP_LOGW(TAG, "power limit clear refused: %s", sungrow_control::verdict_name(verdict));
    }
  }
#else
  (void) r;
#endif
}

void SungrowCsip::publish_() {
#ifdef USE_TEXT_SENSOR
  if (this->state_sensor_ != nullptr && this->pub_state_ != this->state_) {
    this->pub_state_ = this->state_;
    this->state_sensor_->publish_state(this->pub_state_);
  }
  if (this->active_control_sensor_ != nullptr && this->pub_active_ != this->active_control_) {
    this->pub_active_ = this->active_control_;
    this->active_control_sensor_->publish_state(this->pub_active_);
  }
  if (this->last_error_sensor_ != nullptr && this->pub_error_ != this->last_error_) {
    this->pub_error_ = this->last_error_;
    this->last_error_sensor_->publish_state(this->pub_error_);
  }
#endif
}

}  // namespace esphome::csip_aus
