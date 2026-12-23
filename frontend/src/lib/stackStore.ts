export const STACK_STORAGE_KEY = "policypeek:stack:v1";
export const STACK_EVENT = "policypeek:stack-changed";

function normalize(domain: string): string {
  return domain.trim().toLowerCase().replace(/^www\./, "");
}

export function getStack(): string[] {
  try {
    const raw = localStorage.getItem(STACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((d): d is string => typeof d === "string" && d.trim().length > 0).map(normalize))].sort();
  } catch {
    return [];
  }
}

export function setStack(domains: string[]): string[] {
  const next = [...new Set(domains.filter((d) => typeof d === "string" && d.trim().length > 0).map(normalize))].sort();
  try {
    localStorage.setItem(STACK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private-mode restrictions.
  }
  window.dispatchEvent(new CustomEvent(STACK_EVENT, { detail: { domains: next } }));
  return next;
}

export function hasInStack(domain: string): boolean {
  const target = normalize(domain);
  return getStack().includes(target);
}

export function toggleInStack(domain: string): { added: boolean; domains: string[] } {
  const target = normalize(domain);
  const current = getStack();
  const exists = current.includes(target);
  const next = exists ? current.filter((d) => d !== target) : [...current, target];
  const saved = setStack(next);
  return { added: !exists, domains: saved };
}

export function clearStack(): string[] {
  return setStack([]);
}
