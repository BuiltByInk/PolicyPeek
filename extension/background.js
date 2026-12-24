import { BADGE_COPY, iconPathsFor } from "./badgeCopy.js";
import { findEntry, loadCatalog, refreshCatalog } from "./catalog.js";
import { fromCatalog } from "./plans.js";
import { loadPolicy, markTab, violation } from "./policy.js";

const ALARM = "refresh-catalog";
const DAY_MINUTES = 24 * 60;

async function scheduleRefresh() {
  const { dailyUpdate = true } = await chrome.storage.local.get("dailyUpdate");
  if (!dailyUpdate) return chrome.alarms.clear(ALARM);
  if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { delayInMinutes: 5, periodInMinutes: DAY_MINUTES });
}
chrome.runtime.onInstalled.addListener(scheduleRefresh);
chrome.runtime.onStartup.addListener(scheduleRefresh);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.dailyUpdate) scheduleRefresh();
});
chrome.alarms.onAlarm.addListener((alarm) => {
  // Offline is fine: the bundled list still works, and tomorrow is another try.
  if (alarm.name === ALARM) refreshCatalog().catch(() => {});
});

/** Answers the content script from the local list and sets this tab's icon. No network. */
export async function handlePage(sender) {
  if (sender.id !== chrome.runtime.id || !sender.tab?.id || !sender.url) return null;
  const { hostname } = new URL(sender.url);
  const entry = findEntry(await loadCatalog(), hostname);
  if (!entry || !entry.match || !BADGE_COPY[entry.status]) return null;
  const { label, color, shape } = BADGE_COPY[entry.status];
  const blocked = violation(await loadPolicy(), hostname, fromCatalog(entry).views);
  await Promise.all([
    chrome.action.setIcon({ tabId: sender.tab.id, path: iconPathsFor(entry.status) }),
    markTab(sender.tab.id, Boolean(blocked), `PolicyPeek: ${label}`),
  ]).catch(() => {}); // The tab may already be closed.
  const { [`dismissed:${entry.domain}`]: dismissed } = await chrome.storage.local.get(`dismissed:${entry.domain}`);
  return { entry, badge: { label, color, shape }, api: apiLine(entry), dismissed: Boolean(dismissed) };
}

function apiLine(entry) {
  const tier = entry.tiers?.api_sdk;
  return tier && BADGE_COPY[tier.status] ? BADGE_COPY[tier.status].label : "Not checked separately";
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== "page") return;
  handlePage(sender).then(respond, () => respond(null));
  return true;
});
