# CSIP-AUS client (IEEE 2030.5)

`components/csip_aus` is a direct CSIP-AUS (Common Smart Inverter Profile – Australia, SA TS 5573
/ IEEE 2030.5) client for the WiNet-S and WiNet-S2. It polls a utility server for DER controls
(site export and active-power limits, connect/energize), answers the controls that ask for a
`DERControlResponse`, publishes the inverter's `DERCapability`, `DERSettings` and `DERStatus`,
and enacts the selected control on a string inverter through `sungrow_control`. The stock
dongle's "Direct CSIP-AUS Client" is a separate implementation: it does not share certificates or
registration, so the utility enrolls the new client's LFDI (below).

The client is an optional package (`common/csip_aus.yaml`); without it the firmware makes no
CSIP-AUS connections. It runs on `network` and requires an inverter with a control profile
(`common/control.yaml`).

## Requirements

- The server base URL from the utility's handbook (for example `https://utility.example` or
  `https://utility.example/api/v2`). A URL ending in `/dcap` is accepted and shortened.
- The device certificate and private key the utility issued (PEM; the certificate file must
  include the full certificate chain of trust, leaf first, as the utility PKI issues it). The
  utility server authenticates the client by **mutual TLS**: it asks for this certificate during
  the handshake (an NMI alone is not authentication). The certificate must chain to the
  utility's own root CA (for United Energy / Powercor / CitiPower: their DERMS SERCA, issued
  through their MCA / OEM onboarding process, not a self-signed certificate). The utility
  registers the certificate's **LFDI** (the first 20 bytes of the SHA-256 of the DER-encoded
  leaf certificate, 40 hex characters) together with the site NMI; the firmware derives and
  logs it, and `tools/configure_csip.py` prints it. It can also be computed with `openssl`:
  `openssl x509 -outform der -in device.pem | sha256sum | head -c 40 | tr a-f A-F`
- The inverter's AC rating in watts (`rated_w`), needed to turn `opModExpLimW` (a site limit in
  W) into the string inverter's power-limitation percentage.
- A **string inverter** (SG-RS/RT/CX/HX profile `string`). The control profile attaches by device
  type; a hybrid has no mapping yet (its controls are logged and ignored; see below).
- The **Inverter writes enabled** switch on (`docs/control.md`). The client writes through the
  same `sungrow_control` gate as MQTT, Home Assistant and Modbus-TCP; with the switch off the
  polls and responses still run, and every inverter write is refused (`DISABLED` in the log).
- A server CA the ESP-IDF certificate bundle trusts, or its PEM in `ca_cert`.

## Configuration

### Pre-built images (runtime settings)

The pre-built images (`winet-s-prebuilt.yaml`, `winet-s2-prebuilt.yaml`) include the client with
`common/csip_aus_provisioned.yaml`. Its server URL, rating and client certificate/key are stored
in NVS, so the package can be installed before the utility credentials are at hand. Configure or
update them from the computer that can reach the dongle with `tools/configure_csip.py`, which
logs into the dongle's web UI (HTTP digest; default login `admin` / `rewired-s` until changed)
and posts to `/api/csip_settings`:

```sh
python3 tools/configure_csip.py --host 192.0.2.50 --password '<web password>' \
  --base-url https://utility.example/api/v2 --rated-w 5000 \
  --cert device.pem --key device.key
# optional: --ca ca.pem   --lfdi <40 hex>   --poll-seconds 30   --set-grad-w 100
#           --device 0     --csip-namespace https://csipaus.org/ns/v1.3   --disable
python3 tools/configure_csip.py --host 192.0.2.50 --password '<web password>' --status
```

The password can also come from `WINET_WEB_PASSWORD` or a prompt. The command stores the settings
in NVS (namespace `csip_aus`), restarts the poll immediately and prints the status, including the
**LFDI** to enroll with the utility. While unconfigured, **CSIP state** reads `unconfigured`. A
30 s button reset erases these settings together with ESPHome's NVS namespace. The same endpoint
takes a `text/plain` body in the format documented at the top of
`components/csip_aus/csip_settings.h` (`key=value` lines, then `---CERT---`, `---KEY---`,
`---CA---` blocks); `GET /api/csip_settings` returns the status without the certificate or key.
There is no CSIP card on the web UI Settings page yet.

### Compiled builds (YAML)

Add the package to a site file and fill in its two substitutions, then put the PEM blocks in
`secrets.yaml`:

```yaml
# sites/house.yaml
substitutions:
  name: house-inverter
  friendly_name: House Inverter
  csip_base_url: "https://utility.example/api/v2"
  csip_rated_w: "5000"                 # e.g. SG5.0RS
packages:
  entry: !include ../../winet-s.yaml
  csip_aus: !include ../../common/csip_aus.yaml
```

```yaml
# secrets.yaml (block scalars keep the PEM line breaks)
csip_client_cert: |
  -----BEGIN CERTIFICATE-----
  ...
  -----END CERTIFICATE-----
csip_client_key: |
  -----BEGIN PRIVATE KEY-----
  ...
  -----END PRIVATE KEY-----
# Only when the server uses a private CA (the example CA is built into the firmware):
# csip_ca_cert: |
#   -----BEGIN CERTIFICATE-----
#   ...
#   -----END CERTIFICATE-----
```

`common/csip_aus.yaml` sets `base_url`, `rated_w`, `client_cert`, `client_key`, and creates three
diagnostic text sensors: **CSIP state** (`idle`, `polling`, `active`, `error`), **CSIP active
control** (the active control's mRID or `default`) and **CSIP last error**. Options that can be
set under `csip_aus:` in the site file (or by editing the package):

| Key | Default | Meaning |
|---|---|---|
| `base_url` | — | Server root (`https://…`), or the `…/dcap` URL |
| `rated_w` | — | Inverter AC rating in watts (export limits convert against it) |
| `client_cert` | — | Client X.509 certificate chain, PEM (leaf first); the leaf's SHA-256 is the LFDI |
| `client_key` | — | Client private key, PEM |
| `ca_cert` | ESP-IDF bundle | Server CA certificate, PEM |
| `lfdi` | hash of `client_cert` | Override the LFDI (40 hex characters) |
| `poll_interval` | `30s` | Time between poll cycles (5 s to 1 h) |
| `device` | `0` | `sungrow_modbus` device index of the inverter |
| `set_grad_w` | `100` | `setGradW` in `DERSettings`, hundredths of a percent per second |
| `csip_namespace` | `https://csipaus.org/ns` | XML namespace of the CSIP-AUS extensions in the uploaded documents (CSIP-AUS v1.3 servers use `https://csipaus.org/ns/v1.3`) |
| `enabled` | `true` | Start polling after boot |
| `runtime_settings` | `false` | Pre-built images: take the settings above from NVS / `/api/csip_settings` instead of YAML (`common/csip_aus_provisioned.yaml` sets it) |

## How it works

Every poll runs in a short-lived worker task so TLS handshakes never stall the main loop or the
inverter polling:

1. `GET /dcap` → `TimeLink`, `EndDeviceListLink`. `GET` the `Time` resource and set the system
   clock from `currentTime` when it differs by more than 5 s.
2. `GET` the EndDevice list and select the EndDevice whose `LFDI` matches the client certificate
   (or the configured `lfdi`); an empty match falls back to the first EndDevice.
3. `GET` the EndDevice's FunctionSetAssignments → DERPrograms. For each program it fetches the
   `DERControlList` and the `DefaultDERControl`.
4. Select the control that applies now: among active `DERControl` intervals the lowest primacy
   value wins (a later start breaks a tie, then a control with a limit); with none active, the
   default control of the lowest-primacy program that has one.
5. `POST` the `DERControlResponse` documents (`application/sep+xml`) to the control's `replyTo`
   URL: status 1 received for new controls whose `responseRequired` asks for it, status 2 started
   when the control becomes active, status 3 completed when a started control's interval has
   passed, status 7 superseded for a previously active control replaced by another. A default
   control produces no responses. Failed received/started/completed posts are retried next poll.
6. `GET` the EndDevice's `DER` resource once and `PUT` `DERCapability` and `DERSettings` to its
   links; `PUT` `DERStatus` after the first poll, whenever the connected state changes and at
   least every 5 minutes. The documents advertise a photovoltaic DER (`type` 4), `rtgMaxW` /
   `setMaxW` = `rated_w`, modes opModConnect, opModEnergize and opModMaxLimW, and the CSIP-AUS
   DOE mode opModExpLimW.
7. The loop task enacts the selected control on the inverter through `sungrow_control`:

| Control | String inverter action |
|---|---|
| `opModExpLimW` (W) | Power limitation percentage = W / `rated_w` × 100, clamped 0–100 %, written as switch 0xAA and setting in 0.1 % (`5007`/`5008`, one fn 16) |
| `opModMaxLimW` (hundredths of a percent) | The same power limitation; when both are present the lower percentage applies |
| `opModConnect: false` or `opModEnergize: false` | Start/stop register (`start_stop`, 5006; protocol 4: 30045) = 0xCE (stop) |
| `opModConnect: true` / `opModEnergize: true` or no control | Start when a control had stopped it (0xCF); a limit is cleared (0x55 to 5007) when no control carries one or it resolves to 100 % |

Writes happen only when the target state changes, carry source `csip-aus` in the write log, and
go through the allow-list, range, online and rate-limit checks of `sungrow_control`. The string
profile's power-limit re-assert (`docs/control.md`) re-applies the last limit after a power-stage
restart. A poll failure leaves the last applied limit/stop state in place and sets **CSIP state**
to `error` with the reason in **CSIP last error**.

## Limitations

- **String inverters only.** The hybrid `export_power_limit` register is not mapped; a control
  targeting a hybrid is logged and not written. Generation, load and import limits
  (`opModGenLimW`, `opModLoadLimW`, `opModImpLimW`) and `opModFixedW` are parsed but have no
  inverter equivalent and are ignored.
- **Polling only.** The client does not create IEEE 2030.5 subscriptions or long-poll
  notifications; it discovers changes on the next `poll_interval` (default 30 s). Servers with
  very short-lived controls can be missed; lower `poll_interval` if the utility needs it.
- **No telemetry or registration.** `MirrorUsagePoint` readings (real-time power telemetry) and
  in-band EndDevice registration (`POST /edev`) are not implemented; the utility must register
  the certificate's LFDI out of band and derive metering from its own meter if it needs it.
- **No opt-out, pricing, messaging or program management.** `opModConnect` / `opModEnergize`
  stop and start the inverter; there is no separate disconnect relay or ramp rate control
  (`setGradW` / `rampTms` are published/parsed, the inverter's own ramp applies).
- **DERStatus is approximate.** `genConnectStatus` (`07` connected+available+operating, `00`
  disconnected) and `operationalModeStatus` follow the client's last start/stop command, updated
  at the next poll (or every 5 minutes), not the inverter's live running state.
- **Clock and time.** The system clock follows the server's `/tm`; the control intervals are
  evaluated against it. Without a valid clock `select_control` can only apply the default
  control.
- **Certificates at rest.** In a compiled build the client certificate and key are compiled into
  the firmware from `secrets.yaml`, like every ESPHome secret. In the pre-built images they are
  stored in NVS in the clear (these dongles have no flash encryption); use a device certificate
  issued for this installation, replace it with `tools/configure_csip.py` if needed, and use the
  web login. Server hostname verification uses the configured `ca_cert` or the ESP-IDF bundle.
- **Web UI.** Runtime CSIP settings are edited with `tools/configure_csip.py` / the JSON API, not
  yet with a form on the Settings page.
- **No stock compatibility.** The client is a fresh RFC/CSIP-AUS implementation (host tests for
  the XML resources, control selection, response plan and command mapping); it has not been
  tested against a live utility server. The utility may require an approved client or a
  certification test (for example the Cactus CSIP-AUS test suite) before enrolling it; the stock
  dongle's certificate and registration cannot be copied.
