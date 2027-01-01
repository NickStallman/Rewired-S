import { validateCloudVersion, validateMqtt, type MqttForm } from "./settings_forms.js";

type Broker = Pick<MqttForm, "host" | "port" | "username" | "prefix" | "tls">;
export interface Profile {
  schema: "rewired-s/s2/1";
  mqtt: Broker;
  override: string;
  uplink: boolean;
  modbus: boolean;
}

export function snapshot(m: Broker, override: string, uplink: boolean, modbus: boolean): Profile {
  const { host, port, username, prefix, tls } = m;
  return { schema: "rewired-s/s2/1", mqtt: { host, port, username, prefix, tls }, override, uplink, modbus };
}

function exact(value: unknown, fields: string): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).sort().join(" ") === fields;
}

export function parseProfile(text: string): Profile {
  if (text.length > 4096) throw Error("Profile too large");
  const p = JSON.parse(text);
  if (!exact(p, "modbus mqtt override schema uplink") || p.schema !== "rewired-s/s2/1" ||
      typeof p.uplink !== "boolean" || typeof p.modbus !== "boolean" ||
      typeof p.override !== "string" || validateCloudVersion(p.override) ||
      !exact(p.mqtt, "host port prefix tls username") || typeof p.mqtt.tls !== "boolean" ||
      ![p.mqtt.host, p.mqtt.port, p.mqtt.prefix, p.mqtt.username].every(
        v => typeof v === "string" && !/[\x00-\x1f\x7f]/.test(v)) ||
      validateMqtt({ ...p.mqtt, password: "", clearPassword: false }))
    throw Error("Invalid WiNet-S2 profile");
  return snapshot(p.mqtt, p.override, p.uplink, p.modbus);
}
