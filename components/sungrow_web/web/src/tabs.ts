// Tabs inside a page. The address keeps the open tab (#/<view>/<tab>), so a reload, a bookmark and
// the back button work. All panels stay in the page and are only shown or hidden, so edits survive.
import { el } from "./dom.js";

export interface TabDef {
  id: string;
  label: string;
}

/** Row of links; the current one is marked. */
export function tabStrip(defs: { href: string; id: string; label: string }[], name: string): HTMLElement {
  return el("nav", { class: "tabs", "aria-label": name }, defs.map((d) => el("a", { href: d.href, "data-tab": d.id }, [d.label])));
}

export function markTab(strip: HTMLElement, id: string): void {
  for (const a of strip.querySelectorAll<HTMLElement>("[data-tab]")) {
    if (a.dataset.tab !== id) a.removeAttribute("aria-current");
    else if (!a.hasAttribute("aria-current")) {
      a.setAttribute("aria-current", "page");
      // Bring it into view inside the strip only; the page itself must not move.
      strip.scrollLeft = a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2;
    }
  }
}

export class Tabs {
  readonly strip: HTMLElement;
  readonly body: HTMLElement;
  active: string;
  private panels = new Map<string, HTMLElement>();
  private off = new Set<string>();

  constructor(
    private view: string,
    private defs: TabDef[],
    private onShow: (id: string) => void = () => {},
  ) {
    this.strip = tabStrip(defs.map((d) => ({ ...d, href: `#/${view}/${d.id}` })), "Parts of this page");
    this.body = el("div", {}, defs.map((d) => {
      const p = el("div", { hidden: true }, []);
      this.panels.set(d.id, p);
      return p;
    }));
    this.active = defs[0].id;
  }

  panel(id: string): HTMLElement {
    return this.panels.get(id)!;
  }

  /** Shows the tab named in the address, or the first one that has something to show. */
  select(id?: string): void {
    const usable = this.defs.filter((d) => !this.off.has(d.id));
    const next = this.defs.find((d) => d.id === id)?.id ?? usable[0]?.id ?? this.defs[0].id;
    this.active = next;
    for (const [k, p] of this.panels) p.hidden = k !== next;
    markTab(this.strip, next);
    this.onShow(next);
  }

  /** Hides a tab that has nothing to show on this system. */
  offer(id: string, on: boolean): void {
    if (this.off.has(id) === !on) return;
    if (on) this.off.delete(id);
    else this.off.add(id);
    this.strip.querySelector<HTMLElement>(`[data-tab="${id}"]`)!.hidden = !on;
  }

  /** Opens a tab from the code and keeps the address in step. */
  go(id: string): void {
    if (this.active !== id) location.hash = `#/${this.view}/${id}`;
  }
}
