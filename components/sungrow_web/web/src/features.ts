export interface FirmwareFeatures {
  busTrace: boolean;
  registerProfiles: boolean;
  tcpHistory: boolean;
}

async function supports(url: string, match: (value: Record<string, unknown>) => boolean, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(url, { signal, cache: "no-store", headers: { Accept: "application/json" } });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return false;
    const value: unknown = await response.json();
    return !!value && typeof value === "object" && match(value as Record<string, unknown>);
  } catch {
    return false;
  }
}

/** Detect optional companion firmware APIs with GET requests. None starts or changes a capture. */
export async function detectFirmwareFeatures(): Promise<FirmwareFeatures> {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 2000);
  try {
    const [busTrace, registerProfiles, tcpHistory] = await Promise.all([
      supports("/api/bus_trace", value => typeof value.on === "boolean" && Array.isArray(value.log), request.signal),
      supports("/api/profiles", value => typeof value.generation === "number" && Array.isArray(value.values), request.signal),
      supports("/api/tcp_history", value => typeof value.capacity === "number" && value.capacity > 0 && Array.isArray(value.events), request.signal),
    ]);
    return { busTrace, registerProfiles, tcpHistory };
  } finally {
    clearTimeout(timeout);
  }
}
