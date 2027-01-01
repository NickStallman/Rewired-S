// What the interface log shows: plain functions over the entries of GET /api/bus_trace.
// An entry is [number, ms, kind, hex]; kind 0 = sent by the stick, 1 = received while the stick
// waited for a reply, 2 = received although nobody had asked.
export type BusEntry = [number, number, number, string];
export interface BusTraceJson {
  on: boolean;
  run: number; // entry numbers begin anew with each run
  now: number;
  first: number;
  next: number;
  more: boolean;
  log: BusEntry[];
}

export type BusClass = "request" | "reply" | "error" | "foreign";
export interface BusLine {
  seq: number;
  ms: number;
  class: BusClass;
  unit: number | null;
  fc: number | null;
  start: number | null; // 1-based register, as in the Sungrow documents
  count: number | null;
  exception: number | null;
  hex: string;
}

const byte = (hex: string, i: number): number => parseInt(hex.slice(2 * i, 2 * i + 2), 16);
const word = (hex: string, i: number): number => byte(hex, i) * 256 + byte(hex, i + 1);

/** CRC of a Modbus RTU frame, low byte first at its end. */
export function crcOk(hex: string): boolean {
  const n = hex.length / 2;
  if (n < 4) return false;
  let crc = 0xffff;
  for (let i = 0; i < n - 2; i++) {
    crc ^= byte(hex, i);
    for (let b = 0; b < 8; b++) crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1;
  }
  return byte(hex, n - 2) === (crc & 255) && byte(hex, n - 1) === crc >> 8;
}

/** Reads the entries in order. A reply takes the registers of the request before it. */
export class BusReader {
  private asked: BusLine | null = null;

  read(e: BusEntry): BusLine {
    const [seq, ms, kind, hex] = e;
    const n = hex.length / 2;
    const line: BusLine = {
      seq, ms, class: "foreign", hex, start: null, count: null, exception: null,
      unit: n > 0 ? byte(hex, 0) : null, fc: n > 1 ? byte(hex, 1) & 0x7f : null,
    };
    if (kind === 0) {
      line.class = "request";
      if (n >= 8) {
        line.start = word(hex, 2) + 1;
        line.count = line.fc === 6 ? 1 : word(hex, 4);
      }
      this.asked = line;
      return line;
    }
    const q = this.asked;
    if (kind !== 1 || !q || n < 2 || line.unit !== q.unit && q.unit !== 0 || line.fc !== q.fc || !crcOk(hex)) return line;
    const failed = byte(hex, 1) > 127;
    const whole = failed ? n === 5 : line.fc === 3 || line.fc === 4 ? byte(hex, 2) === 2 * (q.count ?? 0) && n === byte(hex, 2) + 5 : n === 8;
    if (!whole) return line;
    line.class = failed ? "error" : "reply";
    line.start = q.start;
    line.count = q.count;
    if (failed) line.exception = byte(hex, 2);
    this.asked = null; // a second reply to the same request is foreign
    return line;
  }
}

/** One row per kind of traffic: how often, and what was in it last. */
export interface BusGroup {
  key: string;
  line: BusLine;
  times: number;
}
export function groupKey(l: BusLine): string {
  return l.class === "foreign" ? `foreign ${l.hex.slice(0, 4)} ${l.hex.length}` : `${l.class} ${l.unit} ${l.fc} ${l.start} ${l.count}`;
}

export const spaced = (hex: string): string => hex.replace(/(..)(?=.)/g, "$1 ");

/** Lines for copying and for the file. */
export function csv(lines: BusLine[]): string {
  const rows = lines.map((l) => [l.seq, (l.ms / 1000).toFixed(3), l.class, l.unit ?? "", l.fc ?? "", l.start ?? "", l.count ?? "", l.exception ?? "", spaced(l.hex)].join(";"));
  return ["number;seconds;kind;unit;function;register;count;exception;bytes", ...rows].join("\n");
}
