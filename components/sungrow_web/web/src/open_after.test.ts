import { OPEN_AFTER_S, originalUrl, secondsLeft } from "./open_after.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
const assert = process.getBuiltinModule("node:assert/strict") as { strictEqual(a: unknown, b: unknown): void };

test("the original opens after the wait, or earlier once it answers", () => {
  assert.strictEqual(secondsLeft(0, 0), OPEN_AFTER_S);
  assert.strictEqual(secondsLeft(OPEN_AFTER_S - 1, 0), 1);
  assert.strictEqual(secondsLeft(OPEN_AFTER_S + 5, 0), 0);
  assert.strictEqual(secondsLeft(30, 1), OPEN_AFTER_S - 30);
  assert.strictEqual(secondsLeft(30, 2), 0);
});

test("the address keeps the host and drops the port", () => {
  assert.strictEqual(originalUrl("192.0.2.10"), "https://192.0.2.10/");
  assert.strictEqual(originalUrl("[2001:db8::1]"), "https://[2001:db8::1]/");
});
