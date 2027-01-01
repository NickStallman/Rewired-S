import { combinationProblem, confirms, toRaw, whoControls, writeOrder } from "./control_logic.js";
import { WRITE_META } from "./meta.gen.js";

interface Assert {
  deepStrictEqual(a: unknown, b: unknown, msg?: string): void;
  strictEqual(a: unknown, b: unknown, msg?: string): void;
  ok(v: unknown, msg?: string): void;
}
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as Assert;

const D = WRITE_META;

test("a value read from the stick is written back unchanged", () => {
  // 100 % / 5 % / 10,000 W as /api/signals reports them (already scaled).
  const cases: [string, number, number][] = [
    ["max_soc", 100, 1000],
    ["min_soc", 5, 50],
    ["battery_max_charge_power", 10000, 1000],
    ["battery_max_discharge_power", 10000, 1000],
    ["battery_charging_start_power", 100, 10],
    ["reserved_soc_backup", 5, 5],
    ["export_power_limit", 20000, 20000],
    ["power_limit_pct", 55.5, 555],
  ];
  for (const [key, shown, raw] of cases) {
    assert.deepStrictEqual(toRaw(D[key], String(shown)), { raw }, key);
    assert.ok(confirms(D[key], raw, shown), key);
  }
});

test("out of range is refused, not clamped", () => {
  assert.ok("problem" in toRaw(D.max_soc, "101"));
  assert.ok("problem" in toRaw(D.max_soc, "10"));
  assert.ok("problem" in toRaw(D.battery_max_charge_power, "100000"));
  assert.ok("problem" in toRaw(D.min_soc, ""));
  assert.ok("problem" in toRaw(D.min_soc, "abc"));
  assert.deepStrictEqual(toRaw(D.min_soc, "7,5"), { raw: 75 });
});

test("choices are compared as they are", () => {
  assert.deepStrictEqual(toRaw(D.forced_cmd, "170"), { raw: 170 });
  assert.ok("problem" in toRaw(D.forced_cmd, "171"));
  assert.ok(confirms(D.ems_mode, 2, 2));
  assert.ok(!confirms(D.ems_mode, 2, 0));
  assert.ok(!confirms(D.max_soc, 1000, 10)); // the value the old page showed
  assert.ok(!confirms(D.max_soc, 1000, null));
});

test("the mode that activates a forced command is written last", () => {
  const c = (o: Record<string, number>) => Object.entries(o).map(([key, raw]) => ({ key, raw }));
  assert.deepStrictEqual(writeOrder(c({ ems_mode: 2, forced_cmd: 170, forced_power: 5000, max_soc: 900 })), [
    "max_soc", "forced_power", "forced_cmd", "ems_mode",
  ]);
  assert.deepStrictEqual(writeOrder(c({ forced_cmd: 204, ems_mode: 0 })), ["ems_mode", "forced_cmd"]);
});

test("minimum below maximum, and who controls", () => {
  assert.ok(combinationProblem((k) => (k === "min_soc" ? 50 : 50)));
  assert.strictEqual(combinationProblem((k) => (k === "min_soc" ? 5 : 100)), null);
  assert.strictEqual(combinationProblem(() => null), null);
  assert.strictEqual(whoControls(0, 204), "Inverter automatic mode");
  assert.strictEqual(whoControls(2, 204), "Forced: battery on hold");
  assert.strictEqual(whoControls(null, null), "Unknown mode");
});
