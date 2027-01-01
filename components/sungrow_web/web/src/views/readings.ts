import {
  api,
  descriptorRegs,
  isIdentified,
  isRealFamily,
  readRegisters,
  splitValues,
  type DeviceInfo,
  type SignalValue,
} from "../api.js";
import { el, setText } from "../dom.js";
import { num, t } from "../i18n.js";
import { catalogueRow, deviceFamily, formatNumber, formatSettingRaw, formatSignal, lookupMetaStrict } from "../meta.js";
import { PROTECTION_READS, type ProtectionRead } from "../meta.gen.js";
import { FAMILY_DESCRIPTORS } from "../setup_profiles.gen.js";
import { rankOf, TOPICS, topicOf, type Topic } from "../signal_groups.js";
import { LAYOUT, MODULE_ROWS, fullSource, placed, type Section, type Source } from "../reading_layout.js";
import { Tabs, type TabDef } from "../tabs.js";
import type { View } from "./types.js";
import { card } from "./ui.js";

// Readings page: every valid signal of all devices, sorted by topic and searchable. Below that the
// facts and link statistics of each device and the grid-protection limits.

const DEVICES_POLL_MS = 5000;
const SIGNALS_POLL_MS = 2000;
const STALE_MS = 30000;

const READING_TABS: TabDef[] = [
  { id: "battery", label: "Battery" },
  { id: "solar", label: "Solar" },
  { id: "house", label: "House" },
  { id: "grid", label: "Grid" },
  { id: "energy", label: "Energy" },
  { id: "inverter", label: "Inverter" },
  { id: "modules", label: "Cells" },
  { id: "charger", label: "Charger" },
  { id: "protection", label: "Grid protection" },
  { id: "devices", label: "Devices" },
];

// Stock device-type names; stock has none for 44 / 92 and shows the
// i18n "Battery" / "EnergyBridge" texts instead.
function devTypeName(t: number): string {
  switch (t) {
    case 1:
      return "String inverter";
    case 21:
      return "Residential PV inverter";
    case 35:
      return "Residential hybrid inverter";
    case 18:
      return "Meter";
    case 44:
      return "Battery";
    case 34:
      return "Sungrow logger";
    case 46:
      return "Charger";
    case 92:
      return "Energy Bridge";
    default:
      return `Type ${t}`;
  }
}

// Protocol type from the devinfo probe (stock names).
const PROTOCOL_NAMES: Record<number, string> = {
  0: "unknown",
  1: "residential/string",
  2: "AA10+",
  3: "ZS incremental",
  4: "LCD",
  5: "storage",
};

function protocolText(p: number): string {
  return `${p} (${t(PROTOCOL_NAMES[p] ?? "unknown")})`;
}

// Fallback names of the grid identity registers when the family catalogue has no row for them.
const GRID_REG_NAMES: Record<number, string> = { 30036: "Grid standard", 30037: "Grid type" };

/** Format a grid identity register: the family's catalogue row, else the unit catalogue / enum reads. */
function formatGridReg(xmlFamily: string, addr: number, raw: number): string {
  const s = catalogueRow(xmlFamily, addr) ?? catalogueRow("unit", addr);
  if (s) return formatSettingRaw(s, raw);
  const r = PROTECTION_READS.inverter?.find((x) => x.address === addr);
  return r?.enum?.find(([v]) => v === raw)?.[1] ?? String(raw);
}

function gridRegLabel(xmlFamily: string, addr: number, desc: { country: number | null; grid: number | null } | null): string {
  const row = catalogueRow(xmlFamily, addr) ?? catalogueRow("unit", addr);
  const name = desc?.country === addr ? "Country" : desc?.grid === addr ? "Grid code" : (GRID_REG_NAMES[addr] ?? row?.label ?? "Register");
  return `${name} (${addr})`;
}

// Protection / grid-code params: read on demand through the device's read cache (/api/grid_read),
// read-only here. Editing lives on the Installer page. Rows the inverter does not support (invalid,
// or the 0xFFFF / 0x7FFF "not supported" raw) are hidden.
class ProtectionPanel {
  readonly root: HTMLElement;
  private statusEl: HTMLElement;
  private list: HTMLElement;
  private facts = new Map<string, HTMLElement>();
  private rows = new Map<number, { root: HTMLElement; valueEl: HTMLElement }>();

  constructor(
    private reads: ProtectionRead[],
    onRefresh: () => void,
  ) {
    const list = (this.list = el("div", {}, []));
    for (const r of reads) {
      const valueEl = el("span", { class: "prot-value" }, ["—"]);
      const row = el("div", { class: "prot-row", hidden: true }, [
        el("span", { class: "prot-name", title: `@${r.address}` }, [r.label]),
        valueEl,
      ]);
      list.append(row);
      this.rows.set(r.address, { root: row, valueEl });
    }
    this.statusEl = el("span", { class: "muted" }, []);
    this.root = el("section", { class: "panel" }, [
      el("h2", {}, ["Protection and grid code"]),
      el("p", { class: "protection-note muted" }, [
        "Grid protection limits, read only here. To change them use ",
        el("a", { href: "#/installer" }, ["Protection settings"]),
        ". ",
        this.statusEl,
        " ",
        el("button", { class: "linkish", type: "button", onClick: onRefresh }, ["Refresh"]),
      ]),
      list,
    ]);
  }

  /** Country, grid code and standard, ahead of the limits. */
  fact(label: string, value: string): void {
    let v = this.facts.get(label);
    if (!v) {
      v = el("span", { class: "prot-value" }, []);
      this.facts.set(label, v);
      this.list.before(el("div", { class: "prot-row" }, [el("span", { class: "prot-name" }, [label]), v]));
    }
    setText(v, value);
  }

  setStatus(text: string): void {
    setText(this.statusEl, text);
  }

  update(values: Map<number, number>): void {
    for (const r of this.reads) {
      const row = this.rows.get(r.address)!;
      const v = values.get(r.address);
      const unsupported = v === undefined || (r.dtype === "s16" ? v === 0x7fff : v === 0xffff);
      row.root.hidden = unsupported;
      if (unsupported) continue;
      setText(row.valueEl, formatProtection(r, v));
    }
  }
}

function formatProtection(r: ProtectionRead, raw: number): string {
  const hit = r.enum?.find(([v]) => v === raw);
  if (hit) return hit[1];
  const n = (r.dtype === "s16" && raw >= 0x8000 ? raw - 0x10000 : raw) * r.scale * r.mult;
  const t = num(formatNumber(n, r.precision));
  return r.unit ? `${t} ${r.unit}` : t;
}

// The BCU package exposes one set of raw text sensors for slave 200. Only keep
// the ESPHome stream open while these diagnostics are actually being viewed.
function mountBcu(root: HTMLElement, signal: AbortSignal): void {
  const values = new Map<string, HTMLElement>();
  const grid = el("dl", { class: "bcu-grid" });
  for (const addr of [19804, 19806, 19808, 19810, 19812, 19820, 19822, 19824, 19826, 19828, 19938, 19940, 19942]) {
    const value = el("dd", {}, ["—"]);
    values.set(`text_sensor/BCU ${addr} Roh-U32`, value);
    grid.append(el("div", {}, [el("dt", {}, [String(addr)]), value]));
  }
  const card = el("details", { class: "panel" }, [
    el("summary", {}, ["Raw battery values"]),
    el("p", { class: "muted" }, ["Address 200, raw 32-bit registers, read every 60 s."]),
    grid,
  ]);
  let stream: EventSource | null = null;
  const reset = () => values.forEach((value) => setText(value, "—"));
  const close = () => {
    stream?.close();
    stream = null;
    reset();
  };
  card.addEventListener("toggle", () => {
    if (!card.open || signal.aborted) return close();
    if (stream) return;
    const source = new EventSource("/events");
    stream = source;
    source.addEventListener("error", reset);
    source.addEventListener("state", (event) => {
      if (source !== stream) return;
      try {
        const data = JSON.parse((event as MessageEvent).data);
        const value = values.get(data.id);
        const state = String(data.state ?? data.value ?? "");
        if (value) setText(value, /^\d+$/.test(state) ? state : "—");
      } catch {
        // Ignore malformed events without dropping the other registers.
      }
    });
  });
  signal.addEventListener("abort", close, { once: true });
  root.append(card);
}


// ---- readings of one topic ------------------------------------------------------------------------

interface Item {
  key: string; // "<device>:<sigid>"
  sigid: string;
  source: string; // "<family>:<label>", as named in reading_layout.ts
  raw: number | null; // displayed number, for calculated cells
  label: string; // in the chosen language
  value: string;
  stale: boolean;
  topic: Topic;
  priority: number;
  kind: string; // device kind, shown where two devices report a reading of the same name
}

/** Name/value rows. Keyed and only patched, so polling never flickers or scrolls. */
class ValueList {
  readonly root = el("dl", { class: "values" }, []);
  private rows = new Map<string, { root: HTMLElement; dt: HTMLElement; dd: HTMLElement }>();
  private order = "";

  update(items: Item[]): void {
    const seen = new Set<string>();
    for (const it of items) {
      seen.add(it.key);
      let r = this.rows.get(it.key);
      if (!r) {
        const dt = el("dt", { title: it.sigid }, []);
        const dd = el("dd", {}, []);
        r = { root: el("div", {}, [dt, dd]), dt, dd };
        this.rows.set(it.key, r);
      }
      if (r.dt.textContent !== it.label) r.dt.textContent = it.label;
      if (r.dd.textContent !== it.value) r.dd.textContent = it.value;
      r.root.classList.toggle("stale", it.stale);
    }
    for (const [k, r] of this.rows) {
      if (seen.has(k)) continue;
      r.root.remove();
      this.rows.delete(k);
    }
    const order = items.map((i) => i.key).join();
    if (order !== this.order) {
      for (const it of items) this.root.append(this.rows.get(it.key)!.root);
      this.order = order;
    }
  }
}

type Pick = (source: Source) => Item | undefined;

function put(cell: HTMLElement, it: Item | undefined, text = it?.value ?? "—"): void {
  if (cell.textContent !== text) cell.textContent = text;
  cell.classList.toggle("stale", !!it?.stale);
}

/** Tiles or a table from reading_layout.ts. Cells without a value are left out, empty rows as well. */
class SectionCard {
  readonly root: HTMLElement;
  private paint: (pick: Pick) => boolean;

  constructor(s: Section) {
    const kids: HTMLElement[] = [];
    if (s.kind === "tiles") {
      const tiles = s.cells.map(([name, source]) => {
        const value = el("div", { class: "tile-value" }, ["—"]);
        return { source, value, root: el("div", { class: "tile", hidden: true }, [el("div", { class: "tile-name" }, [name]), value]) };
      });
      kids.push(el("div", { class: "tiles" }, tiles.map((x) => x.root)));
      this.paint = (pick) => {
        let any = false;
        for (const x of tiles) {
          const it = pick(x.source);
          x.root.hidden = !it;
          if (it) {
            any = true;
            put(x.value, it);
            x.value.classList.toggle("words", !/^[-−]?\d/.test(it.value));
          }
        }
        return any;
      };
    } else {
      const rows = s.rows.map(([name, sources]) => {
        const cells = sources.map(() => el("td", {}, ["—"]));
        return { sources, cells, root: el("tr", { hidden: true }, [el("th", { scope: "row" }, [name]), ...cells]) };
      });
      const heads = s.cols.map((c) => el("th", { scope: "col" }, [c]));
      kids.push(el("table", { class: "matrix" }, [el("thead", {}, [el("tr", {}, [el("td", {}, []), ...heads])]), el("tbody", {}, rows.map((r) => r.root))]));
      this.paint = (pick) => {
        const used = s.cols.map(() => false);
        let any = false;
        for (const r of rows) {
          const items = r.sources.map(pick);
          r.root.hidden = !items.some(Boolean);
          any ||= !r.root.hidden;
          items.forEach((it, i) => {
            if (it) used[i] = true;
            put(r.cells[i], it, it?.value ?? (r.sources[i].length ? "—" : ""));
          });
        }
        used.forEach((on, i) => {
          heads[i].hidden = !on;
          for (const r of rows) r.cells[i].hidden = !on;
        });
        return any;
      };
    }
    this.root = el("section", { class: "panel", hidden: true }, [
      ...(s.title ? [el("h2", {}, [s.title])] : []),
      ...(s.note ? [el("p", { class: "muted" }, [s.note])] : []),
      ...kids,
    ]);
  }

  update(pick: Pick): boolean {
    this.root.hidden = !this.paint(pick);
    return !this.root.hidden;
  }
}

/** Cells by battery module, with the calculated difference and a bar for the state of charge. */
class ModuleTable {
  readonly root: HTMLElement;
  private rows = MODULE_ROWS.map((m) => {
    const cells = [0, 1, 2, 3].map(() => el("td", {}, ["—"]));
    return { m, cells, root: el("tr", { hidden: true }, [el("th", { scope: "row" }, [`Module ${m.n}`]), ...cells]) };
  });

  constructor() {
    this.root = el("section", { class: "panel", hidden: true }, [
      el("h2", {}, ["By module"]),
      el("p", { class: "muted" }, ["A small difference between the highest and lowest cell is good. It grows when the battery is almost full or empty."]),
      el("table", { class: "matrix" }, [
        el("thead", {}, [el("tr", {}, [el("td", {}, []), ...["State of charge", "Highest cell", "Lowest cell", "Difference"].map((c) => el("th", { scope: "col" }, [c]))])]),
        el("tbody", {}, this.rows.map((r) => r.root)),
      ]),
    ]);
  }

  update(pick: Pick): boolean {
    let any = false;
    for (const r of this.rows) {
      const [soc, max, min] = [r.m.soc, r.m.max, r.m.min].map((x) => pick([x]));
      r.root.hidden = !soc && !max && !min;
      any ||= !r.root.hidden;
      put(r.cells[0], soc);
      put(r.cells[1], max);
      put(r.cells[2], min);
      const diff = max?.raw != null && min?.raw != null ? `${num(((max.raw - min.raw) * 1000).toFixed(0))} mV` : "—";
      put(r.cells[3], max, diff);
    }
    this.root.hidden = !any;
    return any;
  }
}

/** One topic: its sections, then everything else that has no place of its own. */
class TopicPage {
  private sections: { update(pick: Pick): boolean; root: HTMLElement }[] = [];
  private list = new ValueList();
  private count = el("span", { class: "muted" }, []);
  private rest: HTMLElement;
  private used: Set<string>;

  constructor(panel: HTMLElement, id: Topic, extra: HTMLElement[] = []) {
    const known = id === "charger" ? null : id;
    this.sections = known ? LAYOUT[known].map((s) => new SectionCard(s)) : [];
    if (id === "modules") this.sections.splice(1, 0, new ModuleTable());
    this.used = known ? placed(known) : new Set();
    this.rest = el("details", { class: "panel", open: this.sections.length === 0, hidden: true }, [
      el("summary", {}, [el("span", {}, ["Further readings"]), this.count]),
      this.list.root,
    ]);
    panel.append(...this.sections.map((s) => s.root), ...extra, this.rest);
  }

  /** `items`: the readings of this topic; `pick` finds any reading of the system. */
  update(items: Item[], pick: Pick, shown: Set<string>): boolean {
    let any = false;
    for (const s of this.sections) any = s.update(pick) || any;
    const rest = items.filter((i) => !(this.used.has(i.source) && shown.has(i.key)));
    this.rest.hidden = rest.length === 0;
    setText(this.count, `${rest.length} ${t(rest.length === 1 ? "reading" : "readings")}`);
    this.list.update(rest);
    return any || rest.length > 0;
  }
}

// Settings without a cyclic reading, read once when the page opens and on request.
const SETTINGS_READ: { address: number; name: string; show: (raw: number) => string }[] = [
  { address: 32998, name: "Limit for grid import", show: (v) => `${num((v / 100).toFixed(2))} kW` },
  { address: 13080, name: "External control, time left", show: (v) => (v ? `${num(String(v))} s` : "Not active") },
  { address: 31211, name: "PV shutdown", show: (v) => (v === 0xaa ? "Switched off" : v === 0x55 ? "Normal operation" : String(v)) },
  { address: 31213, name: "Shutdown at a power limit of 0 %", show: (v) => (v === 0xaa ? "On" : v === 0x55 ? "Off" : String(v)) },
];

class SettingsRead {
  readonly root: HTMLElement;
  private cells = new Map<number, HTMLElement>();
  private status = el("span", { class: "muted", role: "status" }, []);
  private abort: AbortController | null = null;

  constructor(private device: () => DeviceInfo | undefined) {
    const rows = SETTINGS_READ.map((r) => {
      const dd = el("dd", {}, ["—"]);
      this.cells.set(r.address, dd);
      return el("div", {}, [el("dt", { title: `@${r.address}` }, [r.name]), dd]);
    });
    this.root = card("Limits and external control", [
      el("dl", { class: "values" }, rows),
      el("div", { class: "btn-row" }, [el("button", { class: "btn", type: "button", onClick: () => void this.read() }, ["Read again"]), this.status]),
    ], "Read only, not updated by itself.");
  }

  async read(): Promise<void> {
    const d = this.device();
    if (!d) return;
    this.stop();
    const ctrl = new AbortController();
    this.abort = ctrl;
    setText(this.status, "Reading…");
    try {
      const { values } = splitValues(await readRegisters(d.index, SETTINGS_READ.map((r) => r.address), ctrl.signal));
      for (const r of SETTINGS_READ) {
        const v = values.get(r.address);
        setText(this.cells.get(r.address)!, v === undefined ? "not read" : v === 0xffff ? "not supported" : r.show(v));
      }
      setText(this.status, "");
    } catch (err) {
      if (!ctrl.signal.aborted) setText(this.status, `Read error · ${(err as Error).message}`);
    }
  }

  stop(): void {
    this.abort?.abort();
    this.abort = null;
  }
}

/** Model, serial number, versions and ratings of the inverter, always open. */
class TechnicalData {
  private list = new ValueList();
  readonly root = card("Technical data", [this.list.root], "", { hidden: true });
  update(items: Item[]): void {
    this.root.hidden = items.length === 0;
    this.list.update(items);
  }
}

/** Translates a value; lists such as "Load consuming, Importing from grid" part by part. */
function words(value: string): string {
  const whole = t(value);
  return whole === value && /[a-z], [A-Z]/.test(value) ? value.split(", ").map(t).join(", ") : whole;
}

/** The fixed facts of a device (model, serial number, versions, ratings) as rows. */
function staticItems(d: DeviceInfo, signals: SignalValue[]): Item[] {
  const family = deviceFamily(d);
  return signals.flatMap((s) => {
    const m = lookupMetaStrict(family, s.key);
    if (m?.group !== "static" || !s.valid || s.value === null || s.value === "") return [];
    return [{ key: `${d.index}:${s.key}`, sigid: s.key, source: `${family}:${m.label}`, raw: null, label: t(m.label), value: words(formatSignal(family, s.key, s.value)), stale: false, topic: "inverter" as Topic, priority: m.priority, kind: "" }];
  }).sort((a, b) => a.priority - b.priority || a.label.localeCompare(b.label));
}

/** The readings of one device. Static facts and protection limits have their own places. */
function itemsOf(d: DeviceInfo, signals: SignalValue[], nowMs: number): Item[] {
  const family = deviceFamily(d);
  const items: Item[] = [];
  const meter = new Map<string, boolean>(); // meter readings that exist in the primary register map
  for (const s of signals) {
    const m = lookupMetaStrict(family, s.key);
    if (m?.label.startsWith("Meter ") && s.valid && s.value !== null) meter.set(m.label, true);
  }
  for (const s of signals) {
    if (!s.valid || s.value === null) continue;
    const m = lookupMetaStrict(family, s.key);
    if (!m || m.group === "static" || m.group === "protection" || m.group === "hidden") continue;
    // The same meter value from the alternate register map is only shown when the primary is missing.
    if (m.label.startsWith("Meter ") && m.label.endsWith(" (SG map)") && meter.has(m.label.replace(/ \(SG map\)$/, ""))) continue;
    const topic = topicOf(family, m.label, m.unit);
    items.push({
      key: `${d.index}:${s.key}`,
      sigid: s.key,
      source: `${family}:${m.label}`,
      raw: typeof s.value === "number" ? s.value * m.mult : null,
      label: s.profile_name ? `${s.profile_name} · ${t("Profile")}` : t(m.label),
      value: words(formatSignal(family, s.key, s.value)),
      stale: nowMs - s.updated_ms > STALE_MS,
      topic,
      priority: rankOf(topic, m.label, m.priority),
      kind: t(devTypeName(d.dev_type)),
    });
  }
  return items;
}

/** Readings of the same name in one topic get the device added, so they can be told apart. */
function tellApart(items: Item[]): void {
  const count = new Map<string, number>();
  const id = (i: Item) => `${i.topic}/${i.label}`;
  for (const i of items) count.set(id(i), (count.get(id(i)) ?? 0) + 1);
  for (const i of items) if (count.get(id(i))! > 1) i.label = `${i.label} · ${i.kind}`;
}

// ---- one device: facts, statistics ---------------------------------------------------------------

class DeviceFacts {
  readonly root: HTMLElement;
  private title = el("span", { raw: true }, []);
  private state = el("span", { class: "state off" }, ["…"]);
  private dl = el("dl", { class: "values" }, []);
  private rows = new Map<string, HTMLElement>();
  private links = el("div", { class: "btn-row", hidden: true }, []);

  constructor(d: DeviceInfo) {
    this.root = el("section", { class: "panel" }, [el("h2", { class: "device-title" }, [this.title, this.state]), this.dl, this.links]);
    this.links.append(
      el("a", { class: "btn", href: `#/setup/${d.index}` }, ["Grid code setup"]),
      el("a", { class: "btn", href: `#/installer/${d.index}` }, ["Protection settings"]),
    );
    this.sync(d);
  }

  set(label: string, value: string): void {
    let dd = this.rows.get(label);
    if (!dd) {
      dd = el("dd", {}, []);
      this.rows.set(label, dd);
      this.dl.append(el("div", {}, [el("dt", {}, [label]), dd]));
    }
    setText(dd, value);
  }

  sync(d: DeviceInfo): void {
    const family = deviceFamily(d);
    const fixedBatteryOnline =
      family === "battery" && d.state === "RUN" && d.online && (d.dev_type_source === "yaml" || d.dev_type_source === "table");
    const searching = !d.discovered && !fixedBatteryOnline;
    const model = d.model || t(devTypeName(d.dev_type));
    // The S/N is part of the title so identical models (e.g. two battery stacks) are told apart.
    const title = d.serial ? `${model} · ${d.serial}` : model;
    if (this.title.textContent !== title) this.title.textContent = title;
    setText(this.state, searching ? "searching" : d.online ? "online" : "offline");
    this.state.className = `state ${searching ? "warn" : d.online ? "ok" : "bad"}`;
    this.set("Device", `${t(devTypeName(d.dev_type))}`);
    this.set("RTU address", String(d.address));
    this.set("Index", String(d.index));
    this.set("Device code", `0x${d.dev_code.toString(16).padStart(4, "0")} (${d.dev_code})`);
    this.set("Protocol", protocolText(d.protocol));
    this.set("Protocol code", d.proto_code || "—");
    if (family === "inverter") {
      this.set("Inverter type", d.inv_type_known && d.inv_type !== undefined ? String(d.inv_type) : "unknown");
      this.set("XML family", d.xml_family ?? "—");
    }
    this.set("Status", d.state);
    this.set("sent", String(d.stats.sent));
    this.set("received", String(d.stats.received));
    this.set("timeouts", String(d.stats.timeouts));
    this.set("loss", d.stats.loss_pct < 0 ? "—" : `${num(d.stats.loss_pct.toFixed(1))} %`);
    const age = d.poll?.fresh_age_ms ?? -1;
    this.set("data age", age < 0 ? "—" : age < 10000 ? `${num((age / 1000).toFixed(1))} s` : `${Math.round(age / 1000)} s`);
    // Setup / Installer exist only for an inverter with a grid-code XML family.
    this.links.hidden = !(family === "inverter" && isRealFamily(d.xml_family));
  }

  /** Static facts (model, serial, firmware, rated power) from the signals. */
  facts(d: DeviceInfo, signals: SignalValue[]): void {
    const family = deviceFamily(d);
    signals
      .flatMap((s) => {
        const m = lookupMetaStrict(family, s.key);
        return m?.group === "static" && s.valid && s.value !== null ? [{ s, m }] : [];
      })
      .sort((a, b) => a.m.priority - b.m.priority || a.m.label.localeCompare(b.m.label))
      .forEach(({ s, m }) => this.set(m.label, words(formatSignal(family, s.key, s.value))));
  }
}

export class ReadingsView implements View {
  readonly id = "readings";
  readonly label = "Readings";

  private abort = new AbortController();
  private timers: number[] = [];
  private devices: DeviceInfo[] = [];
  private items = new Map<number, Item[]>();
  private statics = new Map<number, Item[]>();
  private topics = new Map<Topic, TopicPage>();
  private facts = new Map<number, DeviceFacts>();
  private protection: ProtectionPanel | null = null;
  private gridAbort: AbortController | null = null;
  private statusEl!: HTMLElement;
  private tabs!: Tabs;
  private hits = new ValueList();
  private hitCard!: HTMLElement;
  private settings!: SettingsRead;
  private tech!: TechnicalData;
  private search!: HTMLInputElement;
  private polling = false;

  tab(param?: string): void {
    this.search.value = "";
    this.tabs.select(param);
    this.paint();
  }

  render(root: HTMLElement, param?: string): void {
    this.abort = new AbortController();
    this.devices = [];
    this.items = new Map();
    this.statics = new Map();
    this.topics = new Map();
    this.facts = new Map();
    this.protection = null;
    this.polling = false;
    this.hits = new ValueList();

    this.search = el("input", {
      type: "search",
      class: "search",
      "aria-label": "Find a reading",
      placeholder: "Search all readings, for example cell or temperature",
      onInput: () => this.paint(),
    });
    this.statusEl = el("p", { class: "muted", role: "status" }, ["Loading devices…"]);
    this.tabs = new Tabs(this.id, READING_TABS, (id) => this.opened(id));
    this.hitCard = card("Search results", [this.hits.root], "", { hidden: true });
    root.append(this.search, this.tabs.strip, this.statusEl, this.hitCard, this.tabs.body);

    this.settings = new SettingsRead(() => this.inverter());
    this.tech = new TechnicalData();
    const raw = el("div", {}, []);
    mountBcu(raw, this.abort.signal);
    const extra: Partial<Record<Topic, HTMLElement[]>> = { inverter: [this.settings.root, this.tech.root], modules: [raw] };
    for (const x of TOPICS) this.topics.set(x.id, new TopicPage(this.tabs.panel(x.id), x.id, extra[x.id]));
    this.tabs.offer("charger", false);
    this.tabs.select(param);

    void this.loadDevices().then(() => {
      this.opened(this.tabs.active);
      return this.loadSignals();
    });
    this.timers = [
      window.setInterval(() => void this.loadDevices(), DEVICES_POLL_MS),
      window.setInterval(() => void this.loadSignals(), SIGNALS_POLL_MS),
    ];
  }

  private inverter(): DeviceInfo | undefined {
    return this.devices.find((x) => deviceFamily(x) === "inverter");
  }

  /** Registers without a cyclic reading are only read while their tab is open. */
  private opened(id: string): void {
    this.gridAbort?.abort();
    this.settings?.stop();
    if (!this.devices.length) return;
    if (id === "protection") this.readGrid();
    else if (id === "inverter") void this.settings.read();
  }

  destroy(): void {
    for (const id of this.timers) window.clearInterval(id);
    this.gridAbort?.abort();
    this.gridAbort = null;
    this.settings.stop();
    this.abort.abort();
  }

  private async loadDevices(): Promise<void> {
    try {
      this.devices = (await api.devices(this.abort.signal)).filter(isIdentified);
    } catch (err) {
      if (!this.abort.signal.aborted && !this.devices.length)
        setText(this.statusEl, `Could not load the devices · ${(err as Error).message}`);
      return; // keep the last good state on a transient error
    }
    if (!this.devices.length) {
      setText(this.statusEl, "No devices found on the bus.");
      return;
    }
    const present = new Set(this.devices.map((d) => d.index));
    for (const [i, f] of this.facts) {
      if (present.has(i)) continue;
      f.root.remove();
      this.facts.delete(i);
      this.items.delete(i);
      this.statics.delete(i);
    }
    for (const d of this.devices) {
      const f = this.facts.get(d.index);
      if (f) f.sync(d);
      else {
        const n = new DeviceFacts(d);
        this.facts.set(d.index, n);
        this.tabs.panel("devices").append(n.root);
      }
    }
    this.mountProtection();
  }

  // One request at a time, so a slow stick is never asked faster than it answers.
  private async loadSignals(): Promise<void> {
    if (this.polling) return;
    this.polling = true;
    let error = "";
    for (const d of this.devices) {
      try {
        const res = await api.signals(d.index, this.abort.signal);
        this.items.set(d.index, itemsOf(d, res.signals, res.now_ms));
        this.statics.set(d.index, staticItems(d, res.signals));
        this.facts.get(d.index)?.facts(d, res.signals);
      } catch (err) {
        if (this.abort.signal.aborted) return;
        error = `Readings not available · ${(err as Error).message}`;
      }
    }
    this.polling = false;
    if (this.devices.length) this.paint(error);
  }

  private paint(error = ""): void {
    const q = this.search.value.trim().toLowerCase();
    const all = [...this.items.values()].flat().map((i) => ({ ...i }));
    // Of several devices of a family the first one fills the tiles; the others stay in the lists.
    const bySource = new Map<string, Item>();
    for (const i of all) if (!bySource.has(i.source)) bySource.set(i.source, i);
    const shown = new Set<string>();
    const pick: Pick = (source) => {
      for (const s of source) {
        const it = bySource.get(fullSource(s));
        if (it) {
          shown.add(it.key);
          return it;
        }
      }
      return undefined;
    };
    tellApart(all);
    const sort = (list: Item[]) =>
      list.sort((a, b) => a.priority - b.priority || a.label.localeCompare(b.label, undefined, { numeric: true }) || a.key.localeCompare(b.key));
    for (const x of TOPICS) {
      const any = this.topics.get(x.id)!.update(sort(all.filter((i) => i.topic === x.id)), pick, shown);
      this.tabs.offer(x.id, any || x.id === "battery");
    }
    const inv = this.inverter();
    this.tech.update(inv ? (this.statics.get(inv.index) ?? []) : []);
    this.tabs.body.hidden = q !== "";
    this.hitCard.hidden = true;
    let hits = all.length;
    if (q) {
      const title = new Map(TOPICS.map((x) => [x.id, t(x.title).toLowerCase()]));
      const found = sort([...all, ...[...this.statics.values()].flat()].filter((i) => `${title.get(i.topic)} ${i.label} ${i.sigid}`.toLowerCase().includes(q)));
      hits = found.length;
      this.hitCard.hidden = hits === 0;
      this.hits.update(found);
    }
    const text = error || (hits ? "" : q ? "Nothing found. Try a shorter word." : "No live readings yet.");
    setText(this.statusEl, text);
    this.statusEl.hidden = text === "";
  }

  // ---- grid identity and protection limits, read once when the section is opened -------------------

  private mountProtection(): void {
    const d = this.devices.find((x) => deviceFamily(x) === "inverter");
    const reads = PROTECTION_READS.inverter;
    if (!d || !reads?.length || this.protection) return;
    const panel = new ProtectionPanel(reads, () => this.readGrid());
    this.protection = panel;
    this.tabs.panel("protection").append(panel.root);
  }

  private readGrid(): void {
    const d = this.devices.find((x) => deviceFamily(x) === "inverter");
    const panel = this.protection;
    if (!d || !panel) return;
    this.gridAbort?.abort();
    const ctrl = new AbortController();
    this.gridAbort = ctrl;
    // The device's descriptor (from /api/devices, else the family's first stock descriptor).
    const desc = descriptorRegs(d.descriptor) ?? (d.xml_family ? (FAMILY_DESCRIPTORS[d.xml_family] ?? null) : null);
    const ident = desc ? [...new Set([desc.country, desc.grid, 30036, 30037].filter((a): a is number => !!a))] : [];
    const addrs = [...new Set([...ident, ...(PROTECTION_READS.inverter ?? []).map((r) => r.address)])].sort((a, b) => a - b);
    const facts = this.facts.get(d.index);
    panel.setStatus("Reading…");
    readRegisters(d.index, addrs, ctrl.signal, (r) => {
      const { values, reasons } = splitValues(r);
      for (const a of ident) {
        const v = values.get(a);
        const isDesc = a === desc?.country || a === desc?.grid;
        if ((v === undefined || v === 0xffff) && !isDesc) continue; // 30036/30037 only when this inverter has them
        const text = v !== undefined ? t(formatGridReg(d.xml_family ?? "", a, v)) : reasons.has(a) ? `— (${reasons.get(a)})` : "…";
        facts?.set(gridRegLabel(d.xml_family ?? "", a, desc), text);
        panel.fact(gridRegLabel(d.xml_family ?? "", a, desc), text);
      }
      panel.update(values);
    })
      .then((r) => panel.setStatus(r?.complete ? "" : "Read incomplete."))
      .catch((err: Error) => {
        if (!ctrl.signal.aborted) panel.setStatus(`Read error · ${err.message}`);
      });
  }
}
