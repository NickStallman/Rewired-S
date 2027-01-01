import { ControlRow } from "./views/devices.js";
import { writeDefsForProfile } from "./meta.js";

interface Assert {
  strictEqual(actual: unknown, expected: unknown, message?: string): void;
  ok(value: unknown, message?: string): void;
}
declare const process: { getBuiltinModule(id: string): unknown };
const test = process.getBuiltinModule("node:test") as (name: string, fn: () => void | Promise<void>) => void;
const assert = process.getBuiltinModule("node:assert/strict") as Assert;

class FakeElement {
  children: FakeElement[] = [];
  textContent = "";
  className = "";
  value = "";
  disabled = false;
  classList = { toggle: (_name: string, _force?: boolean) => undefined };
  private listeners = new Map<string, EventListener>();
  constructor(readonly tagName: string) {}
  append(...items: (FakeElement | string)[]): void {
    for (const item of items) {
      if (typeof item === "string") this.textContent += item;
      else this.children.push(item);
    }
  }
  setAttribute(_name: string, _value: string): void {}
  addEventListener(name: string, cb: EventListener): void { this.listeners.set(name, cb); }
  click(): void { this.listeners.get("click")?.({} as Event); }
  querySelector(selector: string): FakeElement | null {
    if (selector.startsWith(".")) {
      if (this.className.split(/\s+/).includes(selector.slice(1))) return this;
      for (const child of this.children) {
        const found = child.querySelector(selector);
        if (found) return found;
      }
    }
    return null;
  }
}
class FakeInput extends FakeElement {}
class FakeSelect extends FakeElement {}
class FakeButton extends FakeElement {}

test("control displays the scaled API read-back and writes its unchanged engineering value", async () => {
  Object.assign(globalThis, {
    HTMLElement: FakeElement,
    HTMLInputElement: FakeInput,
    HTMLSelectElement: FakeSelect,
    HTMLButtonElement: FakeButton,
    document: {
      activeElement: null,
      createElement: (tag: string) => {
        if (tag === "input") return new FakeInput(tag);
        if (tag === "select") return new FakeSelect(tag);
        if (tag === "button") return new FakeButton(tag);
        return new FakeElement(tag);
      },
    },
  });
  const def = writeDefsForProfile("hybrid").find((item) => item.key === "min_soc");
  if (!def) throw new Error("hybrid min_soc control missing");
  let written: number | null = null;
  const row = new ControlRow(def, async (_definition, raw) => { written = raw; });

  row.update(5);
  assert.strictEqual(row.root.querySelector(".ctrl-current")?.textContent, "now: 5 %");
  const input = row.root.querySelector(".ctrl-input") as HTMLInputElement | null;
  if (!input) throw new Error("control input missing");
  assert.strictEqual(input.value, "5");
  (row.root.querySelector(".btn") as HTMLButtonElement | null)?.click();
  await Promise.resolve();
  assert.strictEqual(written, 50);
});
