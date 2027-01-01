# Rewired-S web interface

The overview shows energy flow and today's readings. **Readings** separates inverter, attached battery and grid meter values. **Control** shows the settings supported by the selected inverter. Changes entered in a control field stay in the browser until confirmed. The inverter signal already carries the display value. The UI converts the entered value to the raw register unit when sending a command.

**Access** covers the existing local, MQTT, cloud and login settings. **System** provides restart, software slot information and settings backup. A backup can contain local connection details and MQTT usernames. Review it before sharing.

**Experts** contains the device log, reports, captures, grid code and protection settings. When the firmware reports support for the serial interface trace, register profiles or recent Modbus requests, the corresponding UI is available here. The standard firmware API is enough for the other pages. Choose English or German using the page header. Language selection stays in the browser.

## Local verification

From the repository root, install the pinned web dependencies with `npm ci --prefix components/sungrow_web/web`. Run `make web-assets` to regenerate the embedded bundle and `make web` to typecheck, run the web tests and verify the bundle.
