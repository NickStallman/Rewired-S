import { INSTALLER_SETTINGS } from "./installer_settings.gen.js";
import { settingGroup } from "./setting_groups.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as { strictEqual(a: unknown, b: unknown, m?: string): void };

test("protection settings are grouped by subject", () => {
  const g = (l: string) => settingGroup(l, ["Settings", "Protection parameters"]);
  assert.strictEqual(g("Grid undervoltage level 1 protection threshold"), "Voltage limits");
  assert.strictEqual(g("Grid overfrequency level 2 protection delay"), "Frequency limits");
  assert.strictEqual(g("Grid overvoltage recovery threshold"), "Reconnecting");
  assert.strictEqual(g("QU_V1"), "Reactive power");
  assert.strictEqual(g("OPU_P1"), "Power and voltage");
  assert.strictEqual(g("F1"), "Power and frequency");
  assert.strictEqual(g("Something else"), "Protection parameters");
  for (const s of INSTALLER_SETTINGS) assert.strictEqual(settingGroup(s.label, s.category) !== "", true, s.label);
});
