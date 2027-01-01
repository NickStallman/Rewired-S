// View-only guard of the expert pages. While locked, every control inside `area` is dead except the
// ones marked data-free (searching, refreshing, copying). New controls are therefore locked by default.
// It protects against slips only; what may be written is decided on the stick.
import { el } from "./dom.js";
import { confirmDialog } from "./views/ui.js";

const CONTROL = "button, input, select, textarea, [contenteditable], [role=button]";
const EVENTS = ["click", "dblclick", "mousedown", "pointerdown", "touchstart", "keydown", "beforeinput", "input", "change", "paste", "drop", "dragover", "submit"];
const PASS_KEYS = new Set(["Tab", "Escape", "Shift"]);

export class Lock {
  readonly bar: HTMLElement;
  private text = el("span", { class: "state off" }, ["View only"]);
  private help = el("span", { class: "muted" }, ["Nothing can be changed here by accident."]);
  private btn = el("button", { class: "btn", type: "button", onClick: () => void this.toggle() }, ["Allow changes"]);
  private locked = true;
  private area = "";

  constructor(private root: HTMLElement) {
    this.bar = el("div", { class: "lockbar" }, [el("div", {}, [this.text, this.help]), this.btn]);
    for (const type of EVENTS) root.addEventListener(type, (e) => this.guard(e), { capture: true });
  }

  /** Every area starts locked; "" = nothing to lock here. */
  enter(area: string): void {
    this.area = area;
    this.bar.hidden = area === "";
    this.set(area !== "");
  }

  private set(locked: boolean): void {
    this.locked = locked;
    this.root.classList.toggle("locked", locked);
    this.bar.classList.toggle("open", !locked);
    this.text.replaceWith((this.text = el("span", { class: `state ${locked ? "off" : "warn"}` }, [locked ? "View only" : "Changes are allowed"])));
    this.help.replaceWith((this.help = el("span", { class: "muted" }, [locked ? "Nothing can be changed here by accident." : "Until you leave this page or lock it again."])));
    this.btn.replaceChildren(el("span", {}, [locked ? "Allow changes" : "Lock again"]));
  }

  private async toggle(): Promise<void> {
    if (!this.locked) return this.set(true);
    const area = this.area;
    const ok = await confirmDialog("Allow changes on this page?", [
      "Fields and buttons on this page then work. Wrong values can disturb the inverter or the readings.",
      "This applies only here and ends when you leave the page.",
    ], "Allow changes");
    if (ok && area === this.area) this.set(false);
  }

  private guard(e: Event): void {
    if (!this.locked) return;
    const target = e.target instanceof Element ? e.target : null;
    const hit = target?.closest(CONTROL) ?? (target?.closest("label") as HTMLLabelElement | null)?.control ?? null;
    if (e.type !== "submit" && (!hit || hit.closest("[data-free]"))) return;
    if (e instanceof KeyboardEvent && (PASS_KEYS.has(e.key) || ((e.ctrlKey || e.metaKey) && ["c", "a"].includes(e.key.toLowerCase())))) return;
    e.stopImmediatePropagation();
    if (e.cancelable && e.type !== "touchstart" && e.type !== "pointerdown") e.preventDefault();
    if (e.type === "click") {
      this.bar.classList.remove("nudge");
      void this.bar.offsetWidth; // restart the animation
      this.bar.classList.add("nudge");
    }
  }
}
