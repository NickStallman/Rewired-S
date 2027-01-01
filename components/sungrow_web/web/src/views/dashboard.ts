import { api, isIdentified, type DeviceInfo, type SignalValue } from "../api.js";
import { whoControls } from "../control_logic.js";
import { el, setText, svg } from "../dom.js";
import { num, t } from "../i18n.js";
import { controlProfile, deviceFamily, formatSignal, lookupMetaStrict } from "../meta.js";
import { STATE_CLASS } from "../meta.gen.js";
import { Stick } from "../stick.js";
import { hasBattery } from "./control.js";
import { profileDashboard } from "./registers.js";
import type { View } from "./types.js";
import { card, dot, line, setDot } from "./ui.js";

const DEVICES_POLL_MS = 5000;
// The fast poll tier (power flow) every second, the whole set every 10 s; the two responses merge
// into one signal map so the page always renders from the latest value of each signal.
const FAST_POLL_MS = 1000;
const FULL_POLL_MS = 10000;
const STALE_MS = 30000;
const MODBUS_CLIENTS_MAX = 4;

// How a stat card renders its value. The dashboard targets the inverter family, so sigids and
// units below are the inverter-family meta; absent/invalid signals hide their card.
type Kind = "power" | "energy" | "percent" | "freq" | "temp" | "duration";

interface CardSpec {
  id: string;
  title: string;
  candidates: string[]; // sigid keys; first present+valid wins
  kind: Kind;
}

// Primary inverter headline signals. Candidate lists absorb the SG/SH/public map variants so one
// card works across proto1-5 string + hybrid inverters; whichever variant the device reports wins.
const CARDS: CardSpec[] = [
  { id: "ac", title: "AC power", candidates: ["0x2080"], kind: "power" },
  { id: "total", title: "Total yield", candidates: ["0x2021", "0x251A"], kind: "energy" },
  { id: "freq", title: "Grid frequency", candidates: ["0x208C", "0x2084", "0x2085"], kind: "freq" },
  { id: "temp", title: "Internal air temperature", candidates: ["0x2031"], kind: "temp" },
  { id: "runtime", title: "Running today", candidates: ["0x208A"], kind: "duration" },
];

// Bars of the day. Candidate lists as above.
const DAY: { title: string; candidates: string[]; cls: string }[] = [
  { title: "Solar yield", candidates: ["0x2519", "0x2020"], cls: "sun" },
  { title: "Battery charged", candidates: ["0x2521"], cls: "bat" },
  { title: "Battery discharged", candidates: ["0x251F"], cls: "bat" },
  { title: "Grid import", candidates: ["0x2505", "0x2548"], cls: "net" },
  { title: "Grid export", candidates: ["0x2503", "0x2545", "0x2546"], cls: "net" },
];

const PV = ["0x2032", "0xF010"];
const LOAD = ["0x2502", "0x2544"];
const SOC = ["0x2514"];
const BATTERY = ["0x252C", "0x252D"]; // W, + = discharging
const EMS_MODE = "0xF100";
const FORCED_CMD = "0xF101";
const FAULTS = "0xF060"; // number of active faults
const FAULT_TEXT = "0xF065";

const GRID_IMPORT = "0xF011"; // kW (derived)
const GRID_EXPORT = "0xF012"; // kW (derived)
const GRID_METER = ["0x2540", "0x2182"]; // W, signed meter active power (fallback)

// Power limit card: the setpoint register when the inverter serves it, else (string
// inverters) the read-backs of the power-limitation switch and percentage; caption from the
// limitation reason, or the dispatched-running state.
const LIMIT_SETPOINT = "0x217E"; // W
const LIMIT_SWITCH = "0xF140"; // 0xAA = limitation on
const LIMIT_PCT = "0xF141"; // 0.1 %
const LIMIT_REASON = "0x2090"; // enum
const DEVICE_STATE = "0x2086";
const STATE_DISPATCHED = 0x8200;
const SWITCH_ON = 0xaa;

function toWatts(v: number, unit: string): number {
  return unit === "kW" || unit === "kVA" || unit === "kvar" ? v * 1000 : v;
}

function fmtPower(watts: number): { value: string; unit: string } {
  const a = Math.abs(watts);
  if (a >= 1000) return { value: (watts / 1000).toFixed(a >= 100000 ? 0 : 2), unit: "kW" };
  return { value: String(Math.round(watts)), unit: "W" };
}

function fmtDuration(minutes: number): { value: string; unit: string } {
  const m = Math.max(0, Math.round(minutes));
  if (m >= 60) return { value: `${Math.floor(m / 60)} h ${m % 60} min`, unit: "" };
  return { value: String(m), unit: "min" };
}

// A single stat card: value + unit + title, shown/hidden as its signal appears/vanishes.
class Card {
  readonly root: HTMLElement;
  private valueEl: HTMLElement;
  private unitEl: HTMLElement;
  private subEl: HTMLElement;
  private shown = false;

  constructor(spec: CardSpec, extraClass = "") {
    this.valueEl = el("span", { class: "metric-value" }, ["—"]);
    this.unitEl = el("span", { class: "metric-unit" }, []);
    this.subEl = el("span", { class: "metric-sub" }, []);
    this.root = el("div", { class: `metric ${extraClass}`, hidden: true }, [
      el("span", { class: "metric-title" }, [spec.title]),
      el("span", { class: "metric-body" }, [this.valueEl, this.unitEl]),
      this.subEl,
    ]);
  }

  set(value: string, unit: string, sub: string, stale: boolean): void {
    setText(this.valueEl, num(value));
    setText(this.unitEl, unit);
    setText(this.subEl, sub);
    this.root.classList.toggle("stale", stale);
    if (!this.shown) {
      this.root.hidden = false;
      this.shown = true;
    }
  }

  hide(): void {
    if (this.shown) {
      this.root.hidden = true;
      this.shown = false;
    }
  }
}


// ---- energy flow picture -----------------------------------------------------------------------

type Part = "sun" | "bat" | "house" | "net";
const PARTS: Part[] = ["sun", "bat", "house", "net"];
const PART_NAME: Record<Part, string> = { sun: "Solar", bat: "Battery", house: "House", net: "Grid" };
const FLOW_MIN_W = 15; // below this the line rests

interface Reading {
  watts: number | null; // null: not available, the circle is hidden
  sub: string;
  flow: number; // > 0 towards the house, < 0 away from it, 0 = none
}

// Circles and lines are created once and only patched; the movement is plain CSS.
class Flow {
  readonly root = svg("svg", { class: "flow", role: "img" });
  private nodes = new Map<Part, { g: SVGGElement; value: SVGTextElement; sub: SVGTextElement }>();
  private lines = new Map<Part, SVGPathElement>();
  private narrow = window.matchMedia("(max-width: 620px)");

  constructor(signal: AbortSignal) {
    this.root.setAttribute("aria-label", t("Energy flow between solar, battery, house and grid"));
    this.narrow.addEventListener("change", () => this.place(), { signal });
    for (const p of PARTS) {
      if (p !== "house") {
        const path = svg("path", { class: "flow-line" });
        this.lines.set(p, path);
        this.root.append(path);
      }
    }
    for (const p of PARTS) {
      const g = svg("g", { class: `flow-node ${p}` });
      const title = svg("text", { class: "small", y: -24 });
      title.textContent = t(PART_NAME[p]);
      const value = svg("text", { class: "value", y: 8 });
      const sub = svg("text", { class: "small", y: 31 });
      g.append(svg("circle", { r: 62 }), title, value, sub);
      this.nodes.set(p, { g, value, sub });
      this.root.append(g);
    }
    this.place();
  }

  private place(): void {
    const n = this.narrow.matches;
    const [left, mid, right] = n ? [66, 200, 334] : [110, 360, 610];
    this.root.setAttribute("viewBox", `0 0 ${n ? 400 : 720} 302`);
    const at: Record<Part, [number, number]> = { sun: [mid, 66], bat: [left, 234], house: [mid, 234], net: [right, 234] };
    for (const p of PARTS) this.nodes.get(p)!.g.setAttribute("transform", `translate(${at[p][0]} ${at[p][1]})`);
    this.lines.get("sun")!.setAttribute("d", `M${mid} 130V170`);
    this.lines.get("bat")!.setAttribute("d", `M${left + 64} 234H${mid - 64}`);
    this.lines.get("net")!.setAttribute("d", `M${right - 64} 234H${mid + 64}`);
  }

  update(r: Record<Part, Reading>, stale: boolean): void {
    this.root.classList.toggle("stale", stale);
    for (const p of PARTS) {
      const node = this.nodes.get(p)!;
      const { watts, sub, flow } = r[p];
      node.g.classList.toggle("none", watts === null);
      if (watts !== null) {
        const f = fmtPower(watts);
        setText(node.value, `${num(f.value)} ${f.unit}`);
        setText(node.sub, sub);
      }
      const cls = `flow-line ${p} ${watts === null ? "none" : flow > 0 ? "run" : flow < 0 ? "run back" : ""}`;
      const path = this.lines.get(p);
      if (path && path.getAttribute("class") !== cls) path.setAttribute("class", cls);
    }
  }
}

export class DashboardView implements View {
  constructor(private readonly registerProfiles: boolean) {}

  readonly id = "dashboard";
  readonly label = "Overview";

  private abort = new AbortController();
  private timers: number[] = [];
  private signalTimers: number[] = [];
  private device: DeviceInfo | null = null;
  private sigMap = new Map<string, SignalValue>();
  private stick: Stick | null = null;

  private headline!: HTMLElement;
  private subline!: HTMLElement;
  private updatedEl!: HTMLElement;
  private flow!: Flow;
  private dayRows: { root: HTMLElement; bar: HTMLElement; value: HTMLElement; candidates: string[] }[] = [];
  private dayCard!: HTMLElement;
  private modeRow!: HTMLElement;
  private modeEl!: HTMLElement;
  private cards = new Map<string, Card>();
  private limitCard!: Card;

  render(root: HTMLElement): void {
    // Re-init per-mount state: the view is destroyed on leave and render() runs again on return.
    this.abort = new AbortController();
    this.device = null;
    this.sigMap = new Map();
    this.cards = new Map();
    this.timers = [];
    this.signalTimers = [];

    this.headline = el("h2", { class: "state warn", role: "status" }, ["Waiting for readings…"]);
    this.subline = el("p", { class: "muted" }, []);
    this.updatedEl = el("p", { class: "muted updated" }, []);
    this.flow = new Flow(this.abort.signal);
    root.append(el("section", { class: "panel" }, [this.headline, this.subline, this.flow.root as unknown as HTMLElement, this.updatedEl]));

    this.dayRows = DAY.map((d) => {
      const bar = el("i", { class: d.cls }, []);
      const value = el("b", {}, ["—"]);
      return { root: el("div", { class: "bar", hidden: true }, [el("span", {}, [d.title]), el("span", { class: "track" }, [bar]), value]), bar, value, candidates: d.candidates };
    });
    this.dayCard = card("Today", this.dayRows.map((r) => r.root), "", { hidden: true });
    root.append(el("div", { class: "two" }, [this.dayCard, this.connections()]));

    const grid = el("div", { class: "dash-grid" }, []);
    this.limitCard = new Card({ id: "limit", title: "Power limit", candidates: [], kind: "power" });
    grid.append(this.limitCard.root);
    for (const spec of CARDS) {
      const c = new Card(spec);
      this.cards.set(spec.id, c);
      grid.append(c.root);
    }
    root.append(grid);

    if (this.registerProfiles) profileDashboard(root, this.abort.signal);
    void this.loadDevices();
    this.timers.push(window.setInterval(() => void this.loadDevices(), DEVICES_POLL_MS));
  }

  destroy(): void {
    for (const id of [...this.timers, ...this.signalTimers]) window.clearInterval(id);
    this.stick?.close();
    this.stick = null;
    this.abort.abort();
  }

  // Who may control and who is connected, from the stick's own entities.
  private connections(): HTMLElement {
    const write = dot("…", "off");
    const clients = dot("…", "off");
    const cloud = dot("…", "off");
    const cloudNote = el("span", {}, []);
    let up: boolean | null = null;
    let may: boolean | null = null;
    // Connected alone does not tell whether Sungrow may only read or also change something.
    const paintCloud = () => {
      if (up === null) return;
      if (!up) setDot(cloud, "Not connected", "off");
      else if (may === null) setDot(cloud, "Connected", "ok");
      else setDot(cloud, may ? "Connected, may control" : "Connected, read only", may ? "warn" : "ok");
      setText(cloudNote, may === null ? "" : may ? "Sungrow can change inverter settings." : "Sungrow receives readings but cannot change the inverter.");
    };
    this.modeEl = el("strong", {}, ["—"]);
    this.modeRow = line("Who is in control?", "", [this.modeEl], { hidden: true });
    this.stick = new Stick((e) => {
      if (e.id === "switch/Inverter writes enabled" && e.on !== null) setDot(write, e.on ? "Allowed" : "Blocked", e.on ? "ok" : "off");
      else if (e.id === "sensor/Modbus-TCP clients") {
        const n = parseInt(e.state, 10);
        if (Number.isFinite(n)) setDot(clients, `${n} of ${MODBUS_CLIENTS_MAX} connections`, n > 0 ? "ok" : "off");
      } else if (e.id === "binary_sensor/Cloud connected" && e.on !== null) {
        up = e.on;
        paintCloud();
      } else if (e.id === "switch/Cloud writes" && e.on !== null) {
        may = e.on;
        paintCloud();
      }
    }, (link) => {
      if (!link) setText(cloudNote, "");
      if (!link) for (const d of [write, clients, cloud]) setDot(d, "No connection", "off");
    });
    this.stick.open();
    return card("Connections", [
      this.modeRow,
      line("Control by Home Assistant and EVCC", "", [write]),
      line("Programs reading via Modbus", "", [clients]),
      line("Sungrow iSolarCloud", cloudNote, [cloud]),
    ]);
  }

  private async loadDevices(): Promise<void> {
    try {
      const devices = await api.devices(this.abort.signal);
      const inverter =
        devices.find((d) => d.discovered && deviceFamily(d) === "inverter") ??
        devices.find((d) => d.discovered);
      this.others = devices.filter((d) => isIdentified(d) && d.index !== inverter?.index);
      this.setDevice(inverter ?? null, this.others.filter((d) => !d.online));
    } catch {
      if (this.abort.signal.aborted) return;
      this.state("The stick does not answer", "bad", "");
    }
  }

  private state(headline: string, tone: "ok" | "bad" | "warn", sub: string): void {
    setDot(this.headline, headline, tone);
    setText(this.subline, sub);
  }

  private missing: DeviceInfo[] = [];
  private others: DeviceInfo[] = []; // battery, meter: only their fault count is read here
  private otherFault: { name: string; count: number } | null = null;

  private async loadOtherFaults(): Promise<void> {
    let found: { name: string; count: number } | null = null;
    for (const d of this.others) {
      if (!d.online) continue;
      const res = await api.signals(d.index, { keys: [FAULTS] }, this.abort.signal);
      const f = res.signals.find((s) => s.key === FAULTS);
      if (f?.valid && Number(f.value) > 0) found = { name: d.model || "Device", count: Number(f.value) };
    }
    this.otherFault = found;
  }

  private setDevice(d: DeviceInfo | null, missing: DeviceInfo[]): void {
    this.missing = missing;
    if (!d) {
      this.device = null;
      this.state("No inverter found yet.", "warn", "");
      return;
    }
    const changed = this.device?.index !== d.index;
    this.device = d;
    if (!changed) return this.renderState();
    for (const id of this.signalTimers) window.clearInterval(id);
    this.sigMap = new Map();
    void this.loadSignals(true);
    this.signalTimers = [
      window.setInterval(() => void this.loadSignals(false), FAST_POLL_MS),
      window.setInterval(() => void this.loadSignals(true), FULL_POLL_MS),
    ];
  }

  private renderState(): void {
    const d = this.device;
    if (!d) return;
    if (!d.online) return this.state("The inverter does not answer", "bad", "");
    if (this.missing.length) return this.state(`${this.missing[0].model || "Device"} · offline`, "warn", "");
    const status = this.sigMap.get(DEVICE_STATE);
    if (!status?.valid) return; // still waiting
    const sub = `Inverter: ${t(formatSignal(deviceFamily(d), DEVICE_STATE, status.value))}`;
    const faults = this.sigMap.get(FAULTS);
    const n = faults?.valid ? Number(faults.value) : 0;
    if (n > 0) return this.state(`${n} active fault(s)`, "bad", String(this.sigMap.get(FAULT_TEXT)?.value ?? sub));
    if (this.otherFault) return this.state(`${this.otherFault.count} active fault(s)`, "bad", this.otherFault.name);
    const name = formatSignal(deviceFamily(d), DEVICE_STATE, status.value);
    if (STATE_CLASS[Number(status.value)] === "FAULT" || /fault|emergency stop|failed/i.test(name)) return this.state("The inverter reports a problem", "bad", sub);
    if (/stop|shutdown|safe mode/i.test(name)) return this.state("The inverter is stopped", "warn", sub);
    this.state("Everything is running normally", "ok", sub);
  }

  // full: the whole set replaces the map (signals that went invalid disappear); otherwise the fast
  // tier is merged over it. A reply for a device other than the selected one is dropped.
  private async loadSignals(full: boolean): Promise<void> {
    const dev = this.device;
    if (!dev) return;
    try {
      const res = await api.signals(dev.index, full ? {} : { cls: "fast" }, this.abort.signal);
      if (this.device?.index !== dev.index) return;
      if (full) {
        this.sigMap = new Map<string, SignalValue>();
        void this.loadOtherFaults().catch(() => {});
      }
      for (const s of res.signals) this.sigMap.set(s.key, s);
      this.renderSignals(dev, this.sigMap, res.now_ms);
    } catch {
      // keep the last values; the headline already reflects reachability from the devices poll
    }
  }

  private renderSignals(dev: DeviceInfo, map: Map<string, SignalValue>, nowMs: number): void {
    const fam = deviceFamily(dev);
    this.renderState();
    this.renderFlow(map, nowMs, fam);
    this.renderDay(map, fam);
    const n = (key: string) => (typeof map.get(key)?.value === "number" && map.get(key)!.valid ? (map.get(key)!.value as number) : null);
    this.modeRow.hidden = n(EMS_MODE) === null;
    setText(this.modeEl, whoControls(n(EMS_MODE), n(FORCED_CMD)));

    for (const spec of CARDS) {
      const c = this.cards.get(spec.id)!;
      // STRICT: only a valid, numeric signal that is a known member of THIS device's family.
      const sig = this.pick(map, spec.candidates, fam);
      if (!sig) {
        c.hide();
        continue;
      }
      const meta = lookupMetaStrict(fam, sig.key)!; // non-null: pick() guarantees it
      const r = this.format(spec.kind, (sig.value as number) * meta.mult, meta.unit, meta.precision);
      c.set(r.value, r.unit, r.sub, nowMs - sig.updated_ms > STALE_MS);
    }
    this.renderLimit(map, nowMs, dev);

    const freshest = this.freshestUpdate(map);
    const secs = Math.max(0, Math.round((nowMs - freshest) / 1000));
    setText(this.updatedEl, freshest <= 0 ? "" : secs <= 1 ? "Updated just now" : `Updated ${secs} s ago`);
  }

  private watts(map: Map<string, SignalValue>, keys: string[], fam: string | undefined): SignalValue & { w: number } | null {
    const s = this.pick(map, keys, fam);
    if (!s) return null;
    const m = lookupMetaStrict(fam, s.key)!;
    return { ...s, w: toWatts((s.value as number) * m.mult, m.unit) };
  }

  private renderFlow(map: Map<string, SignalValue>, nowMs: number, fam: string | undefined): void {
    const pv = this.watts(map, PV, fam);
    const load = this.watts(map, LOAD, fam);
    const bat = this.watts(map, BATTERY, fam);
    const soc = this.pick(map, SOC, fam);
    const imp = this.watts(map, [GRID_IMPORT], fam);
    const exp = this.watts(map, [GRID_EXPORT], fam);
    const meter = this.watts(map, GRID_METER, fam);
    const grid: Reading = { watts: null, sub: "", flow: 0 };
    if (imp || exp) {
      const net = (imp?.w ?? 0) - (exp?.w ?? 0); // + = import
      grid.watts = Math.abs(net);
      grid.sub = net > 1 ? "import" : net < -1 ? "export" : "balanced";
      grid.flow = Math.abs(net) < FLOW_MIN_W ? 0 : net;
    } else if (meter) {
      // The meter's sign is not certain here, so no direction is claimed.
      grid.watts = Math.abs(meter.w);
      grid.sub = "at the meter";
    }
    const charge = soc ? ` · ${Math.round(soc.value as number)} %` : "";
    const used = [pv, load, bat, imp, exp].filter((s): s is NonNullable<typeof s> => !!s);
    this.flow.update(
      {
        sun: { watts: pv ? pv.w : null, sub: pv && pv.w >= FLOW_MIN_W ? "producing" : "no sun", flow: pv && pv.w >= FLOW_MIN_W ? 1 : 0 },
        bat: {
          watts: bat && hasBattery(map) ? Math.abs(bat.w) : null,
          sub: bat ? t(Math.abs(bat.w) < FLOW_MIN_W ? "idle" : bat.w > 0 ? "discharging" : "charging") + charge : "",
          flow: !bat || Math.abs(bat.w) < FLOW_MIN_W ? 0 : bat.w,
        },
        house: { watts: load ? load.w : null, sub: "usage", flow: 0 },
        net: grid,
      },
      used.length > 0 && used.every((s) => nowMs - s.updated_ms > STALE_MS),
    );
  }

  private renderDay(map: Map<string, SignalValue>, fam: string | undefined): void {
    const values = this.dayRows.map((r) => {
      const s = this.pick(map, r.candidates, fam);
      return s ? (s.value as number) * lookupMetaStrict(fam, s.key)!.mult : null;
    });
    const top = Math.max(0.1, ...values.map((v) => v ?? 0));
    this.dayRows.forEach((r, i) => {
      const v = values[i];
      r.root.hidden = v === null;
      if (v === null) return;
      r.bar.style.width = `${Math.max(1, (v / top) * 100).toFixed(1)}%`;
      setText(r.value, `${num(v.toFixed(1))} kWh`);
    });
    this.dayCard.hidden = values.every((v) => v === null);
  }

  // Power limit: the setpoint (W) when the inverter serves it; else, on a string inverter,
  // the limitation switch / percentage read-backs as "Limit 50 %" or "Unlimited". The caption is
  // the limitation reason, or "Active power limitation active" while the state is
  // dispatched running (0x8200).
  private renderLimit(map: Map<string, SignalValue>, nowMs: number, dev: DeviceInfo): boolean {
    try {
      const fam = deviceFamily(dev);
      let caption = "";
      const state = map.get(DEVICE_STATE);
      const reason = map.get(LIMIT_REASON);
      if (state && state.valid && state.value === STATE_DISPATCHED) {
        caption = "Active power limitation active";
      } else if (reason && reason.valid && typeof reason.value === "number") {
        caption = formatSignal(fam, LIMIT_REASON, reason.value);
      }
      const sp = this.inFamily(map, LIMIT_SETPOINT, fam);
      if (sp) {
        const meta = lookupMetaStrict(fam, LIMIT_SETPOINT)!;
        const p = fmtPower(toWatts((sp.value as number) * meta.mult, meta.unit));
        this.limitCard.set(p.value, p.unit, caption, nowMs - sp.updated_ms > STALE_MS);
        return true;
      }
      if (controlProfile(dev) === "string") {
        const sw = map.get(LIMIT_SWITCH);
        const pct = map.get(LIMIT_PCT);
        if (sw && sw.valid && typeof sw.value === "number") {
          if (sw.value === SWITCH_ON && pct && pct.valid && typeof pct.value === "number") {
            const stale = nowMs - Math.max(sw.updated_ms, pct.updated_ms) > STALE_MS;
            this.limitCard.set(pct.value.toFixed(pct.value % 1 === 0 ? 0 : 1), "%", caption, stale);
          } else {
            this.limitCard.set("Unlimited", "", caption, nowMs - sw.updated_ms > STALE_MS);
          }
          return true;
        }
      }
      this.limitCard.hide();
      return false;
    } catch {
      this.limitCard.hide();
      return false;
    }
  }

  // First candidate that is present, valid, numeric AND a known signal of this device's family.
  private pick(map: Map<string, SignalValue>, candidates: string[], fam: string | undefined): SignalValue | null {
    for (const key of candidates) {
      const s = this.inFamily(map, key, fam);
      if (s) return s;
    }
    return null;
  }

  private inFamily(map: Map<string, SignalValue>, key: string, fam: string | undefined): SignalValue | null {
    const s = map.get(key);
    const m = lookupMetaStrict(fam, key);
    // Present, valid, numeric, a known signal of THIS family, and not marked hidden by the data
    // layer (e.g. total_yield_sg/fine 0x2022/0x2023 never back a dashboard card).
    if (s && s.valid && typeof s.value === "number" && m !== null && m.group !== "hidden") return s;
    return null;
  }

  private freshestUpdate(map: Map<string, SignalValue>): number {
    let max = 0;
    for (const s of map.values()) if (s.valid && s.updated_ms > max) max = s.updated_ms;
    return max;
  }

  private format(kind: Kind, raw: number, unit: string, precision: number): {
    value: string;
    unit: string;
    sub: string;
  } {
    switch (kind) {
      case "power": {
        const p = fmtPower(toWatts(raw, unit));
        return { value: p.value, unit: p.unit, sub: "" };
      }
      case "energy":
        return { value: raw.toFixed(precision >= 0 ? precision : 1), unit: unit || "kWh", sub: "" };
      case "percent":
        return { value: raw.toFixed(precision >= 0 ? precision : 0), unit: "%", sub: "" };
      case "freq":
        return { value: raw.toFixed(2), unit: "Hz", sub: "" };
      case "temp":
        return { value: raw.toFixed(1), unit: "°C", sub: "" };
      case "duration": {
        const d = fmtDuration(raw);
        return { value: d.value, unit: d.unit, sub: "" };
      }
    }
  }
}
