import { copyButton } from "./ui.js";
import { el, setText } from "../dom.js";
import type { View } from "./types.js";

const MAX_LINES = 500;
// ESPHome log level letter -> class suffix (colour). Format: "[HH:MM:SS][D][tag:line]: msg".
const ANSI = /\x1b\[[0-9;]*m/g;
const LEVEL_RE = /\]\[([EWIDVC])\]/;

interface TcpEvent {
  seq: number;
  ms: number;
  event: string;
  client: number;
  unit: number;
  fc: number;
  exception: number;
  address?: number;
  count?: number;
}

interface TcpHistory {
  capacity: number;
  overwritten: number;
  events: TcpEvent[];
}

// Logs view — live log console fed by ESPHome's web_server /events SSE stream.
// The view owns the EventSource and tears it down in destroy() so leaving the tab closes the socket.
export class DebugView implements View {
  readonly id = "debug";
  readonly label = "Log";
  readonly navHidden = true;
  readonly navParent = "experts";
  readonly harmless = true;

  private source: EventSource | null = null;
  private historyTimer: number | undefined;
  private historyRequest: AbortController | null = null;
  private search!: HTMLInputElement;
  private limit!: HTMLSelectElement;
  private historyEl!: HTMLElement;
  private historyStatus!: HTMLElement;
  private historyExport!: HTMLButtonElement;
  private history: TcpHistory | null = null;
  private consoleEl!: HTMLElement;
  private statusPill!: HTMLElement;
  private paused = false;
  private autoscroll = true;
  private lineCount = 0;

  constructor(private readonly tcpHistory: boolean) {}

  render(root: HTMLElement): void {
    this.paused = false;
    this.lineCount = 0;
    if (this.tcpHistory) this.renderHistory(root);
    root.append(el("h2", {}, ["System messages, live"]), el("p", { class: "settings-desc" }, [this.tcpHistory
      ? "Messages appear while this page is open. The Modbus history is kept until the next restart."
      : "Messages appear while this page is open."]));
    this.statusPill = el("span", { class: "pill" }, ["Connecting…"]);
    const pauseBtn = el("button", { class: "btn", onClick: () => this.togglePause(pauseBtn) }, ["Pause"]);
    const clearBtn = el("button", { class: "btn", onClick: () => this.clearConsole() }, ["Clear"]);
    const scrollToggle = el("input", {
      type: "checkbox",
      checked: this.autoscroll,
      onChange: (e: Event) => (this.autoscroll = (e.target as HTMLInputElement).checked),
    });

    root.append(
      el("div", { class: "console-bar" }, [
        this.statusPill,
        pauseBtn,
        clearBtn,
        copyButton(() => [...this.consoleEl.children].map((l) => l.textContent).join("\n")),
        el("label", { class: "toggle" }, [scrollToggle, "Scroll automatically"]),
      ]),
    );

    this.consoleEl = el("div", {
      class: "console",
      role: "log",
      "aria-label": "Live device log",
      "aria-live": "polite",
    });
    root.append(this.consoleEl);
    this.connect();
  }

  destroy(): void {
    this.source?.close();
    this.source = null;
    window.clearInterval(this.historyTimer);
    this.historyRequest?.abort();
    this.historyRequest = null;
    this.history = null;
  }

  private renderHistory(root: HTMLElement): void {
    this.limit = el("select", { "aria-label": "Number of events", onChange: () => this.paintHistory() },
      [64,32,16,8].map(n => el("option", {value: String(n)}, [String(n)])));
    this.search = el("input", { class: "log-search", type: "search", placeholder: "Event, client, FC …", "aria-label": "Filter history", onInput: () => this.paintHistory() });
    this.historyEl = el("pre", { class: "console", "aria-label": "Modbus events" });
    this.historyEl.style.height = "clamp(170px,32vh,360px)";
    this.historyStatus = el("span", { class: "pill", role: "status" }, ["Loading history…"]);
    this.historyExport = el("button", { class: "btn", type: "button", onClick: () => this.exportHistory() },
      ["Save selection as file"]);
    this.historyExport.disabled = true;
    const refresh = el("button", { class: "btn", type: "button", onClick: () => void this.refreshHistory() },
      ["Refresh"]);
    root.append(el("h2", {}, ["Modbus connections"]),
      el("div", { class: "console-bar" }, [this.historyStatus, this.search, this.limit, refresh, copyButton(() => this.historyEl.textContent ?? ""), this.historyExport]), this.historyEl);
    void this.refreshHistory();
    this.historyTimer = window.setInterval(() => void this.refreshHistory(), 5000);
  }

  private async refreshHistory(): Promise<void> {
    if (this.historyRequest) return;
    const request = new AbortController();
    this.historyRequest = request;
    try {
      const response = await fetch("/api/tcp_history", { cache: "no-store", signal: request.signal });
      if (!response.ok) throw new Error(String(response.status));
      const history = await response.json() as TcpHistory;
      if (request.signal.aborted) return;
      this.history = history;
      this.paintHistory();
    } catch {
      if (!request.signal.aborted) setText(this.historyStatus, "Update failed");
    } finally {
      if (this.historyRequest === request) this.historyRequest = null;
    }
  }

  private filtered(): TcpEvent[] {
    const term = this.search.value.trim().toLowerCase();
    return (this.history?.events ?? []).filter(e => Object.entries(e).map(([k,v]) => k + " " + v).join(" ").replace(/_/g, " ").toLowerCase().includes(term)).slice(-Number(this.limit.value));
  }

  private paintHistory(): void {
      const history = this.history;
      if (!history) return;
      const events = this.filtered();
      this.historyExport.disabled = history.capacity === 0;
      setText(this.historyStatus, history.capacity === 0 ? "History not available"
        : `${events.length} / ${history.events.length} events · ${history.overwritten} overwritten`);
      this.historyEl.textContent = events.map((event) => {
        const client = event.client ? ` · client ${event.client}` : "";
        const request = event.fc ? ` · unit ${event.unit} FC ${event.fc}` : "";
        const exception = event.exception ? ` · exception ${event.exception}${event.count ? ` · register ${event.address} × ${event.count}` : ""}` : "";
        return `+${(event.ms / 1000).toFixed(3)}s  ${event.event.replace(/_/g, " ")}${client}${request}${exception}`;
      }).join("\n");
  }

  private exportHistory(): void {
    if (!this.history) return;
    const json = JSON.stringify({ ...this.history, events: this.filtered() }, null, 2) + "\n";
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = el("a", { href: url, download: "rewired-s-modbus-tcp-history.json" });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private connect(): void {
    // EventSource reconnects on its own; we just reflect state in the status pill.
    const src = new EventSource("/events");
    this.source = src;
    src.addEventListener("open", () => this.setStatus("Connected", "online"));
    src.addEventListener("error", () => this.setStatus("Reconnecting…", "pending"));
    src.addEventListener("log", (e) => this.onLog((e as MessageEvent).data as string));
    // ESPHome also emits "state"/"ping"; we ignore them in the console.
  }

  private setStatus(txt: string, dot: "online" | "pending"): void {
    setText(this.statusPill, txt);
    this.statusPill.style.color = dot === "online" ? "var(--ok)" : "var(--warn)";
  }

  private onLog(raw: string): void {
    if (this.paused || !raw) return;
    const clean = raw.replace(ANSI, "");
    const m = LEVEL_RE.exec(clean);
    const lvl = m ? m[1] : "";
    const line = el("span", { class: `line lv-${lvl}`, raw: true }, [clean]);
    this.consoleEl.append(line);
    if (++this.lineCount > MAX_LINES) {
      this.consoleEl.firstChild?.remove();
      this.lineCount--;
    }
    if (this.autoscroll) this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
  }

  private togglePause(btn: HTMLElement): void {
    this.paused = !this.paused;
    setText(btn, this.paused ? "Continue" : "Pause");
    btn.classList.toggle("primary", this.paused);
  }

  private clearConsole(): void {
    this.consoleEl.replaceChildren();
    this.lineCount = 0;
  }
}
