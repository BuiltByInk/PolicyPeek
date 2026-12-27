// The line in MonitorCta.astro that says which tools go along to /pricing/.
/** Pro's limit, the largest plan. tests/monitor-cta.test.mjs checks it against the backend. */
export const MAX_MONITORED = 75;

const count = (n: number) => `${n} ${n === 1 ? "tool" : "tools"}`;
const tooMany = (n: number) => (n > MAX_MONITORED ? ` The largest plan monitors up to ${MAX_MONITORED}.` : "");

/** `saved`: tools in the saved stack. `name`: the tool the page is about, if any, and whether it is saved already. */
export function monitorNote(saved: number, name?: string, inStack = false): string {
  if (!name) return saved ? `Your ${count(saved)} will be selected on the pricing page.${tooMany(saved)}` : "Add your tools first and they will be selected on the pricing page.";
  if (inStack) return `${name} is in your saved stack. ${saved > 1 ? `All ${count(saved)}` : "It"} will be selected on the pricing page.${tooMany(saved)}`;
  const next = saved + 1;
  return saved
    ? `This adds ${name} to the ${count(saved)} saved in this browser and selects all ${next} on the pricing page.${tooMany(next)}`
    : `This saves ${name} to your stack in this browser and selects it on the pricing page.`;
}
