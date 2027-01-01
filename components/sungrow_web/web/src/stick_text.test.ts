import { plainState } from "./stick_text.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as { strictEqual(a: unknown, b: unknown): void };

test("technical states become readable", () => {
  assert.strictEqual(plainState("Uptime", "3725 s"), "1 h 2 min");
  assert.strictEqual(plainState("Last reset", "Software restart after 3794 s [build 2026-12-30]"), "Software restart after 1 h 3 min");
  assert.strictEqual(plainState("Cloud last publish", "20261231002229 rundata 2"), "31.12.2026, 00:22:29 · readings");
  assert.strictEqual(plainState("Cloud last command", "10307 settime"), "clock set (10307)");
  assert.strictEqual(plainState("Inverter last write", "dev 0 13080=[0x14] (mbtcp 192.0.2.13 unit 1): ok"), "Register 13080 = 20 · 192.0.2.13 · ok");
  assert.strictEqual(plainState("Free heap", "81234 B"), "81234 B");
});
