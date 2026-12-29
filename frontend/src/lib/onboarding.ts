// The set-up checklist on /watchlist/: which steps apply, which are done, and
// whether it shows. No DOM here, so tests can run it directly.

export interface OnboardingState {
  /** An active Starter or Pro plan. */
  monitoringActive: boolean;
  /** Pro. Step 3 is left out on Starter, which has no API keys. */
  apiKeys: boolean;
  totalTools: number;
  webhookSaved: boolean;
  /** A test alert was accepted, as remembered by this browser. */
  testSent: boolean;
  /** Null until the key list has loaded. */
  activeKeys: number | null;
}

export type StepId = "tools" | "channel" | "key";
export interface Step {
  id: StepId;
  done: boolean;
}

export function onboardingSteps(s: OnboardingState): Step[] {
  const steps: Step[] = [
    { id: "tools", done: s.totalTools > 0 },
    { id: "channel", done: s.webhookSaved && s.testSent },
  ];
  if (s.apiKeys) steps.push({ id: "key", done: (s.activeKeys ?? 0) > 0 });
  return steps;
}

/**
 * Whether the checklist should open. A saved webhook is enough here, tested or not:
 * the test is only remembered per browser, and a customer who set up long ago on
 * another computer shouldn't be asked to start again.
 */
export function shouldOpen(s: OnboardingState, opts: { dismissed: boolean; fromCheckout: boolean }): boolean {
  if (!s.monitoringActive) return false;
  if (opts.fromCheckout) return true;
  if (opts.dismissed) return false;
  return s.totalTools === 0 || !s.webhookSaved || (s.apiKeys && s.activeKeys === 0);
}

// Kept per account by its first watchlist's id. No email, address or key is stored.
const KEY = "policypeek:onboarding:v1";
export interface Remembered {
  dismissed?: boolean;
  tested?: boolean;
}
type Store = Pick<Storage, "getItem" | "setItem">;

function readAll(store: Store): Record<string, Remembered> {
  try {
    const raw: unknown = JSON.parse(store.getItem(KEY) ?? "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, Remembered>) : {};
  } catch {
    return {};
  }
}
export function remembered(store: Store, account: number): Required<Remembered> {
  const all = readAll(store);
  const mine = Object.hasOwn(all, String(account)) ? all[String(account)] : null;
  return { dismissed: mine?.dismissed === true, tested: mine?.tested === true };
}
export function remember(store: Store, account: number, change: Remembered): void {
  try {
    store.setItem(KEY, JSON.stringify({ ...readAll(store), [account]: { ...remembered(store, account), ...change } }));
  } catch {
    // Storage is off or full: the checklist still works until the page is closed.
  }
}
