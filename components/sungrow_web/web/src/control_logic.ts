// Pure logic of the control page: units, limits, order of writes. No DOM, unit-tested.
//
// /api/signals already returns the DISPLAY value (the firmware multiplies by the row's scale), while
// /api/write takes the RAW register value. So a value read is shown as it is, and only a value that is
// written gets converted.
import type { WriteDef } from "./meta.gen.js";

/** What a written value must look like when it is read back. */
export function readsBackAs(def: WriteDef, raw: number): number {
  return def.options.length ? raw : raw * (def.scale || 1);
}

/** True when the value read from the inverter is the one that was written. */
export function confirms(def: WriteDef, raw: number, read: number | null): boolean {
  if (read === null) return false;
  return Math.abs(read - readsBackAs(def, raw)) < (def.options.length ? 0.5 : (def.scale || 1) / 2);
}

export type Entry = { raw: number } | { problem: string };

/** The raw value for what was entered. Out of range is refused, never silently cut to the limit. */
export function toRaw(def: WriteDef, entered: string): Entry {
  const text = entered.trim().replace(",", ".");
  if (text === "" || !Number.isFinite(Number(text))) return { problem: "Please enter a value." };
  const display = Number(text);
  const raw = def.options.length ? display : Math.round(display / (def.scale || 1));
  const allowed = def.options.length
    ? def.options.some(([v]) => v === raw)
    : display >= def.numberMin && display <= def.numberMax && raw >= def.rawMin && raw <= def.rawMax;
  if (!allowed)
    return { problem: `Please enter a value from ${def.numberMin} to ${def.numberMax}.` };
  return { raw };
}

/** Limits first; the power of a forced command before the command, the mode that activates it last. */
const LAST = ["forced_power", "forced_cmd", "ems_mode"];
const FIRST_WHEN_AUTOMATIC = ["ems_mode", "forced_cmd"];

export function writeOrder(changes: { key: string; raw: number }[]): string[] {
  const keys = changes.map((c) => c.key);
  // Back to self-consumption: leave the forced mode first, then reset the command.
  const automatic = changes.some((c) => c.key === "ems_mode" && c.raw === 0);
  const tail = automatic ? ["forced_power", ...FIRST_WHEN_AUTOMATIC] : LAST;
  return [...keys.filter((k) => !tail.includes(k)), ...tail.filter((k) => keys.includes(k))];
}

/** A combination the inverter would accept register by register but that makes no sense. */
export function combinationProblem(value: (key: string) => number | null): string | null {
  const min = value("min_soc");
  const max = value("max_soc");
  if (min !== null && max !== null && min >= max) return "The minimum must be below the maximum.";
  return null;
}

/** Who sets the battery right now, from operating mode and forced command. */
export function whoControls(mode: number | null, cmd: number | null): string {
  if (mode === 0) return "Inverter automatic mode";
  if (mode === 3 || mode === 4) return "External EMS or VPP";
  if (mode === 2) {
    if (cmd === 0xaa) return "Forced: charging";
    if (cmd === 0xbb) return "Forced: discharging";
    if (cmd === 0xcc) return "Forced: battery on hold";
  }
  return "Unknown mode";
}
