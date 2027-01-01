import { detectFirmwareFeatures } from "./features.js";

declare const process: { getBuiltinModule(id: string): unknown };
const { test } = process.getBuiltinModule("node:test") as { test(name: string, fn: () => Promise<void>): void };
const assert = process.getBuiltinModule("node:assert/strict") as { deepStrictEqual(a: unknown, b: unknown): void };

async function check(
  responses: Record<string, Response>,
  expected: Awaited<ReturnType<typeof detectFirmwareFeatures>>,
): Promise<void> {
  const original = globalThis.fetch;
  const methods: string[] = [];
  globalThis.fetch = async (input, init) => {
    methods.push(init?.method ?? "GET");
    return responses[String(input)] ?? new Response(null, { status: 404 });
  };
  try {
    assert.deepStrictEqual(await detectFirmwareFeatures(), expected);
    assert.deepStrictEqual(methods, ["GET", "GET", "GET"]);
  } finally {
    globalThis.fetch = original;
  }
}

test("unavailable optional APIs leave the upstream interface enabled", async () => {
  await check({
    "/api/bus_trace": new Response("<html></html>", { headers: { "content-type": "text/html" } }),
    "/api/tcp_history": Response.json({ capacity: 0, events: [] }),
  }, { busTrace: false, registerProfiles: false, tcpHistory: false });
});

test("compatible firmware exposes the optional views", async () => {
  await check({
    "/api/bus_trace": Response.json({ on: false, log: [] }),
    "/api/profiles": Response.json({ generation: 1, values: [] }),
    "/api/tcp_history": Response.json({ capacity: 64, events: [] }),
  }, { busTrace: true, registerProfiles: true, tcpHistory: true });
});

test("an ambiguous JSON response does not enable an optional view", async () => {
  await check({
    "/api/bus_trace": Response.json({ on: true }),
    "/api/profiles": Response.json({ ok: true }),
    "/api/tcp_history": Response.json({ capacity: 64, events: [] }, { status: 403 }),
  }, { busTrace: false, registerProfiles: false, tcpHistory: false });
});
