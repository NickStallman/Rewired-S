import { api } from "../api.js";
import { el, setText } from "../dom.js";
import { lang, locale, t } from "../i18n.js";
import type { View } from "./types.js";
import { confirmDialog } from "./ui.js";

import { changes, parseEditor, validateFields, type Row, type Profile } from "../register_editor.js";
export interface Snapshot {
  profile: Profile;
  values: (number | null)[];
  generation: number;
  version: number;
  rollback: boolean;
  testing?: boolean;
}

export async function request<T>(signal: AbortSignal, payload?: object, query = ""): Promise<T> {
  const suffix = payload ? "?confirm=" + encodeURIComponent((await api.confirm(0, 65520)).token) : query;
  const res = await fetch("/api/profiles" + suffix, {
    signal, cache: "no-store",
    ...(payload && { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) }),
  });
  const result = await res.json();
  if (!res.ok || result.ok === false) throw new Error(result.error || result.message || "HTTP " + res.status);
  return result;
}

function readout(s: Snapshot, i: number): string {
  const row = s.profile.registers[i];
  const value = s.values[i];
  if (row.enabled === false) return "Deaktiviert";
  return value == null ? "—" : value.toLocaleString(locale(), {
    maximumFractionDigits: Number(row.precision ?? 1),
  }) + " " + (row.symbol || "");
}

export function profileDashboard(root: HTMLElement, signal: AbortSignal): void {
  const grid = el("div", { class: "dash-grid" });
  const section = el("div", { hidden: true }, [el("h2", { class: "between" }, [el("a", { href: "#/registers" }, ["Custom readings"])]), grid]);
  root.append(section);
  async function poll() {
    try {
      const s = await request<Snapshot>(signal);
      const cards = s.profile.registers.flatMap((r, i) => r.dashboard !== false && r.enabled !== false ? [
        el("div", { class: "metric" }, [
          el("span", { class: "metric-title", raw: true }, [String(r.name || r.id)]),
          el("span", { class: "metric-value" }, [readout(s, i)]),
          el("span", { class: "metric-sub" }, [s.testing ? "Test running" : r.id]),
        ]),
      ] : []);
      grid.replaceChildren(...(cards.length ? cards : [el("p", { class: "muted" }, ["More readings can be added under Experts, Custom readings."])]));
      section.hidden = false;
    } catch {
      if (!section.hidden) grid.replaceChildren(el("p", { class: "muted" }, ["Register profile not reachable."]));
    }
    if (!signal.aborted) timer = window.setTimeout(poll, 5000);
  }
  let timer = 0;
  signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
  void poll();
}

type Field = [string, string, string?];
const fields: Field[] = [
  ["id", "Sensor-ID"], ["name", "Anzeigename"], ["device", "Gerät"], ["symbol", "Einheit"],
  ["enabled", "Aktiv", "check"], ["dashboard", "Übersicht", "check"],
  ["unit", "RTU-Adresse", "1 200"], ["fc", "Funktion", "3 4"], ["address", "Registeradresse", "number"],
  ["type", "Datentyp", "u16 i16 u32 i32 f32 u64 i64 f64"], ["order", "Bytefolge", "abcd cdab badc dcba"],
  ["interval", "Intervall (s)", "number"], ["mask", "Bitmaske", "number"], ["shift", "Rechtsverschiebung", "number"],
  ["scale", "Faktor", "number"], ["offset", "Offset", "number"], ["min", "Minimum", "number"], ["max", "Maximum", "number"],
  ["invalid", "Ungültige Rohwerte (Komma)"], ["precision", "Nachkommastellen", "number"], ["alias", "TCP-Alias", "number"],
  ["mqtt", "MQTT", "check"], ["class", "Geräteklasse"], ["state_class", "Zustandsklasse"],
  ["formula", "Berechnung aus vorherigen IDs (+ − * / min max)"],
];

const HELP_TEXT = {
  de: [
    "Für Messwerte RTU-Adresse und Register angeben. Für berechnete Sensoren eine Formel mit vorherigen IDs eintragen.",
    "„60 s testen“ fragt den Entwurf 60 Sekunden lang ab und kehrt dann selbst zurück. MQTT und TCP nutzen bis zum Speichern das gespeicherte Profil. Vor dem Verlassen den Entwurf speichern oder exportieren.",
    "Standardwerte sind RTU 1, FC 4, u16, abcd, Faktor 1, 10 Sekunden Intervall und eine Nachkommastelle.",
    "Standards (std_) behalten ID, RTU-Adresse, Funktion und Einheit. Für freie Änderungen duplizieren. Entfernen stellt den Standard nach dem Speichern wieder her.",
    "„Übersicht“ steuert nur die Zusatzkarte. Bestehende MQTT-, ESPHome-, Cloud- und TCP-Werte bleiben unverändert. Eigene MQTT-Ausgaben und TCP-Aliasse separat prüfen.",
    "abcd übernimmt die Reihenfolge. cdab kehrt die Reihenfolge aller 16-Bit-Wörter um, badc vertauscht die Bytes in jedem Wort und dcba kombiniert beides.",
    "TCP-Aliasse auf Unit 1 mit demselben Funktionscode lesen, beide Register zusammen. Die Firmware rundet den Messwert auf eine vorzeichenbehaftete 32-Bit-Ganzzahl (i32) und liefert das niederwertige Wort zuerst. Ungültige Werte oder Teilabfragen ergeben einen Lesefehler.",
  ],
  en: [
    "For a reading, enter the RTU address and the register. For a calculated value, enter a formula with earlier IDs.",
    "“Test for 60 s” reads the draft for 60 seconds and then returns by itself. MQTT and TCP keep using the stored profile until you save. Save or export the draft before leaving.",
    "Defaults are RTU 1, FC 4, u16, abcd, factor 1, an interval of 10 seconds and one decimal.",
    "Standards (std_) keep their ID, RTU address, function and unit. Duplicate one to change it freely. Removing restores the standard after saving.",
    "“Overview” only controls the extra card. Existing MQTT, ESPHome, cloud and TCP values stay as they are. Check your own MQTT outputs and TCP aliases separately.",
    "abcd keeps the order. cdab reverses the order of all 16-bit words, badc swaps the bytes in each word and dcba combines both.",
    "Read TCP aliases on unit 1 with the same function code, both registers together. The firmware rounds the reading to a signed 32-bit integer (i32) and returns the low word first. Invalid values or partial reads give a read error.",
  ],
};

function button(title: string, onClick: () => unknown) {
  return el("button", { class: "btn", type: "button", onClick }, [title]);
}

export function validate(p: Profile) {
  if (p?.version !== 1 || !Array.isArray(p.registers) || p.registers.length > 32)
    throw new Error("Profilversion 1 mit bis zu 32 Einträgen erwartet.");
  if (Object.keys(p).some(k => k !== "version" && k !== "registers")) throw new Error("Unbekanntes Profilfeld.");
  const ids = new Set<string>(), aliases = new Set<string>();
  for (const row of p.registers) {
    if (typeof row?.id !== "string" || !/^[a-z][a-z0-9_]{0,39}$/.test(row.id) || ids.has(row.id))
      throw new Error("Jeder Sensor braucht eine eindeutige ID mit Kleinbuchstaben, Ziffern oder Unterstrichen (1–40 Zeichen, zuerst ein Buchstabe).");

    for (const [k, title, kind] of fields) {
      const v = row[k];
      if (v === undefined) continue;
      if (k === "invalid") {
        if (Array.isArray(v) && v.length <= 8 && v.every(x => Number.isSafeInteger(x) && x >= 0)) continue;
        throw new Error("Bis zu acht Rohwerte als nichtnegative Ganzzahlen eingeben.");
      }
      const numeric = kind === "number" || k === "unit" || k === "fc";
      if ((k === "precision" && (!Number.isInteger(v) || Number(v) < 0 || Number(v) > 6)) ||
          (k === "interval" && (!Number.isInteger(v) || Number(v) < 2 || Number(v) > 86400)) ||
          (numeric ? !Number.isFinite(v) : typeof v !== (kind === "check" ? "boolean" : "string")) ||
          (kind?.includes(" ") && !kind.split(" ").includes(String(v))))
        throw new Error(row.id + " · Ungültiges Feld „" + title + "“");
    }
    validateFields(row, ids, aliases);
    ids.add(row.id);
  }
  if (new TextEncoder().encode(JSON.stringify(p)).length > 12000) throw new Error("Profil größer als 12.000 Byte.");
}

export class RegisterView implements View {
  readonly id = "registers";
  readonly label = "Custom readings and calculated values";
  readonly navHidden = true;
  readonly navParent = "experts";
  private controller?: AbortController;

  private isDirty = () => false;
  destroy() { this.controller?.abort(); this.isDirty = () => false; }
  unsaved() { return this.isDirty(); }

  render(root: HTMLElement) {
    this.controller = new AbortController();
    const { signal } = this.controller;
    let active: Snapshot | undefined;
    let draft: Profile = { version: 1, registers: [] };
    let dirty = false;
    let busy = false;
    this.isDirty = () => dirty;
    let sequence = 0;
    const status = el("p", { role: "status" }, ["Lade Registerprofil…"]);
    const feedback = el("p", { role: "alert" });
    const panel = el("fieldset", { class: "reg-panel", disabled: true });
    const rows = el("div");
    const save = button("Profil speichern", () => void submit("save"));
    save.classList.add("primary");
    let base: Profile | undefined;
    let conflict = false;
    let editing = false;
    let invalid = false;
    const editor = el("textarea", { class: "reg-json", rows: 14, spellcheck: false, "aria-label": "Registerprofil als JSON" });
    const check = el("p", { role: "status" });
    const diff = el("pre", { class: "reg-diff" });
    const controls = el("fieldset", { class: "reg-panel" });
    const test = button("60 s testen", () => void submit("test"));
    const historyList = el("div", { class: "console-bar" });
    const catalogList = el("div", { class: "console-bar" });
    const past = el("div");
    const fmt = (p: Profile) => JSON.stringify(p, null, 2);
    const preview = (p: Profile) => base ? changes(base, p).join("\n") || t("Keine Änderungen.") : t("Gespeichertes Profil nicht verfügbar.");
    function checkDefaults(p: Profile) {
      for (const r of p.registers) {
        if (!r.id.startsWith("std_")) continue;
        const ref = catalog?.find(x => x.id === r.id);
        if ((r.fc ?? 4) !== 4 || r.formula || (catalog && (!ref ||
          (r.unit ?? 1) !== (ref.unit ?? 1) || (r.symbol ?? "") !== (ref.symbol ?? ""))))
          throw new Error(r.id + " · Reservierte ID, RTU-Adresse, Einheit, FC oder Formel prüfen.");
      }
    }
    function sync(fromEditor = false) {
      if (!fromEditor && !editing) editor.value = fmt(draft);
      try {
        if (fromEditor) {
          const candidate = parseEditor(editor.value);
          validate(candidate);
          checkDefaults(candidate);
          draft = candidate;
        } else { validate(draft); checkDefaults(draft); }
        invalid = false;
        setText(check, "Profil formal gültig · endgültige Prüfung auf dem Gerät");
      } catch (e) {
        invalid = true;
        setText(check, String(e));
      }
      check.classList.toggle("reg-error", invalid);
      setText(diff, invalid ? "Bitte zuerst die Eingaben korrigieren." : preview(draft));
      save.disabled = test.disabled = invalid || conflict || !base;
      controls.disabled = editing && invalid;
    }
    editor.oninput = () => {
      editing = dirty = true;
      sync(true);
      if (!invalid) draw();
      show();
    };
    async function replace(p: Profile) {
      if (busy || (dirty && !(await confirmDialog("Aktuellen Entwurf ersetzen?", [], "Ersetzen")))) return;
      editing = false;
      dirty = true;
      draft = JSON.parse(fmt(p));
      draw();
    }
    const versionProfile = async (version: number) => {
      if (!version) return { version: 1 as const, registers: [] };
      const { profile } = await request<{profile: Profile}>(signal, undefined, "?version=" + version);
      validate(profile);
      return profile;
    };
    async function history() {
      historyList.replaceChildren(t("Lade Verlauf…"));
      past.replaceChildren();
      try {
        const { versions } = await request<{versions: {version: number; count: number; active: boolean}[]}>(signal, undefined, "?history=1");
        historyList.replaceChildren(...versions.map(v => button("V" + v.version + " · " + v.count + (v.active ? " · " + t("Active") : ""), async () => {
          const target = el("div", {}, ["Lade Version…"]);
          past.replaceChildren(target);
          try {
            const p = await versionProfile(v.version);
            target.replaceChildren(el("strong", {}, ["Version " + v.version + " gegenüber dem gespeicherten Profil"]),
              el("pre", { class: "reg-diff" }, [preview(p)]),
              el("details", {}, [el("summary", {}, ["JSON anzeigen"]), el("pre", { class: "reg-diff" }, [fmt(p)])]),
              button("Als Entwurf laden", () => void replace(p)));
          } catch (e) { setText(target, String(e)); }
        })));
        if (!versions.length) setText(historyList, "Noch keine Versionen gespeichert.");
      } catch (e) { setText(historyList, String(e)); }
    }
    let catalog: Row[] | undefined;
    async function choose() {
      catalogList.replaceChildren(t("Lade Standards…"));
      try {
        catalog = (await request<{ registers: Row[] }>(signal, undefined, "?catalog=1")).registers;
        const select = el("select", { "aria-label": "Standardsensor" }, catalog.map(r =>
          el("option", { value: r.id }, [String(r.name || r.id) + " · " + r.id])));
        catalogList.replaceChildren(select, button("Standard bearbeiten", () => {
          const row = catalog?.find(r => r.id === select.value);
          if (!row) return;
          const i = draft.registers.findIndex(r => r.id === row.id);
          if (i < 0) add({ ...row });
          else {
            const item = rows.children[i] as HTMLDetailsElement;
            item.open = true;
            item.scrollIntoView({ block: "nearest" });
          }
        }));
      } catch (e) { setText(catalogList, String(e)); }
    }
    const outputs: HTMLElement[] = [];
    function show() {
      if (!active) return;
      setText(status, [
        t("Saved") + " · V" + active.version, t(active.testing ? "Test running, returns by itself" : "In normal use"),
        draft.registers.length + " / 32", dirty ? t("Draft not saved") : "",
      ].filter(Boolean).join(" · "));
      if (conflict) setText(status, "Profil geändert. Entwurf exportieren und neu laden.");
      outputs.forEach((out, i) => {
        const s = active!;
        const j = s.profile.registers.findIndex(r => r.id === draft.registers[i].id);
        setText(out, j >= 0 && JSON.stringify(s.profile.registers[j]) === JSON.stringify(draft.registers[i])
          ? readout(s, j) : "Entwurf");
      });
    }
    function edit() { editing = false; dirty = true; sync(); show(); }
    function draw(open = -1) {
      rows.replaceChildren();
      outputs.length = 0;
      draft.registers.forEach((row, i) => {
        const title = el("strong", {}, [row.id || "Neue ID"]);
        const value = el("output");
        outputs.push(value);
        const form = el("div", { class: "reg-grid" });
        for (const [key, label, kind] of fields) {
          const v = row[key];
          const fixed = row.id.startsWith("std_") && ["id","symbol","fc","unit","formula"].includes(key);
          const input = kind?.includes(" ")
            ? el("select", {}, ["", ...kind.split(" ")].map(x => el("option", { value: x }, [x || "Default"])))
            : el("input", { type: kind === "check" ? "checkbox" : kind || "text", step: "any" });
          if (input instanceof HTMLInputElement && kind === "check") input.checked = Boolean(v ?? (key === "enabled" || key === "dashboard"));
          else input.value = String(v ?? "");
          input.disabled = fixed;
          input.oninput = () => {
            if (key === "id" && input.value.startsWith("std_")) { input.value = row.id; setText(feedback, "std_ ist für Standards reserviert."); return; }
            if (kind === "check") row[key] = (input as HTMLInputElement).checked;
            else if (!input.value && key !== "id") delete row[key];
            else if (key === "invalid") row[key] = input.value.split(",").map(Number);
            else row[key] = kind === "number" || key === "unit" || key === "fc" ? Number(input.value) : input.value;
            setText(title, row.id || "Neue ID");
            edit();
          };
          form.append(el("label", { class: key === "formula" ? "reg-wide" : "" }, [label, input]));
        }
        const actions = el("div", { class: "console-bar" }, [
          button("Duplizieren", () => {
            const stem = row.id.replace(/^std_/, "sensor_").slice(0, 31) || "sensor";
            let id = stem + "_kopie";
            for (let n = 2; draft.registers.some(r => r.id === id); n++) id = stem + "_kopie_" + n;
            const copy: Row = { ...row, id };
            delete copy.alias;
            add(copy, i + 1);
          }),
          button("Entfernen", async () => {
            if (!(await confirmDialog("Sensor „" + row.id + "“ aus dem Entwurf entfernen?", [], "Entfernen"))) return;
            editing = false;
            draft.registers.splice(i, 1);
            dirty = true;
            draw();
          }),
        ]);
        rows.append(el("details", { open: i === open }, [el("summary", {}, [value, title]), form, actions]));
      });
      sync();
      show();
    }
    function add(row: Row, index = draft.registers.length) {
      if (draft.registers.length >= 32) { setText(feedback, "Maximal 32 Sensoren."); return; }
      editing = false;
      draft.registers.splice(index, 0, row);
      dirty = true;
      draw(index);
      rows.children[index].scrollIntoView({ block: "nearest" });
    }

    async function refresh(reset = false, expected?: number) {
      const current = ++sequence;
      try {
        const s = await request<Snapshot>(signal);
        if (current !== sequence || signal.aborted) return;
        if (expected !== undefined && s.generation !== expected) {
          conflict = true;
          sync(editing);
          show();
          return;
        }
        const changed = !active || active.generation !== s.generation || active.testing !== s.testing;
        if (!reset && active?.testing && !s.testing && changed && s.generation === active.generation + 1 && active.version === s.version) {
          active = s;
          dirty = true;
          base = s.profile;
          sync(editing);
          show();
          return;
        }
        if (!reset && (dirty || active?.testing) && changed) {
          conflict = true;
          sync(editing);
          outputs.forEach(o => o.textContent = "—");
          setText(status, "Aktives Profil geändert. Entwurf exportieren und neu laden.");
          return;
        }
        if (changed || reset) {
          const saved = s.testing ? (base && active?.version === s.version ? base : await versionProfile(s.version)) : s.profile;
          if (current !== sequence || signal.aborted) return;
          if (!reset && dirty) return;
          active = s;
          base = saved;
          past.replaceChildren();
          historyList.replaceChildren();
          conflict = editing = false;
          dirty = !!s.testing;
          draft = JSON.parse(JSON.stringify(s.profile));
          draw();
        } else { active = s; show(); }
      } catch (e) {
        if (current === sequence) {
          setText(status, "Keine aktuellen Messwerte · " + e);
          outputs.forEach(o => o.textContent = "—");
        }
      } finally { panel.disabled = !active || busy; }
    }
    async function submit(action: "save" | "test") {
      if (!active || busy || invalid || conflict || !base) return;
      try {
        validate(draft);
        if (action === "save" && draft.registers.some(r => r.alias !== undefined && r.enabled !== false)
            && !(await confirmDialog("TCP-Aliase ersetzen vorhandene Leseantworten. Adressen und Auswirkungen auf EVCC geprüft?", [], "Continue", true))) return;
        if (!(await confirmDialog(
          action === "test" ? "Gesamtes Profil 60 Sekunden testen?" : "Änderungen gegenüber V" + active.version + " geprüft und dauerhaft speichern?",
          action === "test" ? [] : [el("pre", { class: "reg-diff", raw: true }, [preview(draft)])],
          action === "test" ? "Test for 60 s" : "Save profile",
        ))) return;
        busy = panel.disabled = true;
        sequence++;
        if (!catalog && draft.registers.some(r => r.id.startsWith("std_"))) {
          catalog = (await request<{ registers: Row[] }>(signal, undefined, "?catalog=1")).registers;
          checkDefaults(draft);
        }
        await request(signal, { action, generation: active.generation, profile: draft });
        setText(feedback, action === "test" ? "Test gestartet." : "Profil übernommen.");
        await refresh(true, active.generation + 1);
      } catch (e) { setText(feedback, String(e)); }
      finally { busy = panel.disabled = false; }
    }
    const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
    file.onchange = async () => {
      const selected = file.files?.[0];
      if (!selected) return;
      file.value = "";
      try {
        if (selected.size > 64000) throw new Error("Datei zu groß.");
        const data = JSON.parse(await selected.text());
        const profile = data?.schema === "rewired-s/s2/2" ? data.profile : data;
        validate(profile);
        void replace(profile);
      } catch (e) { setText(feedback, String(e)); }
    };
    controls.append(el("div", { class: "console-bar" }, [
      button("Standards auswählen", () => void choose()),
      button("Sensor hinzufügen", () => add({ id: "", unit: 1, fc: 4, type: "u16", order: "abcd", interval: 10, scale: 1 })),
      file, button("JSON importieren", () => file.click()),
      button("JSON exportieren", () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }));
        el("a", { href: url, download: "registerprofil.json" }).click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }),
      button("Neu laden", async () => { if (!dirty || await confirmDialog("Entwurf verwerfen?", [], "Discard")) { panel.disabled = busy = true; void refresh(true).finally(() => { panel.disabled = busy = false; }); } }),
    ]), catalogList, rows);
    controls.append(check, el("div", { class: "console-bar" }, [test, save]));
    panel.append(controls,
      el("details", {}, [el("summary", {}, ["Änderungen gegenüber dem gespeicherten Profil"]), diff]),
      el("details", {}, [el("summary", {}, ["Versionsverlauf"]), button("Versionen anzeigen", () => void history()), historyList, past]),
      el("details", {}, [el("summary", {}, ["JSON bearbeiten"]), editor,
        button("JSON formatieren", () => { if (!invalid) editor.value = fmt(draft); }),
        button("Letzten gültigen Stand anzeigen", () => { editing = false; sync(); })]),
      el("details", {}, [el("summary", {}, ["Hilfe zu Feldern, Bytefolge und TCP-Aliassen"]),
        ...HELP_TEXT[lang()].map((x) => el("p", {}, [x]))]));
    root.append(
      el("p", { class: "muted" }, ["Read more registers of the inverter here, or calculate a value from others. Changes only become active when you save."]),
      status, feedback, panel);
    let timer = 0;
    async function poll() {
      if (!busy) await refresh();
      if (!signal.aborted) timer = window.setTimeout(poll, 4000);
    }
    signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
    void poll();
  }
}
