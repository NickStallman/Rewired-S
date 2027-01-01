// Building blocks shared by the pages: cards, rows, dialogs, the restart overlay.
import { OPEN_AFTER_S, secondsLeft } from "../open_after.js";
import { api } from "../api.js";
import { el, setText } from "../dom.js";

type Kids = (Node | string)[];

export function card(title: string, children: Kids, sub = "", attrs: Record<string, string | boolean> = {}): HTMLElement {
  return el("section", { ...attrs, class: `panel ${attrs.class ?? ""}` }, [
    ...(title ? [el("h2", {}, [title])] : []),
    ...(sub ? [el("p", { class: "muted" }, [sub])] : []),
    ...children,
  ]);
}

/** Name and explanation on the left, a control or value on the right. */
export function line(name: string, help: string | Node, right: Kids, attrs: Record<string, string | boolean> = {}): HTMLElement {
  return el("div", { ...attrs, class: `settings-row ${attrs.class ?? ""}` }, [
    el("div", { class: "settings-label" }, [
      el("span", { class: "settings-name" }, [name]),
      ...(help ? [el("span", { class: "settings-desc muted" }, [help])] : []),
    ]),
    el("div", { class: "settings-control" }, right),
  ]);
}

export function dot(text: string, tone: "ok" | "off" | "warn" | "bad"): HTMLElement {
  return el("span", { class: `state ${tone}` }, [text]);
}
export function setDot(node: HTMLElement, text: string, tone: "ok" | "off" | "warn" | "bad"): void {
  setText(node, text);
  if (node.className !== `state ${tone}`) node.className = `state ${tone}`;
}

/** Modal question; resolves true when confirmed. */
// `needs`: a checkbox in the body that has to be ticked before the OK button works.
export function confirmDialog(title: string, body: Kids, okLabel: string, danger = false, needs?: HTMLInputElement): Promise<boolean> {
  return new Promise((resolve) => {
    const dlg = el("dialog", { class: "confirm-dialog" }, []) as HTMLDialogElement;
    // Leaving the page (browser Back) answers an open question with no.
    const left = () => done(false);
    const done = (v: boolean) => {
      window.removeEventListener("hashchange", left);
      dlg.close();
      dlg.remove();
      resolve(v);
    };
    const okBtn = el("button", { class: `btn ${danger ? "danger" : "primary"}`, type: "button", onClick: () => done(true) }, [okLabel]) as HTMLButtonElement;
    if (needs) {
      okBtn.disabled = !needs.checked;
      needs.addEventListener("change", () => (okBtn.disabled = !needs.checked));
    }
    if (danger && !needs) {
      // A double click on the previous dialog must not answer this one.
      okBtn.disabled = true;
      window.setTimeout(() => (okBtn.disabled = false), 1000);
    }
    dlg.append(
      el("h2", {}, [title]),
      ...body.map((b) => (typeof b === "string" ? el("p", {}, [b]) : b)),
      el("div", { class: "dialog-actions" }, [
        el("button", { class: "btn", type: "button", onClick: () => done(false) }, ["Cancel"]),
        okBtn,
      ]),
    );
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      done(false);
    });
    window.addEventListener("hashchange", left);
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Button that puts a text on the clipboard and says so. */
export function copyButton(text: () => string): HTMLButtonElement {
  const btn = el("button", { class: "btn", type: "button", onClick: async () => {
    const value = text();
    let ok = false;
    if (value) {
      try {
        await navigator.clipboard.writeText(value); // only exists on https pages
        ok = true;
      } catch {
        // The stick is reached over http: select a hidden field and copy that.
        const area = el("textarea", { readonly: true, "aria-hidden": "true" }) as HTMLTextAreaElement;
        area.value = value;
        area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
        document.body.append(area);
        area.select();
        area.setSelectionRange(0, value.length);
        ok = document.execCommand("copy");
        area.remove();
        btn.focus();
      }
    }
    setText(btn, ok ? "Copied ✓" : value ? "Copying failed" : "Nothing to copy");
    window.setTimeout(() => setText(btn, "Copy"), 2000);
  } }, ["Copy"]) as HTMLButtonElement;
  return btn;
}

/** Offer a text as a file download. */
export function saveFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  el("a", { href: url, download: name }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const DOWN_WAIT_S = 25; // no restart seen after this long: say so
const GIVE_UP_S = 90;

/** Covers the page while the stick restarts and tells truthfully what happened. With `openUrl` the
 *  Sungrow original comes up instead of this page, and the browser moves there by itself. */
export async function restartOverlay(title: string, note = "", from?: string, start = Date.now(), openUrl = ""): Promise<void> {
  const step = el("p", { role: "status" }, ["Command accepted…"]);
  const bar = el("progress", { max: "20" }) as HTMLProgressElement;
  bar.value = 0;
  const head = el("h2", {}, [title]);
  const hint = el("p", { class: "muted" }, [openUrl ? "The Sungrow page then opens by itself." : "This page reconnects by itself."]);
  const extra = el("p", { class: "muted" }, [note]);
  const actions = el("div", { class: "dialog-actions", hidden: true }, [
    el("button", { class: "btn primary", type: "button", onClick: () => location.reload() }, ["OK"]),
  ]);
  const open = el("div", { class: "dialog-actions", hidden: true }, [
    el("button", { class: "btn", type: "button", onClick: () => location.assign(openUrl) }, ["Open now"]),
  ]);
  if (openUrl) bar.max = OPEN_AFTER_S;
  const dlg = el("dialog", { class: "confirm-dialog" }, [head, step, bar, hint, extra, open, actions]) as HTMLDialogElement;
  dlg.addEventListener("cancel", (e) => e.preventDefault());
  document.body.append(dlg);
  dlg.showModal();

  let down = false;
  let seen = 0;
  const finish = (h: string, s: string): void => {
    setText(head, h);
    setText(step, s);
    bar.hidden = hint.hidden = open.hidden = true;
    actions.hidden = false;
  };
  for (;;) {
    await new Promise((r) => window.setTimeout(r, 1000));
    const secs = Math.round((Date.now() - start) / 1000);
    bar.value = Math.min(bar.max - 1, secs);
    let uptime: number | null = null; // ms since boot; null = no answer
    const ctrl = new AbortController();
    const limit = window.setTimeout(() => ctrl.abort(), 2500);
    // Both questions at once: our own version is back for a few seconds only between two attempts.
    const https = openUrl
      ? fetch(openUrl, { mode: "no-cors", cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(2500) }).then(() => true, () => false)
      : Promise.resolve(false);
    try {
      uptime = (await api.signals(0, { keys: ["0x0002"] }, ctrl.signal)).now_ms;
    } catch {
      down = true;
    }
    window.clearTimeout(limit);
    if (uptime !== null && uptime < Date.now() - start) {
      // After a switch: `from` is the slot that ran before. The same one again means it fell back.
      if (from) {
        const slots = await api.bootSlot(AbortSignal.timeout(2500)).catch(() => null);
        const now = slots?.running?.label;
        if (now === from && slots?.retries) {
          // The stick switches again by itself in a few seconds: count from here.
          setText(step, `The Sungrow original did not start in time. The stick tries again by itself (${slots.retries} attempts left).`);
          open.hidden = true;
          start = Date.now();
          down = false;
          seen = 0;
          continue;
        }
        if (now === undefined && secs < GIVE_UP_S) continue;
        if (now === from)
          return finish("The previous version is running again", openUrl
            ? "The Sungrow original did not start this time. Nothing has changed, please try again."
            : "The new version did not start. Nothing else has changed.");
      }
      return finish("Back online", `The stick answers again after ${secs} seconds.`);
    }
    if (uptime !== null) down = false;
    if (down && openUrl) {
      open.hidden = false;
      seen = (await https) ? seen + 1 : 0;
      const left = secondsLeft(Math.round((Date.now() - start) / 1000), seen);
      setText(step, `The Sungrow original is starting. Its page opens in ${left} seconds.`);
      if (left === 0) return location.assign(openUrl);
      continue;
    }
    if (down) setText(step, "The stick is booting…");
    else if (secs > DOWN_WAIT_S) return finish("No restart noticed", "The stick answered all the time. Please try again.");
    if (secs > GIVE_UP_S)
      return finish("The stick does not answer yet", `No answer for ${secs} seconds. Please check power and network, then reload this page.`);
  }
}
