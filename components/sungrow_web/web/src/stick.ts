// The stick's own ESPHome entities (switches, buttons, sensors), read live from web_server's SSE
// stream /events. One instance per page; close() must run when the page is left.

export interface Entity {
  id: string; // "<domain>/<name>" as sent by ESPHome
  domain: string;
  name: string;
  state: string; // formatted display string
  on: boolean | null; // for switch/binary_sensor
}

export function parseState(data: Record<string, unknown>): Entity | null {
  const id = typeof data.id === "string" ? data.id : "";
  const slash = id.indexOf("/");
  if (slash < 0) return null;
  // web_server v3 ids are "<domain>/<name>". The domain/name fields are only sent on the first
  // (DETAIL_ALL) event, so derive them from the id and prefer the explicit fields when present.
  const domain = typeof data.domain === "string" && data.domain ? data.domain : id.slice(0, slash);
  const name = typeof data.name === "string" && data.name ? data.name : id.slice(slash + 1);
  let on: boolean | null = null;
  if (typeof data.value === "boolean") on = data.value;
  else if (data.state === "ON") on = true;
  else if (data.state === "OFF") on = false;
  let state = "";
  if (typeof data.state === "string") state = data.state;
  else if (data.value !== undefined && data.value !== null) state = String(data.value);
  return { id, domain, name, state, on };
}

export class Stick {
  readonly entities = new Map<string, Entity>();
  private source: EventSource | null = null;

  constructor(
    private onEntity: (e: Entity) => void,
    private onLink: (up: boolean) => void = () => {},
  ) {}

  open(): void {
    const src = new EventSource("/events");
    this.source = src;
    src.addEventListener("open", () => this.onLink(true));
    src.addEventListener("error", () => this.onLink(false));
    src.addEventListener("state", (e) => {
      try {
        const ent = parseState(JSON.parse((e as MessageEvent).data as string) as Record<string, unknown>);
        if (!ent) return;
        this.entities.set(ent.id, ent);
        this.onEntity(ent);
      } catch {
        /* ignore malformed event */
      }
    });
  }

  get(domain: string, name: string): Entity | undefined {
    return this.entities.get(`${domain}/${name}`);
  }

  close(): void {
    this.source?.close();
    this.source = null;
  }
}
