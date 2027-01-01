import { api } from "../api.js";
import { BusReader, csv, groupKey, spaced, type BusGroup, type BusLine } from "../bus_log.js";
import { el, setText } from "../dom.js";
import { t } from "../i18n.js";
import type { View } from "./types.js";
import { copyButton } from "./ui.js";

// Interface log: what passes on the serial line between stick and inverter. Only listens; it runs
// while this page is open and is kept in the browser, not on the stick. The stick itself stops
// listening 30 s after the last fetch, so another reader is not cut off by this page.
const KEEP = 20000;
const SHOW = 200;
const POLL_MS = 1000;
const CLASS_TEXT = { request: "Request", reply: "Reply", error: "Refused", foreign: "Not requested" } as const;

export class BusView implements View {
  readonly id = "bus";
  readonly label = "Interface";
  readonly navHidden = true;
  readonly navParent = "experts";
  readonly harmless = true;

  private abort = new AbortController();
  private timer = 0;
  private running = false;
  private from = 0;
  private round = 0; // a poll of an earlier start must not go on
  private run = 0;
  private missed = 0;
  private t0 = 0;
  private lines: BusLine[] = [];
  private groups = new Map<string, BusGroup>();
  private counts = { request: 0, reply: 0, error: 0, foreign: 0 };
  private reader = new BusReader();
  private startBtn!: HTMLButtonElement;
  private status!: HTMLElement;
  private tiles!: Record<keyof typeof CLASS_TEXT, HTMLElement>;
  private filter!: HTMLSelectElement;
  private table!: HTMLElement;
  private log!: HTMLElement;
  private saveBtn!: HTMLButtonElement;

  render(root: HTMLElement): void {
    this.abort = new AbortController();
    this.reset();
    this.startBtn = el("button", { class: "btn primary", type: "button", onClick: () => void (this.running ? this.setRunning(false) : this.start()) }, ["Start listening"]) as HTMLButtonElement;
    this.status = el("span", { class: "pill", role: "status" }, ["Off"]);
    this.filter = el("select", { "aria-label": "Show", onChange: () => this.paint() }, [
      el("option", { value: "all" }, ["Everything"]),
      el("option", { value: "foreign" }, ["Not requested"]),
      el("option", { value: "error" }, ["Refused"]),
    ]) as HTMLSelectElement;
    this.saveBtn = el("button", { class: "btn", type: "button", onClick: () => this.save() }, ["Save as file"]) as HTMLButtonElement;
    const tile = (label: string): [HTMLElement, HTMLElement] => {
      const v = el("strong", { class: "tile-value" }, ["0"]);
      return [el("div", { class: "tile" }, [el("span", { class: "tile-name" }, [label]), v]), v];
    };
    const made = Object.entries(CLASS_TEXT).map(([k, label]) => [k, ...tile(label)] as const);
    this.tiles = Object.fromEntries(made.map(([k, , v]) => [k, v])) as typeof this.tiles;
    this.table = el("tbody", {}, []);
    this.log = el("pre", { class: "console", "aria-label": "Interface log" });
    root.append(
      el("section", { class: "settings-section" }, [
        el("h2", {}, ["Line between stick and inverter"]),
        el("p", { class: "settings-desc" }, ["Only listens and sends nothing itself. It runs while this page is open; the log stays in the browser and is not stored on the stick."]),
        el("div", { class: "console-bar" }, [this.startBtn, this.status]),
        el("div", { class: "tiles" }, made.map(([, box]) => box)),
        el("p", { class: "settings-desc" }, ["“Not requested” is the interesting part: data that arrived although the stick had not asked for it. Late or damaged replies are counted there too."]),
      ]),
      el("section", { class: "settings-section" }, [
        el("h2", {}, ["Kinds of messages"]),
        el("div", { class: "scroll-x" }, [el("table", { class: "matrix" }, [
          el("thead", {}, [el("tr", {}, ["Kind", "Unit", "Function", "Register", "Count", "Times"].map((h) => el("th", { scope: "col" }, [h])))]),
          this.table,
        ])]),
      ]),
      el("section", { class: "settings-section" }, [
        el("h2", {}, ["Messages"]),
        el("div", { class: "console-bar" }, [this.filter, copyButton(() => csv(this.shown())), this.saveBtn]),
        el("p", { class: "settings-desc" }, ["The log can contain serial numbers. Check it before you pass it on."]),
        this.log,
      ]),
    );
    this.paint();
  }

  destroy(): void {
    this.abort.abort();
    window.clearTimeout(this.timer);
    this.running = false;
  }

  private reset(): void {
    this.from = this.missed = this.t0 = this.run = 0;
    this.lines = [];
    this.groups.clear();
    this.counts = { request: 0, reply: 0, error: 0, foreign: 0 };
    this.reader = new BusReader();
  }

  private async start(): Promise<void> {
    this.startBtn.disabled = true;
    try {
      const r = await api.busTraceStart();
      if (this.abort.signal.aborted) return;
      if (!r.ok) throw new Error(r.message);
      this.reset();
      this.setRunning(true);
      this.paint();
      void this.poll();
    } catch (err) {
      setText(this.status, `Not started · ${(err as Error).message}`);
    } finally {
      this.startBtn.disabled = false;
    }
  }

  private setRunning(on: boolean): void {
    this.running = on;
    this.round++;
    window.clearTimeout(this.timer);
    this.startBtn.textContent = t(on ? "Stop" : "Start listening");
    setText(this.status, on ? "Listening" : "Off");
  }

  private async poll(): Promise<void> {
    const signal = this.abort.signal;
    const round = this.round;
    let wait = POLL_MS;
    try {
      const r = await api.busTrace(this.from, signal);
      if (signal.aborted || round !== this.round) return;
      if (!r.on || (this.run && r.run !== this.run)) {
        this.setRunning(false);
        return;
      }
      this.run = r.run;
      if (this.from && r.first > this.from) this.missed += r.first - this.from;
      for (const e of r.log) this.take(e);
      this.from = r.next;
      if (r.more) wait = 50;
      setText(this.status, this.missed ? `Listening · ${this.missed} missed` : "Listening");
      this.paint();
    } catch (err) {
      if (signal.aborted || round !== this.round) return;
      setText(this.status, "Connection lost, trying again");
    }
    this.timer = window.setTimeout(() => void this.poll(), wait);
  }

  private take(e: Parameters<BusReader["read"]>[0]): void {
    const l = this.reader.read(e);
    this.t0 ||= l.ms;
    this.lines.push(l);
    if (this.lines.length > KEEP) this.lines.splice(0, KEEP / 10);
    this.counts[l.class]++;
    if (l.class === "reply") return; // its request already has a row
    const key = groupKey(l);
    const g = this.groups.get(key);
    if (g) {
      g.times++;
      g.line = l;
    } else if (this.groups.size < 500) this.groups.set(key, { key, line: l, times: 1 });
  }

  private shown(): BusLine[] {
    const f = this.filter.value;
    return f === "all" ? this.lines : this.lines.filter((l) => l.class === f);
  }

  private paint(): void {
    for (const k of Object.keys(this.tiles) as (keyof typeof this.tiles)[]) setText(this.tiles[k], String(this.counts[k]));
    const order = { foreign: 0, error: 1, request: 2, reply: 3 };
    const rows = [...this.groups.values()].sort((a, b) => order[a.line.class] - order[b.line.class] || (a.line.unit ?? 0) - (b.line.unit ?? 0) || (a.line.start ?? 0) - (b.line.start ?? 0));
    this.table.replaceChildren(...rows.map(({ line: l, times }) =>
      el("tr", {}, [el("th", { scope: "row" }, [CLASS_TEXT[l.class]]), ...[l.unit, l.fc, l.start, l.count, times].map((v) => el("td", {}, [v === null ? "–" : String(v)]))])));
    const lines = this.shown();
    this.saveBtn.disabled = lines.length === 0;
    this.log.textContent = lines.length === 0 ? t("Nothing recorded yet.") : lines.slice(-SHOW).reverse().map((l) =>
      `+${((l.ms - this.t0) / 1000).toFixed(3)} s  ${t(CLASS_TEXT[l.class])}${l.start === null ? "" : `  @${l.start} × ${l.count}`}${l.exception === null ? "" : `  (${l.exception})`}\n  ${spaced(l.hex)}`).join("\n");
  }

  private save(): void {
    const url = URL.createObjectURL(new Blob([csv(this.shown())], { type: "text/csv" }));
    el("a", { href: url, download: "winet-s2-interface.csv" }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
