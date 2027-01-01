import { META } from "./meta.gen.js";
import { LAYOUT, placed } from "./reading_layout.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as { deepStrictEqual(a: unknown, b: unknown, m?: string): void };

test("every reading named in the layout exists in the catalogue", () => {
  const known = new Set(Object.entries(META).flatMap(([f, rows]) => Object.values(rows).map((m) => `${f}:${m[0]}`)));
  for (const topic of Object.keys(LAYOUT) as (keyof typeof LAYOUT)[])
    assert.deepStrictEqual([...placed(topic)].filter((s) => !known.has(s)), [], topic);
});
