// Tiny DOM helpers so the app stays framework-free but readable.

import { t } from "./i18n.js";

type Attrs = Record<string, string | number | boolean | EventListener | undefined>;

/** Attributes that are read by people. */
const SPOKEN = new Set(["title", "placeholder", "aria-label"]);

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const say = attrs.raw ? (s: string) => s : t; // raw: text that must not be translated (logs, user data)
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || k === "raw") continue;
    if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    } else if (k === "class") {
      node.className = String(v);
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, SPOKEN.has(k) ? say(String(v)) : String(v));
    }
  }
  for (const c of children) node.append(typeof c === "string" ? say(c) : c);
  return node;
}

/** Replace a node's text when it changed, in the chosen language. */
export function setText(node: Element, s: string): void {
  const v = t(s);
  if (node.textContent !== v) node.textContent = v;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** An SVG element with its attributes set. */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

export function clear(node: Element): void {
  node.replaceChildren();
}

/** Escape nothing — textContent is used everywhere — but handy for building text nodes. */
export function text(s: string): Text {
  return document.createTextNode(s);
}
