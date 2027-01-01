// What the readings page shows where. Pure data plus lookups, unit-tested. A source is
// "<family>:<label>" (family inverter when left out); of several the first with a value is shown.
// Whatever is not placed here appears under "Further readings" of its topic, so nothing is lost.
import type { Topic } from "./signal_groups.js";

export type Source = string[];
export interface Tiles {
  kind: "tiles";
  title: string;
  note?: string;
  cells: [string, Source][];
}
export interface Matrix {
  kind: "matrix";
  title: string;
  note?: string;
  cols: string[];
  rows: [string, Source[]][];
}
export type Section = Tiles | Matrix;

const PH = ["A", "B", "C"];
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export const LAYOUT: Record<Exclude<Topic, "charger">, Section[]> = {
  battery: [
    {
      kind: "tiles", title: "Battery now", cells: [
        ["State of charge", ["Battery SOC", "battery:Battery SOC"]],
        ["Battery power", ["Battery power", "Battery power (SH map)"]],
        ["Health", ["battery:Battery SOH", "Battery SOH"]],
        ["Temperature", ["battery:Battery temperature", "Battery temperature"]],
        ["State", ["battery:Battery operating status"]],
        ["Charge cycles", ["battery:Cycle count"]],
      ],
    },
    {
      kind: "matrix", title: "Two measuring points", note: "Battery and inverter measure separately. Small differences are normal.",
      cols: ["From the battery", "From the inverter"], rows: [
        ["State of charge", [["battery:Battery SOC"], ["Battery SOC"]]],
        ["Health", [["battery:Battery SOH"], ["Battery SOH"]]],
        ["Voltage", [["battery:Battery voltage"], ["Battery voltage"]]],
        ["Current", [["battery:Battery current"], ["Battery current"]]],
        ["Temperature", [["battery:Battery temperature"], ["Battery temperature"]]],
        ["Charged in total", [["battery:Total battery charge"], ["Total battery charge energy"]]],
        ["Discharged in total", [["battery:Total battery discharge (BMS)"], ["Total battery discharge energy"]]],
      ],
    },
  ],
  solar: [
    { kind: "tiles", title: "Solar power now", cells: [["All modules", ["Total DC power"]], ["All inputs", ["MPPT total power"]]] },
    {
      kind: "matrix", title: "Inputs of the inverter", cols: ["Power", "Voltage", "Current"],
      rows: range(20).map((n) => [`Input ${n}`, [[`MPPT${n} Power`], [`MPPT${n} Voltage`], [`MPPT${n} Current`]]]),
    },
    {
      kind: "matrix", title: "Module strings", cols: ["Voltage", "Current"],
      rows: range(40).map((n) => [`String ${n}`, [[`String ${n} voltage`], [`String ${n} current`]]]),
    },
  ],
  house: [
    {
      kind: "tiles", title: "House now", cells: [
        ["Consumption", ["Load power", "Load power (SG map)"]],
        ["Self-consumption today", ["Daily self-consumption rate"]],
      ],
    },
    {
      kind: "matrix", title: "House at the backup port", cols: ["Power", "Voltage", "Current"],
      note: "The house is permanently connected to the backup port of the inverter. Values here are the normal supply and do not mean a power cut.",
      rows: [
        ...PH.map((p, i): [string, Source[]] => [`Phase L${i + 1}`, [[`Backup phase ${p} power`], [`Backup phase ${p} voltage`], [`Backup phase ${p} current`]]]),
        ["Together", [["Backup power"], [], []]],
      ],
    },
    { kind: "tiles", title: "", cells: [["Frequency at the backup port", ["Backup frequency"]]] },
  ],
  grid: [
    {
      kind: "tiles", title: "Grid now", cells: [
        ["Grid import", ["Grid import power"]],
        ["Grid export", ["Grid export power"]],
        ["Grid frequency", ["Grid frequency (SG map, 0.01 Hz)", "Grid frequency", "Grid frequency (public map)"]],
      ],
    },
    {
      kind: "matrix", title: "Measured by the smart meter", cols: ["Power", "Voltage", "Current"],
      note: "The meter sits at the grid connection. A minus sign means feeding into the grid.",
      rows: [
        ...PH.map((p, i): [string, Source[]] => [`Phase L${i + 1}`, [
          [`Meter phase ${p} active power`, `Meter phase ${p} active power (SG map)`, `meter:Phase ${p} active power`],
          [`Meter phase ${p} voltage`, `meter:Phase ${p} voltage`],
          [`Meter phase ${p} current`, `meter:Phase ${p} current`],
        ]]),
        ["Together", [["Meter active power", "Meter active power (SG map)", "meter:Active power"], [], []]],
      ],
    },
    {
      kind: "tiles", title: "", cells: [
        ["Meter reading, import", ["meter:Forward active energy (import)"]],
        ["Meter reading, export", ["meter:Reverse active energy (export)"]],
        ["Frequency at the meter", ["Meter grid frequency", "meter:Grid frequency"]],
      ],
    },
    {
      kind: "matrix", title: "Measured by the inverter", cols: ["Voltage", "Current", "Voltage to ground"],
      note: "At the inverter's own grid terminal.",
      rows: PH.map((p, i): [string, Source[]] => [`Phase L${i + 1}`, [[`Phase ${p} voltage`], [`Phase ${p} current`], [`L${i + 1}-to-ground voltage`]]]),
    },
  ],
  energy: [
    {
      kind: "matrix", title: "Energy", cols: ["Today", "Total"], rows: [
        ["Solar yield", [["Daily PV yield", "Daily yield"], ["Total PV yield", "Total yield"]]],
        ["Used directly in the house", [["Daily direct energy consumption", "Daily direct energy consumption (SH map)", "Daily direct energy consumption (SG map)"], ["Total direct energy consumption", "Total direct energy consumption (SG map)"]]],
        ["Grid import", [["Daily import energy", "Daily import energy (public map)"], ["Total import energy", "Total import energy (SG map)"]]],
        ["Grid export", [["Daily export energy", "Daily export energy (SH map)", "Daily export energy (SG map)"], ["Total export energy", "Total export energy (SG map)"]]],
        ["Solar power exported", [["Daily PV export energy"], ["Total PV export energy"]]],
        ["Battery charged", [["Daily battery charge energy"], ["Total battery charge energy"]]],
        ["Battery charged from the sun", [["Daily battery charge from PV"], ["Total battery charge from PV"]]],
        ["Battery discharged", [["Daily battery discharge energy"], ["Total battery discharge energy"]]],
        ["Delivered by the inverter", [["Daily AC output energy"], ["Total AC output energy"]]],
        ["Taken in by the inverter", [["Daily AC input energy"], ["Total AC input energy"]]],
      ],
    },
    { kind: "tiles", title: "Solar yield, longer periods", cells: [["This month", ["Monthly yield"]], ["This year", ["Yearly yield"]]] },
  ],
  inverter: [
    {
      kind: "tiles", title: "Inverter now", cells: [
        ["State", ["Operating status"]],
        ["Output power", ["Total active power"]],
        ["Temperature inside", ["Internal air temperature"]],
        ["Active faults", ["Active faults"]],
        ["Energy flow", ["Power flow"]],
        ["Reason for limiting", ["Power limitation reason"]],
      ],
    },
  ],
  modules: [
    {
      kind: "tiles", title: "Cells now", cells: [
        ["Highest cell voltage", ["battery:Cell voltage max"]],
        ["Lowest cell voltage", ["battery:Cell voltage min"]],
        ["Difference", ["battery:Cell voltage spread"]],
        ["Highest module temperature", ["battery:Module temperature max"]],
        ["Lowest module temperature", ["battery:Module temperature min"]],
      ],
    },
    {
      kind: "matrix", title: "Where in the battery", cols: ["Module", "Cell"], rows: [
        ["Highest cell voltage", [["battery:Cell voltage max module"], ["battery:Cell voltage max cell"]]],
        ["Lowest cell voltage", [["battery:Cell voltage min module"], ["battery:Cell voltage min cell"]]],
        ["Highest module temperature", [["battery:Module temperature max module"], []]],
        ["Lowest module temperature", [["battery:Module temperature min module"], []]],
      ],
    },
  ],
};

/** Per-module rows of the cell table: label sources by column; the difference is calculated. */
export const MODULE_ROWS = range(8).map((n) => ({
  n,
  soc: `battery:Module ${n} SOC`,
  max: `battery:Module ${n} cell voltage max`,
  min: `battery:Module ${n} cell voltage min`,
}));

export const fullSource = (s: string): string => (/^(battery|meter):/.test(s) ? s : `inverter:${s}`);

/** Every source named in a topic's sections. */
export function placed(topic: keyof typeof LAYOUT): Set<string> {
  const out = new Set<string>();
  for (const s of LAYOUT[topic])
    for (const src of s.kind === "tiles" ? s.cells.map((c) => c[1]) : s.rows.flatMap((r) => r[1])) for (const x of src) out.add(fullSource(x));
  if (topic === "modules") for (const m of MODULE_ROWS) [m.soc, m.max, m.min].forEach((x) => out.add(x));
  return out;
}
