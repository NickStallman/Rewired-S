import { BusReader, crcOk, csv, groupKey } from "./bus_log.js";
declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => void): void };
interface Assert { ok(v: unknown): void; equal(a: unknown, b: unknown): void; deepEqual(a: unknown, b: unknown): void }
const assert: Assert = process.getBuiltinModule("node:assert/strict") as Assert;

const crc = (hex: string): string => {
  for (let v = 0; v < 65536; v++) {
    const c = (v & 255).toString(16).padStart(2, "0") + (v >> 8).toString(16).padStart(2, "0");
    if (crcOk(hex + c)) return (hex + c).toUpperCase();
  }
  throw Error("no crc");
};

test("the CRC matches a known frame", () => {
  assert.ok(crcOk("01030000000AC5CD"));
  assert.ok(!crcOk("01030000000AC5CE"));
  assert.ok(!crcOk("01"));
});

test("replies are matched to the request, the rest is foreign", () => {
  const r = new BusReader();
  const q = r.read([1, 100, 0, crc("010413870001")]);
  assert.deepEqual([q.class, q.unit, q.fc, q.start, q.count], ["request", 1, 4, 5000, 1]);
  const a = r.read([2, 120, 1, crc("0104020012")]);
  assert.deepEqual([a.class, a.start, a.count], ["reply", 5000, 1]);
  assert.equal(r.read([3, 130, 1, crc("0104020012")]).class, "foreign"); // second reply
  r.read([4, 200, 0, crc("010413870001")]);
  assert.equal(r.read([5, 210, 1, crc("C804020012")]).class, "foreign"); // another unit
  r.read([6, 300, 0, crc("010413870001")]);
  const e = r.read([7, 310, 1, crc("018402")]);
  assert.deepEqual([e.class, e.exception, e.start], ["error", 2, 5000]);
  r.read([8, 400, 0, crc("010413870001")]);
  assert.equal(r.read([9, 410, 1, crc("01040400120013")]).class, "foreign"); // wrong length
  assert.equal(r.read([10, 420, 2, crc("0104020012")]).class, "foreign"); // nobody asked
  const w = r.read([11, 500, 0, crc("0106331D0064")]);
  assert.deepEqual([w.start, w.count], [13086, 1]);
  assert.equal(r.read([12, 510, 1, crc("0106331D0064")]).class, "reply");
});

test("an unreadable piece does not break the list", () => {
  const l = new BusReader().read([1, 5, 2, "FF"]);
  assert.deepEqual([l.class, l.unit, l.fc], ["foreign", 255, null]);
  assert.equal(groupKey(l), "foreign FF 2");
  assert.ok(csv([l]).endsWith("1;0.005;foreign;255;;;;;FF"));
});
