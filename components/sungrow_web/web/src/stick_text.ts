// Turns the stick's technical state texts into something readable. Pure, unit-tested.

/** "3725 s" -> "1 h 2 min". */
export function uptimeText(state: string): string {
  const s = parseFloat(state);
  if (!Number.isFinite(s) || !/^[\d.]+ ?s?$/.test(state)) return state;
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  return d > 0 ? `${d} d ${h % 24} h` : h > 0 ? `${h} h ${m % 60} min` : m > 0 ? `${m} min` : `${Math.round(s)} s`;
}

const TOPIC: Record<string, string> = { rundata: "readings", settime: "clock set", getparam: "settings read", setparam: "settings written", devlist: "device list" };

/** The state as shown to people; an unknown form stays as it is. */
export function plainState(name: string, state: string): string {
  const s = state.trim();
  if (name === "Uptime") return uptimeText(s);
  if (name === "Last reset" || name === "Reset reason") {
    const m = /^(.*?)( after )(\d+) s(.*)$/.exec(s.replace(/\s*\[build[^\]]*\]?/g, ""));
    return m ? `${m[1]}${m[2]}${uptimeText(`${m[3]} s`)}${m[4]}` : s.replace(/\s*\[build[^\]]*\]?/g, "");
  }
  // "20261231002229 rundata 2"
  const at = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d) (\w+)(?: \d+)?$/.exec(s);
  if (at) return `${at[3]}.${at[2]}.${at[1]}, ${at[4]}:${at[5]}:${at[6]} · ${TOPIC[at[7]] ?? at[7]}`;
  // "10307 settime"
  const cmd = /^(\d+) (\w+)$/.exec(s);
  if (name.startsWith("Cloud") && cmd && TOPIC[cmd[2]]) return `${TOPIC[cmd[2]]} (${cmd[1]})`;
  // "dev 0 13080=[0x14] (mbtcp 192.0.2.13 unit 1): ok"
  const w = /^dev \d+ (\d+)=\[([^\]]*)\] \((.*?)\): (.*)$/.exec(s);
  if (w) {
    const values = w[2].split(/[ ,]+/).filter(Boolean).map((x) => String(Number(x))).join(", ");
    const from = /^mbtcp (\S+)/.exec(w[3]);
    return `Register ${w[1]} = ${values} · ${from ? from[1] : w[3]} · ${w[4]}`;
  }
  return s;
}
