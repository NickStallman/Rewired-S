import { META } from "./meta.gen.js";
import { TOPICS, topicOf } from "./signal_groups.js";

interface Assert {
  deepStrictEqual(a: unknown, b: unknown, msg?: string): void;
  strictEqual(a: unknown, b: unknown, msg?: string): void;
  ok(v: unknown, msg?: string): void;
}
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as Assert;

test("readings land under the topic people look for", () => {
  const inv = (l: string, u = "") => topicOf("inverter", l, u);
  assert.strictEqual(inv("Battery SOC", "%"), "battery");
  assert.strictEqual(inv("MPPT2 Voltage", "V"), "solar");
  assert.strictEqual(inv("Meter active power", "W"), "grid");
  assert.strictEqual(inv("Daily PV yield", "kWh"), "energy");
  assert.strictEqual(inv("Backup power", "W"), "house");
  assert.strictEqual(inv("Bus voltage", "V"), "inverter");
  assert.strictEqual(topicOf("battery", "Module 3 cell voltage max", "V"), "modules");
});

test("every signal of every family has a listed topic", () => {
  const ids = new Set(TOPICS.map((x) => x.id));
  for (const [family, rows] of Object.entries(META))
    for (const m of Object.values(rows)) assert.ok(ids.has(topicOf(family, m[0], m[1])));
});
