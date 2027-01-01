import { api, verdictText, type BootSlotInfo, type CloudVersionInfo, type DiagSendStatus, type MqttSettingsInfo, type SlotJson, type WriteResult } from "../api.js";
import { DIAG_CONTENTS, DIAG_SCRUB_NOTE, diagResultText } from "../diag_status.js";
import { el, setText } from "../dom.js";
import { t } from "../i18n.js";
import { Tabs, type TabDef } from "../tabs.js";
import { plainState } from "../stick_text.js";
import { parseProfile, snapshot, type Profile } from "../profile.js";
import {
  bootSlotState,
  cloudVersionActions,
  cloudVersionOverrideFor,
  cloudVersionText,
  mqttFormFrom,
  mqttPostFields,
  mqttStatus,
  slotText,
  validateCloudVersion,
  validateLogin,
  validateMqtt,
  type MqttForm,
} from "../settings_forms.js";
import { Stick, type Entity } from "../stick.js";
import { request as registerRequest, validate as validateRegisters, type Snapshot as RegisterState } from "./registers.js";
import type { View } from "./types.js";
import { originalUrl } from "../open_after.js";
import { card, confirmDialog, line, restartOverlay, saveFile } from "./ui.js";

// The stick's own settings, on three pages:
//   Access (#/access/<tab>)    who may read and control, MQTT, cloud, web login
//   System (#/system/<tab>)    restart, software and slots, backup
//   Experts (#/experts/<tab>)  report, all remaining entities, recovery tools; the other expert pages
//                              are views of their own, joined by the tab strip in app.ts
//
// ESPHome entities arrive over web_server's SSE stream (stick.ts) and are placed by name below. An
// entity without a place shows up under Diagnostics, so a new one is never lost. Form logic lives in
// settings_forms.ts (unit-tested); this file only renders.

type Page = "access" | "system" | "experts";

const TABS: Record<Page, TabDef[]> = {
  access: [
    { id: "control", label: "Who may control" },
    { id: "home", label: "Home network" },
    { id: "cloud", label: "Sungrow cloud" },
    { id: "login", label: "Login" },
  ],
  system: [
    { id: "stick", label: "Stick" },
    { id: "software", label: "Software" },
    { id: "backup", label: "Backup" },
  ],
  experts: [
    { id: "report", label: "Report and tools" },
    { id: "values", label: "Diagnostic values" },
  ],
};
type Slot = "write" | "local" | "cloud" | "stick" | "values" | "tools" | "raw" | "other";

const WRITE_SWITCH = "Inverter writes enabled";
const SAFE_MODE = "Restart (safe mode)";

// Place and order of the known entities (web_server v3 keys everything by name).
const PLACES: { slot: Slot; names: string[] }[] = [
  { slot: "write", names: [WRITE_SWITCH, "Inverter writes ok", "Inverter writes failed", "Inverter last write"] },
  { slot: "local", names: ["Modbus-TCP server", "Modbus-TCP clients", "Modbus-TCP requests", "Modbus-TCP errors", "Read access", "MQTT connected"] },
  { slot: "cloud", names: ["Cloud uplink", "Cloud writes", "Cloud connected", "Cloud last publish", "Cloud publish count", "Cloud last error", "Cloud last command", "Cloud last control command", "Cloud broker"] },
  { slot: "stick", names: ["Restart", "RS485 rescan", "Uptime", "Last reset", "Reset reason", "IP address"] },
  { slot: "tools", names: [SAFE_MODE, "Dump identity file", "List ext flash files"] },
];
const SLOT_PAGE: Record<Slot, Page> = {
  write: "access", local: "access", cloud: "access", stick: "system",
  values: "experts", tools: "experts", raw: "experts", other: "experts",
};
// The boot-slot entities are driven from the software card (confirm dialog); hidden as rows.
const HIDDEN_ENTITIES = new Set(["Allow boot switch", "Boot other slot"]);
// Known buttons are shown at once, before their first state arrives.
const SEED_BUTTONS = ["Restart", "RS485 rescan", SAFE_MODE];

function placeOf(e: Entity): { slot: Slot; order: number } {
  for (const p of PLACES) {
    const i = p.names.indexOf(e.name);
    if (i >= 0) return { slot: p.slot, order: i };
  }
  if (e.name.toLowerCase().startsWith("cloud")) return { slot: "cloud", order: 99 };
  if (e.domain === "button") return { slot: "tools", order: 99 };
  if (/^(BCU|BMS|SBH probe|Meter) /.test(e.name)) return { slot: "raw", order: 99 };
  if (["sensor", "text_sensor", "binary_sensor"].includes(e.domain) || e.name === "Usage reporting") return { slot: "values", order: 99 };
  return { slot: "other", order: 99 };
}

const HELP: Record<string, string> = {
  [WRITE_SWITCH]: "On: Home Assistant and EVCC may control the inverter. Off: both keep reading but cannot change anything. The setting survives a restart.",
  "Modbus-TCP server": "Home Assistant and EVCC read through this. Only devices in your home network may read, at most 4 connections at once.",
  "Read access": "Lets a diagnostic client read recent Modbus events or request a temporary RS485 trace using its own key.",
  "Cloud uplink": "Without this connection the Sungrow app shows no new readings.",
  "Cloud writes": "Off: read only. Sungrow receives readings but cannot change the inverter. Clock, sending interval and cloud server of the stick can still be set by the cloud.",
  Restart: "Takes about 15 seconds. The inverter keeps running.",
  "RS485 rescan": "Only needed after changes to the wiring: looks for inverter, meter and battery again. Nothing is changed on the devices.",
  [SAFE_MODE]: "Only for recovery: starts without readings, Modbus and cloud. The next normal restart ends it.",
  "Usage reporting": "Sends an anonymous daily report and crash reports to the developer of Rewired-S.",
  "Dump identity file": "The result appears in the log.",
  "List ext flash files": "The result appears in the log.",
};
const BUTTON_TEXT: Record<string, string> = { Restart: "Restart", "RS485 rescan": "Search" };

// What turning a switch means for the household; asked before anything is sent.
const SWITCH_WARNING: Record<string, { on: string; off: string }> = {
  [WRITE_SWITCH]: {
    on: "Home Assistant and EVCC may then control the inverter.",
    off: "EVCC can then no longer charge or hold the battery. Home Assistant cannot control the inverter either.",
  },
  "Modbus-TCP server": { on: "", off: "Home Assistant and EVCC then get no readings from the inverter." },
  "Cloud uplink": { on: "", off: "The Sungrow app then gets no new readings." },
  "Cloud writes": { on: "Sungrow could then change inverter settings through the cloud.", off: "" },
};

interface Row {
  entity: Entity;
  root: HTMLElement;
  valueEl: HTMLElement;
  toggle: HTMLButtonElement | null;
  wait: number; // timer of a requested switch change, 0 = none
}

// Settings loaded from a file, waiting to be checked and saved on the Access page.
let pendingRestore: Profile | null = null;
let restoreOpen = new Set<string>();
function restoreDone(part: string): void {
  restoreOpen.delete(part);
  if (!restoreOpen.size) pendingRestore = null;
}

/** Which software a slot holds, in words. */
function softwareName(s: SlotJson | null, own = ""): string {
  if (!s) return "none";
  if (!s.valid) return "no valid software";
  return /^WINET-SV/.test(s.version) ? `Sungrow original ${s.version}` : own ? `Custom software ${own}` : "Custom software";
}

class SettingsView implements View {
  private stick: Stick | null = null;
  private slots = new Map<Slot, HTMLElement>();
  private slotCards = new Map<Slot, HTMLElement>();
  private rows = new Map<string, Row>();
  private readonly page: Page;
  private formsAbort = new AbortController();
  private diagPoll: number | null = null;
  private mqttPoll: number | null = null;

  constructor(
    readonly id: string,
    readonly label: string,
    private readonly registerProfiles = false,
  ) {
    this.page = id as Page;
  }

  private tabs!: Tabs;

  tab(param?: string): void {
    this.tabs.select(param);
  }

  render(root: HTMLElement, param?: string): void {
    this.tabs = new Tabs(this.id, TABS[this.page]);
    this.slots = new Map();
    this.slotCards = new Map();
    this.rows = new Map();
    this.formsAbort = new AbortController();
    const lost = el("div", { class: "banner warn", role: "status", hidden: true }, ["No connection to the stick. The states shown may be out of date."]);
    root.append(lost);
    this.edited = false;
    root.addEventListener("input", (e) => {
      if ((e.target as HTMLElement).matches("input:not([type=file])")) this.edited = true;
    }, { signal: this.formsAbort.signal });
    this.stick = new Stick((e) => this.upsert(e), (up) => { lost.hidden = up; });

    const put = (id: string, ...cards: HTMLElement[]) => this.tabs.panel(id).append(...cards);
    if (this.page === "access") {
      put("control", this.slot("write", "Write access", "", el("p", { class: "muted" }, ["MQTT can never write. This page may control regardless of the switch once you are logged in."])));
      put("home",
        this.slot("local", "Local access", "Use Modbus, the native ESPHome API or MQTT according to your ESPHome configuration."),
        this.mqttCard());
      put("cloud", this.slot("cloud", "Data for the Sungrow app"), this.cloudCard());
      this.tabs.offer("login", false);
      put("login", this.loginCard());
    } else if (this.page === "system") {
      put("stick", this.slot("stick", "Stick"));
      put("software", this.softwareCard());
      put("backup", this.backupCard());
    } else {
      put("report", this.reportCard(), this.slot("tools", "Recovery and developer tools"), this.slot("other", "Other"));
      put("values", this.slot("values", "Diagnostic values"), this.slot("raw", "Raw battery values"));
    }
    // The expert strip above the page already holds these tabs.
    root.append(...(this.page === "experts" ? [] : [this.tabs.strip]), this.tabs.body);
    this.tabs.select(param);

    for (const name of SEED_BUTTONS) this.upsert({ id: `button/${name}`, domain: "button", name, state: "", on: null });
    this.stick.open();
  }

  private edited = false; // typed into a form and not saved yet
  unsaved(): boolean {
    return this.edited;
  }

  destroy(): void {
    this.stick?.close();
    this.stick = null;
    this.formsAbort.abort();
    for (const r of this.rows.values()) window.clearTimeout(r.wait);
    if (this.diagPoll !== null) window.clearTimeout(this.diagPoll);
    this.diagPoll = null;
    if (this.mqttPoll !== null) window.clearTimeout(this.mqttPoll);
    this.mqttPoll = null;
  }

  private slot(id: Slot, title: string, sub = "", after?: HTMLElement): HTMLElement {
    const body = el("div", {}, []);
    const c = card(title, after ? [body, after] : [body], sub, { hidden: true });
    this.slots.set(id, body);
    this.slotCards.set(id, c);
    return c;
  }

  /** A labelled form row: `label` on the left, `control` on the right. */
  private formRow(label: string, control: HTMLElement, help?: string): HTMLElement {
    const lab = el("label", { class: "settings-label" }, [el("span", { class: "settings-name" }, [label])]);
    if (help) lab.append(el("span", { class: "settings-desc muted" }, [help]));
    return el("div", { class: "settings-row settings-form-row" }, [lab, el("div", { class: "settings-control" }, [control])]);
  }

  private input(type: string, attrs: Record<string, string | boolean> = {}): HTMLInputElement {
    return el("input", { class: "ctrl-input settings-input", type, spellcheck: "false", ...attrs }) as HTMLInputElement;
  }

  private static showResult(node: HTMLElement, r: WriteResult | string, ok?: boolean): void {
    if (typeof r === "string") {
      node.className = ok === undefined ? "settings-desc muted" : ok ? "settings-desc ok" : "settings-desc err";
      setText(node, r);
      return;
    }
    node.className = r.ok ? "settings-desc ok" : "settings-desc err";
    setText(node, r.ok ? r.message || "Saved." : verdictText(r));
  }

  // ---- entities ------------------------------------------------------------------------------------

  private upsert(ent: Entity): void {
    if (HIDDEN_ENTITIES.has(ent.name)) return;
    const { slot, order } = placeOf(ent);
    if (SLOT_PAGE[slot] !== this.page) return;
    let row = this.rows.get(ent.id);
    if (row) row.entity = ent;
    else {
      row = this.build(ent);
      this.rows.set(ent.id, row);
      const body = this.slots.get(slot)!;
      const rank = `${String(order).padStart(2, "0")} ${ent.name}`;
      row.root.dataset.rank = rank;
      const next = [...body.children].find((c) => (c as HTMLElement).dataset.rank!.localeCompare(rank, "en", { numeric: true }) > 0);
      body.insertBefore(row.root, next ?? null);
      this.slotCards.get(slot)!.hidden = false;
    }
    window.clearTimeout(row.wait);
    row.wait = 0;
    this.paint(row);
  }

  private build(ent: Entity): Row {
    const valueEl = el("span", { class: "settings-value", role: ent.domain === "switch" || ent.domain === "button" ? "status" : undefined }, []);
    let toggle: HTMLButtonElement | null = null;
    const right: Node[] = [valueEl];
    if (ent.domain === "switch") {
      toggle = el("button", {
        class: "toggle-switch", type: "button", role: "switch", "aria-label": ent.name,
        onClick: () => void this.toggleSwitch(ent.id),
      }, [el("span", { class: "knob" }, [])]);
      right.push(toggle);
    } else if (ent.domain === "button") {
      right.push(el("button", { class: "btn", type: "button", onClick: () => void this.press(ent.id) }, [BUTTON_TEXT[ent.name] ?? "Run"]));
    }
    return { entity: ent, root: line(ent.name, HELP[ent.name] ?? "", right), valueEl, toggle, wait: 0 };
  }

  private paint(row: Row): void {
    const e = row.entity;
    if (row.toggle) {
      const on = e.on === true;
      row.toggle.setAttribute("aria-checked", String(on));
      row.toggle.disabled = e.on === null;
      setText(row.valueEl, e.on === null ? "" : on ? "On" : "Off");
    } else if (e.domain === "binary_sensor") setText(row.valueEl, e.on === null ? e.state || "—" : e.on ? "Yes" : "No");
    else if (e.domain !== "button") setText(row.valueEl, plainState(e.name, e.state) || "—");
  }

  private async toggleSwitch(id: string): Promise<void> {
    const row = this.rows.get(id);
    if (!row || row.entity.on === null) return;
    const turnOn = !row.entity.on;
    const { name } = row.entity;
    const warning = SWITCH_WARNING[name]?.[turnOn ? "on" : "off"];
    if (warning && !(await confirmDialog(turnOn ? "Turn this on?" : "Turn this off?", [el("p", {}, [el("strong", {}, [name])]), warning], turnOn ? "Turn on" : "Turn off"))) return;
    setText(row.valueEl, "Switching…");
    try {
      await api.command("switch", name, turnOn ? "turn_on" : "turn_off");
      // The new state arrives over the event stream; without it the switch keeps showing the old one.
      window.clearTimeout(row.wait);
      if (row.entity.on !== turnOn)
        row.wait = window.setTimeout(() => {
          this.paint(row);
          setText(row.valueEl, "Not confirmed yet. Please check the current value.");
        }, 8000);
    } catch (err) {
      setText(row.valueEl, `Failed: ${(err as Error).message}`);
    }
  }

  private async press(id: string): Promise<void> {
    const row = this.rows.get(id);
    if (!row) return;
    const { name } = row.entity;
    const safe = name === SAFE_MODE;
    if (safe || name === "Restart") {
      const text = safe
        ? "Home Assistant and EVCC get no readings until the next normal restart."
        : "Home Assistant and EVCC get no readings for about 15 seconds. The inverter keeps running.";
      if (!(await confirmDialog("Restart the stick?", [text], "Restart", safe))) return;
    }
    setText(row.valueEl, "Switching…");
    const start = Date.now();
    try {
      await api.command("button", name, "press");
      setText(row.valueEl, "Done ✓");
    } catch (err) {
      // A restart may cut the connection before the answer arrives.
      if (!((safe || name === "Restart") && err instanceof TypeError)) {
        setText(row.valueEl, `Failed: ${(err as Error).message}`);
        return;
      }
    }
    if (safe || name === "Restart") await restartOverlay("The stick is restarting", safe ? "This page may not be available in safe mode." : "", undefined, start);
  }

  // Software: which slot runs and what the other one holds, with the existing confirmed switch.
  private softwareCard(): HTMLElement {
    const running = el("strong", {}, ["…"]);
    const runningSlot = el("span", {}, []);
    const other = el("strong", {}, ["…"]);
    const otherNote = el("span", {}, []);
    const fallback = el("p", { class: "muted", hidden: true }, []);
    const result = el("span", { class: "settings-desc muted", role: "status" }, []);
    const boot = el("button", { class: "btn", type: "button", disabled: true }, ["Switch to the other version"]);
    const c = card("Software", [
      line("Running now", runningSlot, [running]),
      line("Also stored", otherNote, [other]),
      el("div", { class: "settings-row settings-actions" }, [result, boot]),
      fallback,
    ], "Two versions are stored on the stick: the running one and one to fall back to.");
    let info: BootSlotInfo | null = null;
    const load = async () => {
      try {
        const b = await api.bootSlot(this.formsAbort.signal);
        if (!b.running) return;
        info = b;
        setText(running, softwareName(b.running, b.app_version));
        setText(runningSlot, `Location in memory: ${slotText(b.running)}`);
        setText(other, softwareName(b.other));
        const st = bootSlotState(b);
        otherNote.replaceChildren(t(st.note), el("br"), t(`Location in memory: ${slotText(b.other)}`));
        boot.disabled = !st.enabled;
        fallback.hidden = !b.fallback;
        if (b.fallback) setText(fallback, `Network fallback: ${b.fallback}.`);
      } catch (err) {
        if (!this.formsAbort.signal.aborted) SettingsView.showResult(result, (err as Error).message, false);
      }
    };
    boot.addEventListener("click", async () => {
      if (!info?.other) return;
      const stock = /^WINET-SV/.test(info.other.version);
      const ok = await confirmDialog(
        "Switch the software?",
        [
          el("p", {}, [`The stick restarts into: ${softwareName(info.other)}`]),
          ...(stock
            ? [el("p", { class: "banner warn" }, ["With the Sungrow original this page, MQTT and Modbus settings disappear. The Sungrow page then answers under https. Coming back requires a new update."])]
            : []),
        ],
        "Switch",
        stock,
      );
      if (!ok) return;
      boot.disabled = true;
      SettingsView.showResult(result, "Switching…");
      try {
        const { token } = await api.confirm(0, api.BOOT_SLOT_CONFIRM_ADDR);
        const r = await api.bootOtherSlot(token);
        SettingsView.showResult(result, r.ok ? "Command accepted…" : verdictText(r), r.ok);
        boot.disabled = r.ok;
        if (r.ok) await restartOverlay("The other version is starting", stock ? "The browser may warn about the certificate of the Sungrow page. That is normal for this stick." : "", info.running?.label, undefined, stock ? originalUrl(location.hostname) : "");
      } catch (err) {
        SettingsView.showResult(result, (err as Error).message, false);
        boot.disabled = false;
      }
    });
    void load();
    return c;
  }

  // Backup: MQTT, cloud version, two switches and the register profile as one file.
  private backupCard(): HTMLElement {
    const status = el("p", { class: "settings-desc muted", role: "status" }, []);
    const preview = el("div", {}, []);
    const say = (text: string, ok?: boolean) => SettingsView.showResult(status, text, ok);
    const pick = el("input", { type: "file", accept: ".json,application/json", hidden: true });
    const lookup = (name: string): Entity => {
      const e = this.stick?.get("switch", name);
      if (!e || e.on === null) throw Error(`Waiting for ${t(name)}`);
      return e;
    };
    const signal = this.formsAbort.signal;
    const save = async () => {
      try {
        const mqtt = await api.mqttSettings(signal);
        const cloud = await api.cloudVersion(signal);
        if (!mqtt.available || !cloud.available) throw Error("Settings unavailable");
        const p = snapshot(mqttFormFrom(mqtt), cloud.override ?? "", !!lookup("Cloud uplink").on, !!lookup("Modbus-TCP server").on);
        parseProfile(JSON.stringify(p));
        let data: unknown = p;
        if (this.registerProfiles) {
          const state = await registerRequest<RegisterState>(signal);
          if (state.testing) throw Error("Wait for the register test to end before saving.");
          validateRegisters(state.profile);
          data = { schema: "rewired-s/s2/2", settings: p, profile: state.profile };
        }
        saveFile("winet-s2-settings.json", JSON.stringify(data, null, 2));
        say("The current settings were saved to a file.", true);
      } catch (e) {
        say((e as Error).message, false);
      }
    };
    pick.onchange = async () => {
      const file = pick.files?.[0];
      pick.value = "";
      preview.replaceChildren();
      if (!file) return;
      try {
        if (file.size > 64000) return say("File too large", false);
        const raw = await file.text();
        const data = JSON.parse(raw);
        const combined = data?.schema === "rewired-s/s2/2";
        const p = parseProfile(combined ? JSON.stringify(data.settings) : raw);
        if (combined && this.registerProfiles) {
          validateRegisters(data.profile);
          const base = await registerRequest<RegisterState>(signal);
          const restore = el("button", { class: "btn", type: "button" }, ["Apply registers"]);
          restore.onclick = async () => {
            if (!(await confirmDialog("Replace the active registers including Modbus aliases?", [], "Replace", true))) return;
            try {
              await registerRequest(signal, { action: "save", generation: base.generation, profile: data.profile });
              restore.disabled = true;
              say("Registers restored.", true);
            } catch (e) {
              say((e as Error).message, false);
            }
          };
          preview.append(line("Register profile", data.profile.registers.map((r: { id: string }) => r.id).join(", ") || "Empty", [restore]));
        }
        if (combined && !this.registerProfiles) {
          preview.append(el("p", { class: "muted" }, ["This firmware supports restoring the settings only."]));
        }
        const m = p.mqtt;
        const stage = el("button", { class: "btn", type: "button" }, ["Fill in the forms"]);
        stage.onclick = () => {
          pendingRestore = p;
          restoreOpen = new Set(["mqtt", "cloud"]);
          location.hash = "#/access/home";
        };
        const summary = [m.host ? `${m.host}:${m.port}${m.tls ? " TLS" : ""}` : t("off — no broker set"), m.username, m.prefix, p.override].filter(Boolean).join(" · ");
        preview.append(line("MQTT and cloud version", summary, [stage]));
        for (const [name, on] of [["Cloud uplink", p.uplink], ["Modbus-TCP server", p.modbus]] as const) {
          const button = el("button", { class: "btn", type: "button" }, [on ? "Turn on" : "Turn off"]);
          button.onclick = async () => {
            try {
              if (lookup(name).on === on) return say(`${t(name)} already matches.`);
              const warning = SWITCH_WARNING[name][on ? "on" : "off"];
              if (!(await confirmDialog(on ? "Turn this on?" : "Turn this off?", [el("p", {}, [el("strong", {}, [name])]), ...(warning ? [warning] : [])], on ? "Turn on" : "Turn off"))) return;
              button.disabled = true;
              say("Switching…");
              await api.command("switch", name, on ? "turn_on" : "turn_off");
              const until = Date.now() + 8000;
              while (this.stick?.get("switch", name)?.on !== on && Date.now() < until && !signal.aborted) await new Promise((r) => window.setTimeout(r, 250));
              const done = this.stick?.get("switch", name)?.on === on;
              say(done ? "Done ✓" : "Not confirmed yet. Please check the current value.", done);
            } catch (e) {
              say((e as Error).message, false);
            } finally {
              button.disabled = false;
            }
          };
          preview.append(line(name, "", [button]));
        }
        preview.append(el("p", { class: "muted" }, ["The values are filled in under Access. Check them and save there."]));
        say("Preview, nothing changed yet.");
      } catch {
        say("Not a valid settings file. Nothing was changed.", false);
      }
    };
    return card("Back up settings", [
      el("div", { class: "btn-row" }, [
        el("button", { class: "btn", type: "button", onClick: () => void save() }, ["Save file"]),
        el("button", { class: "btn", type: "button", onClick: () => pick.click() }, ["Load file"]),
        pick,
      ]),
      status,
      preview,
    ], this.registerProfiles ? "Contains the MQTT connection with user name, cloud version, cloud uplink, Modbus access and custom readings. Passwords, keys, write access, software, network and inverter settings are left out."
      : "Contains the MQTT connection with user name, cloud version, cloud uplink and Modbus access. Passwords, keys, write access, software, network and inverter settings are left out.");
  }

  // Diagnostics report: upload to the developer's collector, or the same text as a download.
  private reportCard(): HTMLElement {
    const result = el("span", { class: "settings-desc muted", role: "status" }, []);
    const note = el("p", { class: "muted" }, []);
    const send = el("button", { class: "btn", type: "button", onClick: () => void this.sendDiag(result) }, ["Send diagnostics"]);
    const download = el("a", { class: "btn", "data-free": true, href: api.diagReportUrl, download: "rewired-s-diagnostics.txt" }, ["Download report"]);
    const show = (s: DiagSendStatus) => {
      if (s.available && s.telemetry === false)
        setText(note, "Automatic reporting is off in this dongle's configuration; sending is manual only.");
      if (!s.available) {
        send.disabled = true;
        download.setAttribute("aria-disabled", "true");
      }
      const r = diagResultText(s);
      if (r) SettingsView.showResult(result, r.text, r.ok ?? undefined);
      return s.available && s.state === "running";
    };
    const poll = async () => {
      this.diagPoll = null;
      let again = false;
      try {
        again = show(await api.diagStatus(this.formsAbort.signal));
      } catch {
        /* the next status fetch reports it */
      }
      if (again && !this.formsAbort.signal.aborted) this.diagPoll = window.setTimeout(poll, 1000);
    };
    this.diagStatusPoll = poll;
    void poll();
    return card("Diagnostics report", [el("div", { class: "btn-row" }, [send, download]), result, note], "Send the report to the developer or download it as a file.");
  }

  // Web login: hidden when the login is compiled in (login: yaml); a banner while the shipped
  // defaults are in use. Every change asks for the current password.
  private loginCard(): HTMLElement {
    const banner = el("div", { class: "banner warn", hidden: true }, [
      "The default login (admin / rewired-s) is active. Anyone who knows it can control the inverter in your network. Please set your own.",
    ]);
    const result = el("span", { class: "settings-desc muted" }, []);
    const user = this.input("text", { autocomplete: "username", maxlength: "31" });
    const pass = this.input("password", { autocomplete: "new-password", maxlength: "63" });
    const confirm = this.input("password", { autocomplete: "new-password", maxlength: "63" });
    const current = this.input("password", { autocomplete: "current-password", maxlength: "63" });
    const save = el("button", { class: "btn primary", type: "button" }, ["Change login"]) as HTMLButtonElement;
    const body = el("div", { class: "settings-grid" }, [
      this.formRow("User name", user),
      this.formRow("New password", pass, "8–63 characters without a colon"),
      this.formRow("Repeat new password", confirm),
      this.formRow("Current password", current),
      el("div", { class: "settings-row settings-actions" }, [result, save]),
    ]);
    const card = el("section", { class: "panel", hidden: true }, [
      el("h2", {}, ["Web login"]),
      el("p", { class: "muted" }, [
        "These credentials apply to this page. To reset them hold the button on the stick for 30 seconds.",
      ]),
      banner,
      body,
    ]);
    const load = async () => {
      try {
        const info = await api.webLogin(this.formsAbort.signal);
        if (info.managed !== "runtime") return; // compiled in from secrets: nothing to offer
        card.hidden = false;
        this.tabs.offer("login", true);
        banner.hidden = !info.default;
        if (!user.value) user.value = info.username;
      } catch {
        /* not a pre-built image, or offline: the card stays hidden */
      }
    };
    save.addEventListener("click", async () => {
      const f = { username: user.value, password: pass.value, confirm: confirm.value, current: current.value };
      const problem = validateLogin(f);
      if (problem) {
        SettingsView.showResult(result, problem, false);
        return;
      }
      save.disabled = true;
      SettingsView.showResult(result, "Saving…");
      try {
        const r = await api.webLoginChange({
          username: f.username,
          password: f.password,
          confirm: f.confirm,
          current_password: f.current,
        });
        SettingsView.showResult(result, r);
        if (r.ok) {
          pass.value = confirm.value = current.value = "";
          banner.hidden = true;
          SettingsView.showResult(result, "Login changed. Your browser will ask for the new one on the next request.", true);
        }
      } catch (err) {
        SettingsView.showResult(result, (err as Error).message, false);
      }
      save.disabled = false;
    });
    void load();
    return card;
  }

  // Home Assistant: the MQTT broker the per-device discovery publishes to. Password write-only
  // (blank = unchanged); after a save the status is polled for ~10 s to show the outcome.
  private mqttCard(): HTMLElement {
    const pill = el("span", { class: "pill" }, ["…"]);
    const note = el("span", { class: "settings-desc muted" }, []);
    const result = el("span", { class: "settings-desc muted" }, []);
    const host = this.input("text", { maxlength: "127", placeholder: "192.0.2.20 or broker.lan", autocomplete: "off" });
    const port = this.input("number", { min: "1", max: "65535" });
    const user = this.input("text", { maxlength: "63", autocomplete: "off" });
    const pass = this.input("password", { maxlength: "127", autocomplete: "new-password", placeholder: "unchanged" });
    const clear = el("input", { type: "checkbox" }) as HTMLInputElement;
    const prefix = this.input("text", { maxlength: "31", placeholder: "homeassistant", autocomplete: "off" });
    const tls = el("input", { type: "checkbox" }) as HTMLInputElement;
    const save = el("button", { class: "btn primary", type: "button" }, ["Save"]) as HTMLButtonElement;
    const inputs = [host, port, user, pass, clear, prefix, tls, save];
    const passRow = el("div", { class: "settings-control" }, [
      pass,
      el("label", { class: "toggle" }, [clear, "Delete"]),
    ]);
    const body = el("div", { class: "settings-grid" }, [
      this.formRow("Broker address", host, "Leave empty to turn MQTT off"),
      this.formRow("Port", port),
      this.formRow("User name", user),
      el("div", { class: "settings-row settings-form-row" }, [
        el("label", { class: "settings-label" }, [
          el("span", { class: "settings-name" }, ["Password"]),
          el("span", { class: "settings-desc muted" }, ["Leave empty to keep the stored password."]),
        ]),
        passRow,
      ]),
      this.formRow("Discovery prefix", prefix),
      this.formRow("Encryption", el("label", { class: "toggle" }, [tls, "Encrypt with TLS (usually port 8883)"])),
      el("div", { class: "settings-row settings-actions" }, [result, save]),
    ]);
    const card = el("section", { class: "panel", hidden: true }, [
      el("div", { class: "console-bar" }, [el("h2", {}, ["MQTT to Home Assistant"]), pill]),
      el("p", { class: "muted" }, [
        "An additional route for the readings. Not needed when Home Assistant already reads through Modbus or ESPHome.",
      ]),
      note,
      body,
    ]);
    const paint = (s: MqttSettingsInfo) => {
      const st = mqttStatus(s);
      pill.className = `pill ${st.cls}`;
      setText(pill, st.text);
      if (s.managed_by_yaml) {
        setText(note, "The broker is set in this dongle's configuration (secrets.yaml); change it there and rebuild.");
        for (const i of inputs) i.disabled = true;
      } else if (!s.available) {
        setText(note, "Runtime MQTT settings are not part of this build.");
        for (const i of inputs) i.disabled = true;
      }
    };
    const fill = (s: MqttSettingsInfo) => {
      const f: MqttForm = mqttFormFrom(s);
      host.value = f.host;
      port.value = f.port;
      user.value = f.username;
      pass.value = "";
      pass.placeholder = t(s.has_password ? "Keep stored password" : "No password stored");
      clear.checked = false;
      prefix.value = f.prefix;
      tls.checked = f.tls;
    };
    let restored = false;
    const stage = (p: Profile) => {
      if (host.disabled) return;
      restored = true;
      host.value = p.mqtt.host;
      port.value = p.mqtt.port;
      user.value = p.mqtt.username;
      pass.value = "";
      clear.checked = false;
      prefix.value = p.mqtt.prefix;
      tls.checked = p.mqtt.tls;
    };
    let polls = 0;
    const poll = async () => {
      this.mqttPoll = null;
      try {
        const s = await api.mqttSettings(this.formsAbort.signal);
        paint(s);
        if (polls > 0 && !this.formsAbort.signal.aborted && !s.connected && polls < 10) {
          polls++;
          this.mqttPoll = window.setTimeout(poll, 1000);
        } else {
          polls = 0;
        }
      } catch {
        /* offline; the next visit retries */
      }
    };
    const load = async () => {
      try {
        const s = await api.mqttSettings(this.formsAbort.signal);
        if (!s.available && !s.configured) return; // no sungrow_mqtt at all
        card.hidden = false;
        fill(s);
        paint(s);
        if (pendingRestore && restoreOpen.has("mqtt")) {
          stage(pendingRestore);
          SettingsView.showResult(result, "Restored from a file, not saved yet. Please check and save.");
        }
      } catch {
        /* keep hidden */
      }
    };
    save.addEventListener("click", async () => {
      const f: MqttForm = {
        host: host.value,
        port: port.value,
        username: user.value,
        password: pass.value,
        clearPassword: clear.checked,
        prefix: prefix.value,
        tls: tls.checked,
      };
      const problem = validateMqtt(f);
      if (restored && f.host && !f.password && !f.clearPassword) {
        SettingsView.showResult(result, "Re-enter the password or explicitly clear it for an imported broker.", false);
        return;
      }
      if (problem) {
        SettingsView.showResult(result, problem, false);
        return;
      }
      save.disabled = true;
      SettingsView.showResult(result, "Saving…");
      try {
        const r = await api.mqttSettingsSave(mqttPostFields(f));
        SettingsView.showResult(result, r);
        if (r.ok) {
          restored = false;
          restoreDone("mqtt");
          this.edited = false;
          pass.value = "";
          clear.checked = false;
          polls = 1; // watch the reconnect for ~10 s
          if (this.mqttPoll !== null) window.clearTimeout(this.mqttPoll);
          this.mqttPoll = window.setTimeout(poll, 1000);
        }
      } catch (err) {
        SettingsView.showResult(result, (err as Error).message, false);
      }
      save.disabled = false;
    });
    void load();
    return card;
  }

  // iSolarCloud identity: the firmware version the dongle reports, where it came from, and the
  // override (a stock version string) or the two quick actions.
  private cloudCard(): HTMLElement {
    const value = el("span", { class: "settings-value" }, ["…"]);
    const detected = el("span", { class: "settings-value" }, ["—"]);
    const result = el("span", { class: "settings-desc muted" }, []);
    const override = this.input("text", { maxlength: "39", placeholder: "WINET-SV300.001.03.P024", autocomplete: "off" });
    let staged = false;
    const useDetected = el("button", { class: "btn", type: "button" }, ["Use found version"]) as HTMLButtonElement;
    const useDefault = el("button", { class: "btn", type: "button" }, ["Use default"]) as HTMLButtonElement;
    const set = el("button", { class: "btn primary", type: "button" }, ["Apply"]) as HTMLButtonElement;
    const card = el("section", { class: "panel", hidden: true }, [
      el("h2", {}, ["Reported software version"]),
      el("p", { class: "muted" }, [
        "Sungrow is told this version, so the system looks unchanged there. Normally there is nothing to do here.",
      ]),
      el("div", { class: "settings-grid" }, [
        el("div", { class: "settings-row" }, [
          el("div", { class: "settings-label" }, [el("span", { class: "settings-name" }, ["Reported version"])]),
          el("div", { class: "settings-control" }, [value]),
        ]),
        el("div", { class: "settings-row" }, [
          el("div", { class: "settings-label" }, [el("span", { class: "settings-name" }, ["Found in the Sungrow original"])]),
          el("div", { class: "settings-control" }, [detected, useDetected, useDefault]),
        ]),
        this.formRow("Own version", override, "Like WINET-SV300.001.03.P024. Leave empty to reset."),
        el("div", { class: "settings-row settings-actions" }, [result, set]),
      ]),
    ]);
    let info: CloudVersionInfo | null = null;
    const paint = (c: CloudVersionInfo) => {
      info = c;
      setText(value, cloudVersionText(c));
      setText(detected, c.detected || "none");
      const a = cloudVersionActions(c);
      useDetected.hidden = !a.useDetected;
      useDefault.hidden = !a.useDefault;
      useDefault.title = c.default ? c.default : "";
      if (!staged) override.value = c.override ?? "";
    };
    const load = async () => {
      try {
        const c = await api.cloudVersion(this.formsAbort.signal);
        if (!c.available) return;
        card.hidden = false;
        paint(c);
        if (pendingRestore && restoreOpen.has("cloud") && !staged) {
          staged = true;
          override.value = pendingRestore.override;
          SettingsView.showResult(result, "Restored from a file, not saved yet. Please check and save.");
        }
      } catch {
        /* keep hidden */
      }
    };
    const post = async (value_: string) => {
      const problem = validateCloudVersion(value_);
      if (problem) {
        SettingsView.showResult(result, problem, false);
        return;
      }
      set.disabled = useDetected.disabled = useDefault.disabled = true;
      try {
        const r = await api.cloudVersionSet(value_);
        if (r.ok) {
          staged = false;
          restoreDone("cloud");
          this.edited = false;
        }
        SettingsView.showResult(result, r.ok ? `Now reporting ${r.message}.` : verdictText(r), r.ok);
        await load();
      } catch (err) {
        SettingsView.showResult(result, (err as Error).message, false);
      }
      set.disabled = useDetected.disabled = useDefault.disabled = false;
    };
    set.addEventListener("click", () => void post(override.value.trim()));
    useDetected.addEventListener("click", () => {
      const v = info ? cloudVersionOverrideFor(info, "detected") : null;
      if (v !== null) void post(v);
    });
    useDefault.addEventListener("click", () => {
      const v = info ? cloudVersionOverrideFor(info, "default") : null;
      if (v !== null) void post(v);
    });
    void load();
    return card;
  }

  private diagStatusPoll: (() => Promise<void>) | null = null;

  private async sendDiag(result: HTMLElement): Promise<void> {
    const ok = await confirmDialog(
      "Send diagnostics",
      [
        el("p", {}, ["Report contents"]),
        el(
          "ul",
          {},
          DIAG_CONTENTS.map((c) => el("li", {}, [c])),
        ),
        el("p", { class: "muted" }, [DIAG_SCRUB_NOTE]),
      ],
      "Send",
    );
    if (!ok) return;
    result.className = "settings-desc muted";
    setText(result, "Sending…");
    try {
      const r = await api.diagSend();
      if (!r.ok) {
        result.className = "settings-desc err";
        setText(result, `Not sent: ${r.message}.`);
        return;
      }
    } catch (err) {
      result.className = "settings-desc err";
      setText(result, (err as Error).message);
      return;
    }
    if (this.diagPoll !== null) window.clearTimeout(this.diagPoll);
    this.diagPoll = window.setTimeout(() => void this.diagStatusPoll?.(), 1000);
  }

}

export const accessView = (): View => new SettingsView("access", "Access");
export const systemView = (registerProfiles: boolean): View => new SettingsView("system", "System", registerProfiles);
export const expertsView = (): View => new SettingsView("experts", "Experts");
