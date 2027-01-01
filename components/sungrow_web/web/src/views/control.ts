import { api, isIdentified, verdictText, type DeviceInfo, type ExpectInfo, type SignalValue } from "../api.js";
import { combinationProblem, confirms, readsBackAs, toRaw, whoControls, writeOrder } from "../control_logic.js";
import { el, setText } from "../dom.js";
import { num, t } from "../i18n.js";
import { controlProfile, deviceFamily, writeDefsForProfile, type WriteDef } from "../meta.js";
import type { View } from "./types.js";
import { Tabs } from "../tabs.js";
import { card, confirmDialog } from "./ui.js";

// Control page: every writable register of the inverter, grouped by topic. Fields are edited first;
// one dialog then shows old -> new, writes one value after the other and waits for the read-back.
// Web-page writes are authorised by the login (the write switch gates Modbus-TCP and Home Assistant).

const DEVICES_POLL_MS = 5000;
const SIGNALS_POLL_MS = 2000;
const READBACK_WAIT_MS = 45000;
// A decided start/stop outcome stays on its row this long.
const EXPECT_FINAL_SHOW_MS = 60000;

/** Battery-type signal (enum): 2 = "No battery". Battery controls are hidden while it reads so. */
const BATTERY_TYPE_SIGID = "0x2510";
const BATTERY_TYPE_NONE = 2;

export function hasBattery(map: Map<string, SignalValue>): boolean {
  const s = map.get(BATTERY_TYPE_SIGID);
  return !(s && s.valid && s.value === BATTERY_TYPE_NONE);
}

// Order and grouping of the page. A key missing here lands under "Rarely needed", so none gets lost.
const GROUPS: { tab: string; title: string; keys: string[] }[] = [
  { tab: "mode", title: "Operating mode", keys: ["ems_mode", "forced_cmd", "forced_power"] },
  {
    tab: "battery",
    title: "Battery limits",
    keys: ["min_soc", "max_soc", "battery_max_charge_power", "battery_max_discharge_power", "reserved_soc_backup"],
  },
  { tab: "inverter", title: "Power limit of the inverter", keys: ["power_limit_switch", "power_limit_pct", "power_limit_kw"] },
  { tab: "export", title: "Grid export and backup", keys: ["export_power_limit_mode", "export_power_limit", "backup_mode"] },
  { tab: "inverter", title: "Start and stop", keys: ["hybrid_start_stop", "start_stop"] },
];
const RARE = "Rarely needed";
const TABS = [
  { id: "mode", label: "Operating mode" },
  { id: "battery", label: "Battery" },
  { id: "export", label: "Grid export and backup" },
  { id: "inverter", label: "Inverter" },
  { id: "rare", label: RARE },
];
const START_STOP = new Set(["hybrid_start_stop", "start_stop"]);
const STOP = 206;

// Shortcuts that only fill in fields; writing always goes through the same dialog.
const PRESETS: { label: string; set: Record<string, number> }[] = [
  { label: "Automatic", set: { ems_mode: 0, forced_cmd: 0xcc } },
  { label: "Charge from grid", set: { ems_mode: 2, forced_cmd: 0xaa } },
  { label: "Hold battery", set: { ems_mode: 2, forced_cmd: 0xcc } },
];

/** Compact number for a field: trailing zeros trimmed, at most 2 decimals, always with a dot. */
function plain(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, "");
}

/** A display value with its unit or the text of the choice. */
function shown(def: WriteDef, v: number | null): string {
  if (v === null) return "—";
  if (def.options.length) return t(def.options.find(([raw]) => raw === v)?.[1] ?? String(v));
  return num(plain(v)) + (def.unit ? ` ${def.unit}` : "");
}

class Field {
  readonly root: HTMLElement;
  private input: HTMLSelectElement | HTMLInputElement;
  private currentEl = el("span", { class: "ctrl-current" }, ["—"]);
  private result = el("span", { class: "ctrl-result muted", role: "status" }, []);
  current: number | null = null; // display value read from the inverter
  private touched = false;

  constructor(
    readonly def: WriteDef,
    onEdit: () => void,
  ) {
    if (def.options.length) {
      this.input = el("select", { class: "ctrl-input", "aria-label": def.name }, [
        el("option", { value: "", disabled: true }, ["—"]),
        ...def.options.map(([raw, label]) => el("option", { value: String(raw) }, [label])),
      ]) as HTMLSelectElement;
      this.input.value = "";
    } else {
      this.input = el("input", {
        class: "ctrl-input",
        type: "number",
        inputmode: "decimal",
        min: def.numberMin,
        max: def.numberMax,
        step: def.step < 1 ? def.step : "any",
        "aria-label": def.name,
      }) as HTMLInputElement;
    }
    this.input.addEventListener("input", () => {
      this.touched = true;
      setText(this.result, "");
      onEdit();
    });
    const range = def.options.length ? "" : `Allowed: ${num(plain(def.numberMin))} to ${num(plain(def.numberMax))} ${def.unit}`;
    this.root = el("div", { class: "ctrl-row" }, [
      el("div", { class: "ctrl-label" }, [
        el("span", { class: "ctrl-name" }, [def.name]),
        this.currentEl,
        ...(range ? [el("span", { class: "ctrl-current" }, [range])] : []),
      ]),
      el("div", { class: "ctrl-input-wrap" }, [this.input, ...(def.unit && range ? [el("span", { class: "muted" }, [def.unit])] : [])]),
      this.result,
    ]);
  }

  /** New read-back; the field follows it until somebody edits it. */
  read(v: number | null): void {
    this.current = v;
    setText(this.currentEl, `Current value: ${shown(this.def, v)}`);
    // An edit the inverter meanwhile reports is no change any more, and must not come back later.
    if (this.touched && document.activeElement !== this.input && this.change() === null) this.touched = false;
    if (!this.touched && document.activeElement !== this.input) this.input.value = v === null ? "" : plain(v);
  }

  fill(raw: number): void {
    this.input.value = plain(readsBackAs(this.def, raw));
    this.touched = true;
    setText(this.result, "");
  }

  reset(): void {
    this.touched = false;
    this.input.value = this.current === null ? "" : plain(this.current);
    setText(this.result, "");
  }

  /** null: unchanged. */
  change(): { raw: number } | { problem: string } | null {
    if (!this.touched) return null;
    if (this.input.value === "" && this.input instanceof HTMLInputElement && !this.input.validity.badInput) {
      if (this.current === null) return null;
    }
    const r = toRaw(this.def, this.input.value);
    // A start or stop may be sent again although the inverter already reports it.
    if ("raw" in r && !START_STOP.has(this.def.key) && confirms(this.def, r.raw, this.current)) return null;
    return r;
  }

  /** The value this field would leave behind, for checks across fields. */
  planned(): number | null {
    const c = this.change();
    return c && "raw" in c ? readsBackAs(this.def, c.raw) : this.current;
  }

  say(text: string, ok: boolean | null): void {
    setText(this.result, text);
    this.result.className = `ctrl-result ${ok === null ? "muted" : ok ? "ok" : "err"}`;
  }
}

export class ControlView implements View {
  readonly id = "control";
  readonly label = "Control";

  private abort = new AbortController();
  private timers: number[] = [];
  private device: DeviceInfo | null = null;
  private profile: string | null = null;
  private fields = new Map<string, Field>();
  private slots = new Map<string, HTMLElement>(); // the cards of each tab
  private body!: HTMLElement;
  private bar!: HTMLElement;
  private barText!: HTMLElement;
  private saveBtn!: HTMLButtonElement;
  private discardBtn!: HTMLButtonElement;
  private socEl!: HTMLElement;
  private socBar!: HTMLElement;
  private socCard!: HTMLElement;
  private whoEl!: HTMLElement;
  private whoCard!: HTMLElement;
  private groups: { tab: string; root: HTMLElement; fields: Field[] }[] = [];
  private tabs!: Tabs;
  private want?: string;
  private busy = false; // a write sequence always runs to its end, also when the page is left
  private chosen: number | null = null; // device index picked by the user
  private pickRow!: HTMLElement;
  private pick!: HTMLSelectElement;
  private outcome = new Map<string, { device: number; text: string; ok: boolean | null }>();

  unsaved(): boolean {
    return !this.busy && this.changed().length > 0;
  }

  tab(param?: string): void {
    this.want = param;
    this.tabs.select(param);
  }

  render(root: HTMLElement, param?: string): void {
    this.want = param;
    this.tabs = new Tabs(this.id, TABS);
    this.tabs.strip.hidden = true;
    this.abort = new AbortController();
    this.device = null;
    this.profile = null;
    this.fields = new Map();
    this.groups = [];

    this.socEl = el("div", { class: "big" }, ["—"]);
    this.socBar = el("i", {}, []);
    this.socCard = card("State of charge", [this.socEl, el("div", { class: "soc" }, [this.socBar])], "", { hidden: true });
    this.whoEl = el("p", { class: "who" }, ["—"]);
    this.whoCard = card("Who is in control?", [
      this.whoEl,
      el("p", { class: "muted" }, ["EVCC and Home Assistant can take over at any time while control is allowed under Access."]),
    ], "", { hidden: true });
    this.body = el("div", {}, [el("p", { class: "muted" }, ["Looking for an inverter…"])]);
    this.pick = el("select", { class: "ctrl-input", "aria-label": "Inverter" }) as HTMLSelectElement;
    this.pick.addEventListener("change", async () => {
      const index = Number(this.pick.value);
      const back = this.device?.index;
      if (this.busy || (this.unsaved() && !(await confirmDialog("Change the inverter?", ["Changes on this page that are not saved yet are lost."], "Change inverter")))) {
        if (back !== undefined) this.pick.value = String(back);
        return;
      }
      this.chosen = index;
      // Nothing of the previous inverter may stay editable while the new one is loading.
      this.device = null;
      this.profile = null;
      this.fields = new Map();
      this.groups = [];
      this.outcome.clear();
      this.bar.hidden = this.socCard.hidden = this.whoCard.hidden = true;
      delete this.body.dataset.ready;
      this.clearSlots();
      this.body.replaceChildren(el("p", { class: "muted" }, ["Looking for an inverter…"]));
      void this.loadDevices();
    });
    this.pickRow = card("Inverter", [this.pick], "", { hidden: true });
    this.barText = el("span", { role: "status" }, []);
    this.saveBtn = el("button", { class: "btn primary", type: "button", onClick: () => void this.review() }, ["Review changes"]);
    this.discardBtn = el("button", { class: "btn", type: "button", onClick: () => this.discard() }, ["Discard"]);
    this.bar = el("div", { class: "savebar", hidden: true }, [
      this.barText,
      this.discardBtn,
      this.saveBtn,
    ]);
    this.tabs.panel("mode").append(el("div", { class: "two" }, [this.socCard, this.whoCard]));
    for (const d of TABS) {
      const slot = el("div", {}, []);
      this.slots.set(d.id, slot);
      this.tabs.panel(d.id).append(slot);
    }
    root.append(this.tabs.strip, this.pickRow, this.tabs.body, this.body, this.bar);
    this.tabs.select(param);

    void this.loadDevices();
    this.timers = [
      window.setInterval(() => void this.loadDevices(), DEVICES_POLL_MS),
      window.setInterval(() => void this.loadSignals(), SIGNALS_POLL_MS),
    ];
  }

  destroy(): void {
    for (const id of this.timers) window.clearInterval(id);
    this.abort.abort();
    this.fields = new Map();
    if (!this.busy) this.outcome.clear();
  }

  private async loadDevices(): Promise<void> {
    try {
      const inverters = (await api.devices(this.abort.signal)).filter((d) => isIdentified(d) && deviceFamily(d) === "inverter");
      this.showPick(inverters);
      const wanted = this.chosen ?? this.device?.index;
      const d = wanted === undefined ? inverters[0] : inverters.find((x) => x.index === wanted);
      if (!d) {
        if (!this.device) this.body.replaceChildren(el("p", { class: "muted" }, ["No inverter found yet."]));
        return;
      }
      this.device = d;
      const profile = controlProfile(d);
      if (profile !== this.profile || !this.body.dataset.ready) this.build(profile);
      this.showExpect(d.control?.expect);
      if (!d.online) this.barNote("The inverter does not answer");
    } catch (err) {
      if (!this.abort.signal.aborted && !this.device)
        this.body.replaceChildren(el("div", { class: "banner err" }, [`Could not load the devices · ${(err as Error).message}`]));
    }
  }

  private showPick(inverters: DeviceInfo[]): void {
    this.pickRow.hidden = inverters.length < 2 && (this.chosen === null || inverters.some((d) => d.index === this.chosen));
    if (this.pick.options.length !== inverters.length)
      this.pick.replaceChildren(...inverters.map((d) => el("option", { value: String(d.index) }, [`${d.model || "Inverter"} (${d.index + 1})`])));
    const now = this.chosen ?? this.device?.index ?? inverters[0]?.index;
    if (now !== undefined && document.activeElement !== this.pick) this.pick.value = String(now);
  }

  /** Result of a write on its row; kept so that it is still there after the page was left. */
  private report(device: number, key: string, text: string, ok: boolean | null): void {
    this.outcome.set(key, { device, text, ok });
    if (this.device?.index === device) this.fields.get(key)?.say(text, ok);
  }

  private build(profile: string | null): void {
    this.profile = profile;
    this.body.dataset.ready = "1";
    this.fields = new Map();
    this.groups = [];
    const defs = profile ? writeDefsForProfile(profile) : [];
    this.clearSlots();
    if (!defs.length) {
      this.body.replaceChildren(el("p", { class: "muted" }, ["This inverter offers no control."]));
      return;
    }
    for (const def of defs) this.fields.set(def.key, new Field(def, () => this.edited()));

    const placed = new Set<string>();
    for (const g of GROUPS) {
      const fields = g.keys.map((k) => this.fields.get(k)).filter((f): f is Field => !!f);
      if (!fields.length) continue;
      fields.forEach((f) => placed.add(f.def.key));
      const kids: Node[] = fields.map((f) => f.root);
      if (g.keys.includes("ems_mode")) kids.unshift(this.presets());
      const root = card(g.title, kids);
      this.slots.get(g.tab)!.append(root);
      this.groups.push({ tab: g.tab, root, fields });
    }
    const rest = [...this.fields.values()].filter((f) => !placed.has(f.def.key));
    if (rest.length) {
      const root = card(RARE, rest.map((f) => f.root), "Set once during installation. Normally there is nothing to do here.");
      this.slots.get("rare")!.append(root);
      this.groups.push({ tab: "rare", root, fields: rest });
    }
    this.body.replaceChildren(
      el("p", { class: "muted" }, [
        el("span", {}, ["Changes are written after you confirm and are then read back."]),
        " ",
        el("span", {}, ["Changes on this page also work when control by EVCC and Home Assistant is blocked. The web login is enough."]),
      ]),
    );
    for (const [key, o] of this.outcome) if (o.device === this.device?.index) this.fields.get(key)?.say(o.text, o.ok);
    if (this.busy) this.showBusy();
    this.tabs.strip.hidden = false;
    this.offerTabs();
    void this.loadSignals();
  }

  private clearSlots(): void {
    for (const s of this.slots.values()) s.replaceChildren();
    this.tabs.strip.hidden = true;
  }

  /** Tabs without a control on this inverter are not offered. */
  private offerTabs(): void {
    for (const d of TABS) this.tabs.offer(d.id, this.groups.some((g) => g.tab === d.id && !g.root.hidden));
    this.tabs.select(this.want);
  }

  /** Brings a field into view, also from another tab. */
  private jump(f: Field): void {
    const g = this.groups.find((x) => x.fields.includes(f));
    if (g) this.tabs.go(g.tab);
    window.setTimeout(() => f.root.scrollIntoView({ block: "center" }), 80);
  }

  private showBusy(): void {
    this.bar.hidden = false;
    this.saveBtn.disabled = this.discardBtn.disabled = true;
    setText(this.barText, "Applying…");
  }

  private presets(): HTMLElement {
    return el("div", { class: "presets" }, [
      el("div", { class: "btn-row" }, PRESETS.map((p) =>
        el("button", { class: "btn", type: "button", onClick: () => {
          for (const [key, raw] of Object.entries(p.set)) this.fields.get(key)?.fill(raw);
          this.edited();
        } }, [p.label]),
      )),
      el("p", { class: "muted" }, ["Hold battery: the battery neither charges nor discharges, not even from the sun."]),
      el("p", { class: "muted" }, ["The buttons only fill in the fields below. Nothing is written until you confirm in a second step."]),
    ]);
  }

  private async loadSignals(): Promise<void> {
    const dev = this.device;
    if (!dev || !this.fields.size) return;
    try {
      const res = await api.signals(dev.index, this.abort.signal);
      if (this.device?.index === dev.index) this.show(new Map(res.signals.map((s) => [s.key, s])));
    } catch {
      /* the next poll retries; values keep their last state */
    }
  }

  private show(map: Map<string, SignalValue>): void {
    const n = (key: string): number | null => {
      const s = map.get(key);
      return s && s.valid && typeof s.value === "number" ? s.value : null;
    };
    const battery = hasBattery(map);
    for (const f of this.fields.values()) {
      f.root.hidden = f.def.requiresBattery && !battery;
      f.read(n(f.def.sigid));
    }
    for (const g of this.groups) g.root.hidden = g.fields.every((f) => f.root.hidden);
    this.offerTabs();
    const soc = battery ? n("0x2514") : null;
    this.socCard.hidden = soc === null;
    if (soc !== null) {
      setText(this.socEl, `${num(soc.toFixed(1))} %`);
      this.socBar.style.width = `${Math.max(0, Math.min(100, soc))}%`;
    }
    const mode = n("0xF100");
    this.whoCard.hidden = mode === null;
    setText(this.whoEl, whoControls(mode, n("0xF101")));
    this.edited();
  }

  /** The start/stop follow-up stays on its row while it is pending or freshly decided. */
  private showExpect(expect: ExpectInfo | null | undefined): void {
    if (!expect || (expect.final && expect.age_ms >= EXPECT_FINAL_SHOW_MS)) return;
    this.fields.get(expect.key)?.say(expect.text, expect.final ? expect.ok : null);
  }

  private changed(): { field: Field; change: { raw: number } | { problem: string } }[] {
    return [...this.fields.values()].flatMap((field) => {
      const change = field.root.hidden ? null : field.change();
      return change ? [{ field, change }] : [];
    });
  }

  private edited(): void {
    if (this.busy) return;
    const n = this.changed().length;
    this.bar.hidden = n === 0;
    this.saveBtn.disabled = this.discardBtn.disabled = false;
    setText(this.barText, `${n} change(s) not written yet`);
  }

  private barNote(text: string): void {
    if (!this.bar.hidden) setText(this.barText, text);
  }

  private discard(): void {
    if (this.busy) return;
    for (const f of this.fields.values()) f.reset();
    this.edited();
  }

  private async review(): Promise<void> {
    const dev = this.device;
    if (!dev || this.busy) return;
    const list: { field: Field; raw: number }[] = [];
    for (const { field, change } of this.changed()) {
      if ("problem" in change) {
        field.say(change.problem, false);
        this.jump(field);
        return;
      }
      list.push({ field, raw: change.raw });
    }
    const clash = combinationProblem((k) => this.fields.get(k)?.planned() ?? null);
    if (clash) {
      const f = this.fields.get("min_soc")!;
      f.say(clash, false);
      this.jump(f);
      return;
    }
    if (!list.length) return;
    const stop = list.some(({ field, raw }) => START_STOP.has(field.def.key) && raw === STOP);
    const planned = (k: string) => this.fields.get(k)?.planned() ?? null;
    const idle = planned("ems_mode") === 2 && [0xaa, 0xbb].includes(planned("forced_cmd") ?? 0) && planned("forced_power") === 0;
    const ok = await confirmDialog(
      "Write these changes?",
      [
        ...(this.pickRow.hidden ? [] : [el("p", {}, [`Inverter: ${dev.model || "Inverter"} (${dev.index + 1})`])]),
        ...list.map(({ field, raw }) =>
          el("div", { class: "diff" }, [
            el("span", {}, [field.def.name]),
            el("span", {}, [`${shown(field.def, field.current)} → `, el("strong", {}, [shown(field.def, readsBackAs(field.def, raw))])]),
          ]),
        ),
        ...(idle ? [el("p", { class: "banner warn" }, ["The forced power is 0 W. The battery then neither charges nor discharges."])] : []),
        ...(stop ? [el("p", { class: "banner warn" }, ["The inverter will stop. Solar power and battery are then off."])] : []),
      ],
      "Write",
      stop,
    );
    if (ok && dev.index === this.device?.index) await this.write(dev, list);
  }

  private async write(dev: DeviceInfo, list: { field: Field; raw: number }[]): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.outcome.clear();
    this.showBusy();
    const say = (key: string, text: string, ok: boolean | null) => this.report(dev.index, key, text, ok);
    let failed = false;
    for (const key of writeOrder(list.map((x) => ({ key: x.field.def.key, raw: x.raw })))) {
      const { field, raw } = list.find((x) => x.field.def.key === key)!;
      if (failed) {
        say(key, "Not written, because an earlier value failed or was not confirmed.", false);
        continue;
      }
      say(key, "Queued, waiting for the inverter…", null);
      try {
        const r = await api.write(dev.index, key, raw);
        if (!r.ok) {
          say(key, `Not written: ${t(verdictText(r))}`, false);
          failed = true;
          continue;
        }
      } catch (err) {
        say(key, `Not written: ${t((err as Error).message)}`, false);
        failed = true;
        continue;
      }
      if (START_STOP.has(key)) {
        field.reset(); // the start/stop follow-up reports on this row
        say(key, "Queued, waiting for the inverter…", null);
      } else if (await this.confirmed(dev, field, raw)) {
        field.reset();
        say(key, "Confirmed by the inverter ✓", true);
      } else {
        say(key, "Not confirmed yet. Please check the current value.", false);
        failed = true;
      }
    }
    this.busy = false;
    this.edited();
  }

  /** Wait until the inverter reports the written value. */
  private async confirmed(dev: DeviceInfo, field: Field, raw: number): Promise<boolean> {
    const until = Date.now() + READBACK_WAIT_MS;
    while (Date.now() < until) {
      await new Promise((r) => window.setTimeout(r, 1000));
      const limit = new AbortController();
      const timer = window.setTimeout(() => limit.abort(), 5000);
      try {
        const res = await api.signals(dev.index, { keys: [field.def.sigid] }, limit.signal);
        const s = res.signals.find((x) => x.key === field.def.sigid);
        const v = s?.valid && typeof s.value === "number" ? s.value : null;
        if (confirms(field.def, raw, v)) {
          field.read(v);
          return true;
        }
      } catch {
        /* try again until the time is up */
      } finally {
        window.clearTimeout(timer);
      }
    }
    return false;
  }
}
