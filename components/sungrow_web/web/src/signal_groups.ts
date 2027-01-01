// Which topic a reading belongs to on the readings page. Pure, unit-tested.
export type Topic = "battery" | "solar" | "house" | "grid" | "energy" | "inverter" | "modules" | "charger";

export const TOPICS: { id: Topic; title: string }[] = [
  { id: "battery", title: "Battery" },
  { id: "solar", title: "Solar modules" },
  { id: "house", title: "House and backup" },
  { id: "grid", title: "Grid and meter" },
  { id: "energy", title: "Energy" },
  { id: "inverter", title: "Inverter" },
  { id: "modules", title: "Cells and modules" },
  { id: "charger", title: "Charger" },
];

export function topicOf(family: string | undefined, label: string, unit: string): Topic {
  if (family === "battery") return /^(Module|Cell|Pack|Faulted modules)/.test(label) ? "modules" : "battery";
  if (family === "meter") return "grid";
  if (family === "charger") return "charger";
  if (/^kWh|^MWh/.test(unit)) return "energy";
  if (/^(Battery|BMS)/.test(label)) return "battery";
  if (/^(MPPT|String|Total DC|PV)/.test(label)) return "solar";
  if (/^(Load|Backup|Daily self-consumption)/.test(label)) return "house";
  if (/^(Meter|Grid (freq|import|export)|Export|Phase|Line|L\d)/.test(label)) return "grid";
  return "inverter";
}

// What people look for first; everything else follows in the catalogue's order.
const FIRST: Partial<Record<Topic, string[]>> = {
  battery: ["Battery SOC", "Battery power", "Battery SOH", "Battery temperature", "Battery operating status", "Battery voltage", "Battery current"],
  solar: ["Total DC power", "MPPT total power"],
  house: ["Load power", "Backup power"],
  grid: ["Meter active power", "Grid import power", "Grid export power", "Grid frequency"],
  energy: ["Daily PV yield", "Daily yield", "Daily import energy", "Daily export energy", "Daily battery charge energy", "Daily battery discharge energy"],
  inverter: ["Active power", "Operating status", "Active faults", "First active fault", "Internal air temperature"],
};

/** Sort rank inside a topic: the listed readings first. */
export function rankOf(topic: Topic, label: string, priority: number): number {
  const i = FIRST[topic]?.indexOf(label) ?? -1;
  return i < 0 ? priority : i - 1000;
}
