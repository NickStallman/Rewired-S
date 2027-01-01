import { parseProfile, snapshot } from "./profile.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as {
  deepStrictEqual(a: unknown, b: unknown): void;
  throws(f: () => void): void;
  ok(v: unknown): void;
};
const mqtt = { host: "mqtt.local", port: "1883", username: "test", password: "NEVER", prefix: "ha", tls: false };
const p = snapshot(mqtt, "", true, true);
test("settings round trip strips credentials", () => {
  const text = JSON.stringify(p);
  assert.ok(!text.includes("NEVER"));
  assert.deepStrictEqual(parseProfile(text), p);
});
test("reject malformed profiles, credentials, write switches and invalid destinations", () => {
  for (const bad of [null, { schema: "other" }, { writes: true }, { mqtt }, { uplink: "1" },
      { override: "bad" }, { mqtt: { ...p.mqtt, port: "70000" } }, { mqtt: { ...p.mqtt, host: "a\nb" } }])
    assert.throws(() => parseProfile(JSON.stringify(bad ? { ...p, ...bad } : null)));
  assert.throws(() => parseProfile("x".repeat(4097)));
});
