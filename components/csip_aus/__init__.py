"""csip_aus: direct CSIP-AUS (SA TS 5573 / IEEE 2030.5) client for the WiNet dongles.

Polls the utility server for the EndDevice, its FunctionSetAssignments, DERPrograms and
DERControls plus DefaultDERControl, answers the controls that ask for DERControlResponses, and
publishes DERCapability, DERSettings and DERStatus to the server's DER resources. The selected
control is enacted on a string inverter through `sungrow_control` (power limitation 5007/5008
from opModExpLimW / opModMaxLimW, start/stop 5006 from opModConnect / opModEnergize) and is
subject to the "Inverter writes enabled" switch. docs/csip_aus.md has the details, setup and
limitations.

YAML (common/csip_aus.yaml is the ready-made package):

    csip_aus:
      base_url: https://utility.example        # server root (or the .../dcap URL)
      rated_w: 5000                            # inverter AC rating (export limits are converted)
      client_cert: !secret csip_client_cert    # X.509 client certificate, PEM (LFDI is its hash)
      client_key: !secret csip_client_key      # private key, PEM
      # ca_cert: !secret csip_ca_cert         # server CA, PEM; default: ESP-IDF certificate bundle
      # lfdi: "518C61748B9C454A99D44A5260F0E8996E5F89B7"  # override the certificate hash
      # poll_interval: 30s
      # device: 0
      # set_grad_w: 100                      # hundredths of a percent per second
      # csip_namespace: https://csipaus.org/ns   # CSIP-AUS extension namespace (v1.3: .../ns/v1.3)
      # enabled: true
      # state: {name: CSIP state}
      # active_control: {name: CSIP active control}
      # last_error: {name: CSIP last error}
"""

import re

import esphome.codegen as cg
from esphome.components import esp32, text_sensor
import esphome.config_validation as cv
from esphome.const import CONF_ID, ENTITY_CATEGORY_DIAGNOSTIC

CODEOWNERS = ["@nickstallman"]
DEPENDENCIES = ["network"]
AUTO_LOAD = ["text_sensor"]

csip_aus_ns = cg.esphome_ns.namespace("csip_aus")
SungrowCsip = csip_aus_ns.class_("SungrowCsip", cg.Component)
SungrowControl = cg.esphome_ns.namespace("sungrow_control").class_("SungrowControl", cg.Component)

CONF_BASE_URL = "base_url"
CONF_CLIENT_CERT = "client_cert"
CONF_CLIENT_KEY = "client_key"
CONF_CA_CERT = "ca_cert"
CONF_LFDI = "lfdi"
CONF_RATED_W = "rated_w"
CONF_SET_GRAD_W = "set_grad_w"
CONF_CSIP_NAMESPACE = "csip_namespace"
CONF_POLL_INTERVAL = "poll_interval"
CONF_DEVICE = "device"
CONF_ENABLED = "enabled"
CONF_RUNTIME_SETTINGS = "runtime_settings"
CONF_SUNGROW_CONTROL_ID = "sungrow_control_id"
CONF_STATE = "state"
CONF_ACTIVE_CONTROL = "active_control"
CONF_LAST_ERROR = "last_error"

_LFDI_RE = re.compile(r"^[0-9A-Fa-f]{40}$")


def _base_url(value):
    value = cv.string_strict(value).strip()
    if not value.startswith("https://"):
        raise cv.Invalid("base_url must be an https:// URL")
    if len(value) > 256 or any(c.isspace() for c in value):
        raise cv.Invalid("base_url must be a single URL without spaces (at most 256 characters)")
    while value.endswith("/"):
        value = value[:-1]
    return value


def _pem(value):
    value = cv.string(value)
    if "-----BEGIN " not in value:
        raise cv.Invalid("expected a PEM block (-----BEGIN ...-----)")
    return value


def _lfdi(value):
    value = cv.string_strict(value).strip()
    if not _LFDI_RE.match(value):
        raise cv.Invalid("lfdi must be 40 hexadecimal characters (the SHA-256 of the certificate public key)")
    return value.upper()


def _validate(config):
    if config[CONF_RUNTIME_SETTINGS]:
        # Pre-built images: base_url / rated_w / certificates are stored in NVS from
        # POST /api/csip_settings (tools/configure_csip.py). Optional YAML values are defaults.
        return config
    missing = [k for k in (CONF_BASE_URL, CONF_RATED_W, CONF_CLIENT_CERT, CONF_CLIENT_KEY) if k not in config]
    if missing:
        raise cv.Invalid(
            "CSIP needs base_url, rated_w, client_cert and client_key (or runtime_settings: true to "
            "configure it over the web API); missing: " + ", ".join(missing)
        )
    return config


def _sibling_id(config, key, domain):
    """Explicit id, else the id of the single configured `domain` instance, else None."""
    from esphome.core import CORE

    if key in config:
        return config[key]
    conf = CORE.config.get(domain)
    if isinstance(conf, list):
        if len(conf) != 1:
            return None
        conf = conf[0]
    return conf[CONF_ID] if conf else None


CONFIG_SCHEMA = cv.All(
    cv.Schema(
        {
            cv.GenerateID(): cv.declare_id(SungrowCsip),
            cv.Optional(CONF_RUNTIME_SETTINGS, default=False): cv.boolean,
            cv.Optional(CONF_BASE_URL): _base_url,
            cv.Optional(CONF_CLIENT_CERT): _pem,
            cv.Optional(CONF_CLIENT_KEY): _pem,
            cv.Optional(CONF_CA_CERT): _pem,
            cv.Optional(CONF_LFDI): _lfdi,
            cv.Optional(CONF_RATED_W): cv.float_range(min=1.0, max=100000.0),
            cv.Optional(CONF_SET_GRAD_W, default=100): cv.int_range(min=0, max=65535),
            cv.Optional(CONF_CSIP_NAMESPACE, default="https://csipaus.org/ns"): cv.All(
                cv.string_strict, cv.Length(min=1, max=128)
            ),
            cv.Optional(CONF_POLL_INTERVAL, default="30s"): cv.All(
                cv.positive_time_period_milliseconds, cv.Range(min=cv.TimePeriod(seconds=5), max=cv.TimePeriod(hours=1))
            ),
            cv.Optional(CONF_DEVICE, default=0): cv.int_range(min=0, max=255),
            cv.Optional(CONF_ENABLED, default=True): cv.boolean,
            cv.Optional(CONF_SUNGROW_CONTROL_ID): cv.use_id(SungrowControl),
            cv.Optional(CONF_STATE): text_sensor.text_sensor_schema(
                entity_category=ENTITY_CATEGORY_DIAGNOSTIC, icon="mdi:transmission-tower"
            ),
            cv.Optional(CONF_ACTIVE_CONTROL): text_sensor.text_sensor_schema(
                entity_category=ENTITY_CATEGORY_DIAGNOSTIC, icon="mdi:sign-direction"
            ),
            cv.Optional(CONF_LAST_ERROR): text_sensor.text_sensor_schema(
                entity_category=ENTITY_CATEGORY_DIAGNOSTIC, icon="mdi:alert-circle-outline"
            ),
        }
    ).extend(cv.COMPONENT_SCHEMA),
    cv.only_on_esp32,
    _validate,
)


async def to_code(config):
    var = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(var, config)

    # ESP-IDF HTTP client over esp-tls (client certificate + private key, CA bundle or PEM).
    esp32.include_builtin_idf_component("esp_http_client")
    esp32.include_builtin_idf_component("esp-tls")
    esp32.require_certificate_bundle()

    control_id = _sibling_id(config, CONF_SUNGROW_CONTROL_ID, "sungrow_control")
    if control_id is None:
        raise cv.Invalid("csip_aus needs sungrow_control (common/control.yaml); set sungrow_control_id if there are several")
    cg.add_define("CSIP_AUS_BIND_CONTROL")
    cg.add(var.set_control(await cg.get_variable(control_id)))

    cg.add(var.set_runtime_settings(config[CONF_RUNTIME_SETTINGS]))
    if CONF_BASE_URL in config:
        cg.add(var.set_base_url(config[CONF_BASE_URL]))
    if CONF_CLIENT_CERT in config:
        cg.add(var.set_client_cert(config[CONF_CLIENT_CERT]))
    if CONF_CLIENT_KEY in config:
        cg.add(var.set_client_key(config[CONF_CLIENT_KEY]))
    if CONF_CA_CERT in config:
        cg.add(var.set_ca_cert(config[CONF_CA_CERT]))
    if CONF_LFDI in config:
        cg.add(var.set_lfdi(config[CONF_LFDI]))
    if CONF_RATED_W in config:
        cg.add(var.set_rated_w(config[CONF_RATED_W]))
    cg.add(var.set_set_grad_w(config[CONF_SET_GRAD_W]))
    cg.add(var.set_csip_namespace(config[CONF_CSIP_NAMESPACE]))
    cg.add(var.set_poll_interval(config[CONF_POLL_INTERVAL]))
    cg.add(var.set_device(config[CONF_DEVICE]))
    cg.add(var.set_enabled(config[CONF_ENABLED]))

    if conf := config.get(CONF_STATE):
        cg.add(var.set_state_sensor(await text_sensor.new_text_sensor(conf)))
    if conf := config.get(CONF_ACTIVE_CONTROL):
        cg.add(var.set_active_control_sensor(await text_sensor.new_text_sensor(conf)))
    if conf := config.get(CONF_LAST_ERROR):
        cg.add(var.set_last_error_sensor(await text_sensor.new_text_sensor(conf)))
