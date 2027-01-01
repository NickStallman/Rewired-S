// German / English texts of the web UI. The sources use either language; every visible text passes
// through t(), which looks it up in the table (i18n_table.ts, "english|german", "{}" = any value) and
// returns the chosen language. An unknown text is shown unchanged.
import { TABLE } from "./i18n_table.js";

export type Lang = "de" | "en";
const KEY = "rewired-s-lang";

type Pattern = { re: RegExp; en: string; de: string; weight: number };
const exact = new Map<string, [string, string]>();
const patterns: Pattern[] = [];

function compile(side: string, en: string, de: string): Pattern {
  const re = side.split("{}").map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)");
  return { re: new RegExp("^" + re + "$"), en, de, weight: side.replace(/\{\}/g, "").length };
}

for (const line of TABLE.split("\n")) {
  const cut = line.indexOf("|");
  if (cut < 0) continue;
  const en = line.slice(0, cut).trim();
  const de = line.slice(cut + 1).trim();
  if (en.includes("{}")) {
    patterns.push(compile(en, en, de));
    if (de !== en) patterns.push(compile(de, en, de));
  } else {
    exact.set(en, [en, de]);
    if (!exact.has(de)) exact.set(de, [en, de]);
  }
}

// The most specific pattern wins ("{} of {} written" before "{} of {}").
patterns.sort((a, b) => b.weight - a.weight);

let current: Lang = "en";
try {
  if (localStorage.getItem(KEY) === "de") current = "de";
} catch {
  /* no storage: retain the default */
}

export function lang(): Lang {
  return current;
}

export function setLang(l: Lang): void {
  current = l;
  cache.clear();
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* kept for this visit only */
  }
}

const cache = new Map<string, string>();

function lookup(s: string, depth: number): string | null {
  const hit = exact.get(s);
  if (hit) return hit[current === "en" ? 0 : 1];
  for (const p of patterns) {
    const m = p.re.exec(s);
    if (!m) continue;
    // A pattern that is little more than a joining word must not translate half a sentence.
    if (p.weight < 9 && m.slice(1).some((x) => /[a-zäöü]{2,} \S/.test(x) && (depth > 2 || lookup(x.trim(), depth + 1) === null))) continue;
    let i = 1;
    return p[current].replace(/\{\}/g, () => {
      const part = m[i++] ?? "";
      const dec = /^(-?\d+\.\d+)( \S{1,5})?$/.exec(part);
      const grouped = current === "de" && /^-?\d{2,3}\.\d{3}( |$)/.test(part); // 15.000 is fifteen thousand here
      if (dec && !grouped) return num(dec[1]) + (dec[2] ?? "");
      return depth < 3 ? (lookup(part, depth + 1) ?? part) : part;
    });
  }
  return null;
}

/** The text in the chosen language. */
export function t(s: string): string {
  // Plain values ("12.3", "-5 W", "—") and single characters never have an entry.
  if (s.length < 2 || !/[A-Za-zÄÖÜäöü]{2}/.test(s) || /^[-+−]?[\d.,]+ ?\S{0,3}$/.test(s)) return s;
  const known = cache.get(s);
  if (known !== undefined) return known;
  const core = s.trim();
  const hit = lookup(core, 0);
  const out = hit === null ? s : s.replace(core, () => hit);
  if (cache.size > 1500) cache.clear();
  cache.set(s, out);
  return out;
}

/** True when the table knows the text (used by the coverage check). */
export function known(s: string): boolean {
  return lookup(s.trim(), 0) !== null;
}

/** A formatted number with the decimal mark (and from 10,000 on the grouping) of the chosen language. */
export function num(s: string): string {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return s;
  const de = current === "de";
  const whole = m[2].length > 4 ? m[2].replace(/\B(?=(\d{3})+$)/g, de ? "." : ",") : m[2];
  return m[1] + whole + (m[3] ? (de ? "," : ".") + m[3] : "");
}

/** Locale for dates and times. */
export function locale(): string {
  return current === "de" ? "de-DE" : "en-GB";
}
