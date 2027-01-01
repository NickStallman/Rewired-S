// Sorts the protection settings by what they are about. Pure, unit-tested.
const RULES: [string, RegExp][] = [
  ["Country and basics", /^(Country|Protection level|Grid (standard|type|code)|DRM|Company)/i],
  ["Reconnecting", /(recovery|reconnect|connection (testing|frequency|voltage)|testing before connection|soft.?start)/i],
  ["Voltage limits", /(over|under)voltage.*(level|protection|trip)|10-min/i],
  ["Frequency limits", /(over|under)frequency.*(level|protection|trip)/i],
  ["Reactive power", /^(QU?_|QU_|QP_|PF\b)|reactive|power factor/i],
  ["Power and voltage", /^(OPU_|P\d Ref|Inflection point voltage)|HV derating|at grid overvoltage|volt-watt/i],
  ["Power and frequency", /^(F\d|P\d)$|uprating|frequency.*derating|derating.*frequency/i],
  ["Power changes", /ramp|active power/i],
];

/** Group of a setting; one that fits nowhere keeps the last part of its stock category. */
export function settingGroup(label: string, category: readonly string[]): string {
  return RULES.find(([, re]) => re.test(label))?.[0] ?? category[category.length - 1] ?? "Other";
}

export function groupRank(name: string): number {
  const i = RULES.findIndex(([n]) => n === name);
  return i < 0 ? RULES.length : i;
}
