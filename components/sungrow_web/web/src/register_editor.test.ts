import { changes, parseEditor, type Profile } from "./register_editor.js";
import { validate } from "./views/registers.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as {
  deepStrictEqual(a: unknown, b: unknown): void;
  throws(f: () => void, regex?: RegExp): void;
};
const base: Profile = { version: 1, registers: [{ id: "pv" }] };
test("semantic differences apply firmware defaults", () => {
  assert.deepStrictEqual(changes(base, {version:1, registers:[{id:"pv", fc:4, name:"pv"}]}), []);
  assert.deepStrictEqual(changes(base, {version:1, registers:[{id:"pv", mqtt:true}]}), ["~ pv · mqtt false → true"]);
});
test("editor indicates invalid positions, overlap and invalid dependencies", () => {
  assert.throws(() => parseEditor("{\n"), /Zeile 2, Spalte/);
  validate({version:1, registers:[{id:"pv"}, {id:"calc", formula:"max(pv, 3)"}]});
  for (const r of [{alias:4}, {formula:"calc"}, {formula:"pv +"}, {address:65535,type:"u32"}, {foo:3}])
    assert.throws(() => validate({version:1, registers:[{id:"pv", alias:3}, {id:"calc", ...r}]}));
});
