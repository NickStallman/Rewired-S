export type Row = { id: string; [key: string]: string | boolean | number | number[] | undefined };
export type Profile = { version: 1; registers: Row[] };
const defaults = {
  device: "Sungrow", enabled: true, mqtt: false, dashboard: true, symbol: "", class: "", state_class: "",
  unit: 1, fc: 4, address: 0, type: "u16", order: "abcd", interval: 10, precision: 1, alias: -1,
  scale: 1, offset: 0, min: -1e30, max: 1e30, mask: 65535, shift: 0, formula: "", invalid: [],
};

export function changes(base: Profile, next: Profile): string[] {
  const before = new Map(base.registers.map((r, i) => [r.id, { r, i }]));
  const lines: string[] = [];
  next.registers.forEach((row, i) => {
    const old = before.get(row.id);
    if (!old) {
      lines.push("+ " + row.id + " · " + JSON.stringify(row));
      return;
    }
    before.delete(row.id);
    const a: Row = { ...defaults, name: row.id, ...old.r };
    const b: Row = { ...defaults, name: row.id, ...row };
    const fields: string[] = [];
    if (i !== old.i) fields.push("Position " + (old.i + 1) + " → " + (i + 1));
    for (const k of Object.keys(b)) {
      const from = JSON.stringify(a[k]), to = JSON.stringify(b[k]);
      if (from !== to) fields.push(k + " " + from + " → " + to);
    }
    if (fields.length) lines.push("~ " + row.id + " · " + fields.join(", "));
  });
  for (const { r } of before.values()) lines.push("− " + r.id + " · " + JSON.stringify(r));
  return lines;
}

export function parseEditor(text: string): Profile {
  try {
    return JSON.parse(text);
  } catch (e) {
    const msg = String(e);
    const pos = /position (\d+)/i.exec(msg);
    const coordinates = /line (\d+) (?:at )?column (\d+)/i.exec(msg);
    const lines = text.slice(0, pos ? Number(pos[1]) : text.length).split("\n");
    const line = coordinates?.[1] ?? lines.length;
    const column = coordinates?.[2] ?? (lines[lines.length - 1].length + 1);
    throw new Error("JSON-Syntaxfehler · Zeile " + line + ", Spalte " + column + " · " + msg);
  }
}

const limits: Record<string, number> = { name: 72, device: 48, class: 40, state_class: 32, symbol: 24, formula: 128 };
export function validateFields(row: Row, prior: Set<string>, aliases: Set<string>) {
  const r = { ...defaults, ...row };
  function fail(key: string): never { throw new Error(row.id + " · Ungültiges Feld „" + key + "“"); }
  for (const key of Object.keys(row)) {
    if (!Object.prototype.hasOwnProperty.call(defaults, key) && key !== "id" && key !== "name") fail(key);
    if (typeof row[key] === "string" && (String(row[key]).includes("\0") ||
        new TextEncoder().encode(String(row[key])).length > limits[key])) fail(key);
  }
  if (r.class && !/^[a-z][a-z0-9_]*$/.test(r.class)) fail("class");
  if (r.state_class && !["measurement", "total", "total_increasing"].includes(r.state_class)) fail("state_class");
  const width = r.formula ? 0 : Number(r.type.slice(1)) / 16;
  const ranges = { address: [0, Math.min(65535, 65536 - width)], alias: [-1, 65534], mask: [0, 65535], shift: [0, 15] };
  for (const [k, [lo, hi]] of Object.entries(ranges)) {
    const v = Number((r as Row)[k]);
    if (!Number.isInteger(v) || v < lo || v > hi) fail(k);
  }
  if (r.min > r.max) fail("min / max");
  if ((r.mask !== 65535 || r.shift) && (r.formula || r.type !== "u16" || !(r.mask >> r.shift))) fail("mask / shift");
  if (r.invalid.some((n: number) => n >= 2 ** (width * 16) || r.formula)) fail("invalid");
  if (r.alias >= 0) for (const addr of [r.alias, r.alias + 1]) {
    const key = r.fc + "/" + addr;
    if (aliases.has(key)) fail("alias · Überschneidung");
    aliases.add(key);
  }
  if (r.formula) {
    const tokens = r.formula.match(/[a-z_][a-z0-9_]*|\d*\.\d+|\d+|\S/g) ?? [];
    let i = 0;
    const take = (t: string) => tokens[i] === t && !!++i;
    function expression(depth: number): void {
      if (depth > 10) fail("formula");
      do {
        if (!take("-")) take("+");
        if (take("(")) {
          expression(depth + 1);
          if (!take(")")) fail("formula");
        } else {
          const t = tokens[i++];
          if ((t === "min" || t === "max") && take("(")) {
            expression(depth + 1);
            if (!take(",")) fail("formula");
            expression(depth + 1);
            if (!take(")")) fail("formula");
          } else if (!prior.has(t) && !/^[.\d]/.test(t)) fail("formula · " + (t || "Operand fehlt"));
        }
      } while (take("+") || take("-") || take("*") || take("/"));
    }
    expression(0);
    if (i !== tokens.length) fail("formula");
  }
}
