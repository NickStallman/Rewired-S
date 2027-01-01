import "./app.css";
import { clear, el } from "./dom.js";
import { detectFirmwareFeatures, type FirmwareFeatures } from "./features.js";
import { Lock } from "./lock.js";
import { markTab, tabStrip } from "./tabs.js";
import { lang, setLang, t, type Lang } from "./i18n.js";
import { CaptureView } from "./views/capture.js";
import { ControlView } from "./views/control.js";
import { DashboardView } from "./views/dashboard.js";
import { DebugView } from "./views/debug.js";
import { BusView } from "./views/bus.js";
import { InstallerView } from "./views/installer.js";
import { IvView } from "./views/iv.js";
import { ReadingsView } from "./views/readings.js";
import { RegisterView } from "./views/registers.js";
import { SetupView } from "./views/setup.js";
import { accessView, expertsView, systemView } from "./views/stick_pages.js";
import type { View } from "./views/types.js";
import { confirmDialog } from "./views/ui.js";
import { WaveView } from "./views/wave.js";

// Single-page shell for the Sungrow stick. Framework-free; hash-routed between a small set of
// views. Each view owns its own polling/subscriptions and is destroyed on navigation.

// Addresses of the former layout keep working (bookmarks, links in older notes).
const ALIAS: Record<string, string> = {
  settings: "access",
  "settings/boot-slots": "system/software",
  firmware: "system/software",
  "system/diagnostics": "experts/report",
  "system/boot-slots": "system/software",
  devices: "readings",
};

// The expert area is several views under one menu entry; this strip joins them.
const EXPERTS = "experts";
const EXPERT_TABS: [string, string][] = [
  ["experts/report", "Report and tools"],
  ["experts/values", "Diagnostic values"],
  ["debug", "Log"],
  ["bus", "Interface"],
  ["registers", "Custom readings"],
  ["capture", "Recordings"],
  ["setup", "Grid code"],
  ["installer", "Protection settings"],
];
const EXPERT_TAB_OF: Record<string, string> = { wave: "capture", iv: "capture" };

class App {
  private readonly views: View[];

  constructor(private readonly features: FirmwareFeatures) {
    this.views = [
      new DashboardView(features.registerProfiles),
      new ControlView(),
      new ReadingsView(),
      accessView(),
      systemView(features.registerProfiles),
      expertsView(),
      ...(features.registerProfiles ? [new RegisterView()] : []),
      new CaptureView(),
      new WaveView(),
      new IvView(),
      new DebugView(features.tcpHistory),
      ...(features.busTrace ? [new BusView()] : []),
      new SetupView(),
      new InstallerView(),
    ];
  }
  private current: View | null = null;
  private currentParam: string | undefined;
  private root!: HTMLElement;
  private outlet!: HTMLElement;
  private nav!: HTMLElement;
  private title!: HTMLElement;
  private expertBar!: HTMLElement;
  private expertTabs!: HTMLElement;
  private lock!: Lock;

  mount(appRoot: HTMLElement): void {
    this.root = appRoot;
    appRoot.removeAttribute("aria-busy");
    window.addEventListener("hashchange", () => this.route());
    this.draw();
  }

  /** Builds the frame; again after the language changed. */
  private draw(): void {
    this.current?.destroy();
    this.current = null;
    document.documentElement.lang = lang();
    document.title = "Rewired-S";
    clear(this.root);
    const pick = (l: Lang, name: string) =>
      el("button", { type: "button", lang: l, "aria-pressed": String(lang() === l), onClick: async () => {
        if (lang() === l) return;
        if (this.current?.unsaved?.() && !(await confirmDialog("Change the language?", ["Changes on this page that are not saved yet are lost."], "Change language"))) return;
        setLang(l);
        this.draw();
      } }, [name]);
    this.title = el("h1", {}, []);
    this.outlet = el("main", { id: "outlet" }, []);
    this.lock = new Lock(this.outlet);
    this.expertTabs = tabStrip(EXPERT_TABS.filter(([id]) =>
      (id !== "bus" || this.features.busTrace) && (id !== "registers" || this.features.registerProfiles),
    ).map(([id, label]) => ({ id, label, href: `#/${id}` })), "Expert pages");
    this.expertBar = el("div", { hidden: true }, [this.expertTabs, this.lock.bar]);
    this.nav = el("nav", { "aria-label": "Sections" }, [
      el("div", { class: "brand" }, ["Rewired-S", el("small", {}, ["Local control"])]),
      ...this.views.filter((v) => !v.navHidden).map((v) => el("a", { href: `#/${v.id}`, "data-view": v.id }, [v.label])),
    ]);
    this.root.append(
      el("div", { class: "app-shell" }, [
        this.nav,
        el("div", { class: "page" }, [
          el("header", {}, [this.title, el("div", { class: "seg", role: "group", "aria-label": "Language" }, [pick("de", "Deutsch"), pick("en", "English")])]),
          this.expertBar,
          this.outlet,
        ]),
      ]),
    );
    this.route();
  }

  private route(): void {
    const requested = location.hash.replace(/^#\/?/, "");
    const raw = (requested === "bus" && !this.features.busTrace) ||
      (requested === "registers" && !this.features.registerProfiles) ? "experts/report" : requested;
    const [id, ...rest] = (ALIAS[raw] ?? ALIAS[raw.split("/")[0]] ?? raw).split("/");
    const view = this.views.find((v) => v.id === id) ?? this.views[0];
    this.activate(view, rest.join("/") || undefined);
  }

  private activate(view: View, param?: string): void {
    if (this.current === view && this.currentParam === param) return;
    if (this.current === view && view.tab) {
      this.currentParam = param;
      this.frame(view, param);
      view.tab(param);
      window.scrollTo(0, 0);
      return;
    }
    this.current?.destroy();
    this.current = view;
    this.currentParam = param;
    clear(this.outlet);
    this.outlet.className = "";
    this.frame(view, param);
    window.scrollTo(0, 0);
    view.render(this.outlet, param);
  }

  /** Title, menu mark, expert tabs and lock for the page shown. */
  private frame(view: View, param?: string): void {
    this.title.textContent = t(view.heading?.(param) ?? view.label);
    const activeId = view.navParent ?? view.id; // keep the parent lit for nested views
    for (const a of this.nav.querySelectorAll<HTMLElement>("[data-view]")) {
      if (a.dataset.view === activeId) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    const expert = activeId === EXPERTS;
    this.expertBar.hidden = !expert;
    if (expert) {
      const wanted = EXPERT_TAB_OF[view.id] ?? (view.id === EXPERTS ? `${EXPERTS}/${param || "report"}` : view.id);
      markTab(this.expertTabs, wanted);
    }
    this.lock.enter(expert && !view.harmless ? `${view.id}/${param ?? ""}` : "");
  }
}

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (root) new App(await detectFirmwareFeatures()).mount(root);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
