// The bundled catalog, kept current by one download a day. Every lookup here is
// local: no address a person visits is ever sent anywhere.
import { aliasTarget } from "./aliases.js";

const BUNDLED = "catalog-domains.json";
export const DATASET_URL = "https://getpolicypeek.com/data/policypeek.json";
const KEY = "catalogUpdate";
const STATUSES = new Set(["compliant", "compliant_with_caveats", "not_compliant", "unrated", "shared_domain_unverified"]);

const text = (v, max) => (typeof v === "string" && v ? v.slice(0, max) : null);
export const httpsUrl = (v) => {
  try {
    return typeof v === "string" && new URL(v).protocol === "https:" ? v : null;
  } catch {
    return null;
  }
};

let bundled;
async function loadBundled() {
  bundled ??= fetch(chrome.runtime.getURL(BUNDLED)).then((r) => r.json());
  return bundled;
}

export async function loadCatalog() {
  const [base, stored] = await Promise.all([loadBundled(), chrome.storage.local.get(KEY)]);
  const update = stored[KEY];
  // An extension update can ship newer facts than the last download.
  if (!update?.domains || update.version < base.snapshot_date) return base.domains;
  return { ...base.domains, ...update.domains };
}

/** The catalog entry for a host: the host itself, the closest parent domain, or the domain it is an alias of. */
export function findEntry(domains, hostname) {
  const labels = hostname.toLowerCase().replace(/\.$/, "").split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const domain = labels.slice(i).join(".");
    if (Object.hasOwn(domains, domain)) return { domain, ...domains[domain] };
  }
  const alias = aliasTarget(hostname);
  return alias && Object.hasOwn(domains, alias) ? { domain: alias, ...domains[alias] } : null;
}

/**
 * Entries the public dataset has changed since this version was packaged. Only
 * known domains are updated: a new one would have no page match anyway. The
 * dataset has no quotes, so a changed entry drops the bundled one.
 */
export function changedEntries(base, rows) {
  const changed = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    const old = Object.hasOwn(base, row?.domain) ? base[row.domain] : null;
    const checked = /^\d{4}-\d{2}-\d{2}$/.test(row?.last_verified_at) ? row.last_verified_at : null;
    if (!old || !checked || !STATUSES.has(row.verdict)) continue;
    if (row.verdict === old.status && checked <= (old.checked ?? "")) continue;
    changed[row.domain] = {
      ...old,
      status: row.verdict,
      opt_out_url: httpsUrl(row.opt_out_url),
      opt_out_method: text(row.opt_out_method, 500),
      quote: null,
      source_url: httpsUrl(row.source_url),
      checked,
      business_note: text(row.business_plan_note, 500),
    };
  }
  return changed;
}

/** Downloads the public dataset. The same file for everyone, with nothing about the user in the request. */
export async function refreshCatalog() {
  const res = await fetch(DATASET_URL, { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
  if (!res.ok) return false;
  const data = await res.json();
  const version = /^\d{4}-\d{2}-\d{2}$/.test(data?.version) ? data.version : null;
  if (!version) return false;
  const { domains } = await loadBundled();
  await chrome.storage.local.set({ [KEY]: { version, domains: changedEntries(domains, data.tools) } });
  return true;
}
