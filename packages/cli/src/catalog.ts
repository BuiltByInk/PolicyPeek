import {
  evaluateContext,
  type AiPbomDocument,
  type AuditV2Response,
  type ChangesV2Response,
  type ContextEvaluation,
  type JwksDocument,
  type LookupV2Response,
  type SignAttestationResponse,
  type ToolRecordV2,
  type UsageContext,
} from "../../core/src/index.ts";
import snapshot from "./data/catalog-snapshot.json" with { type: "json" };
import { CliError } from "./errors.ts";
import { isRecord } from "./scanner/manifests.ts";

export const DEFAULT_API_BASE = "https://api.getpolicypeek.com";
const BATCH = 100;

export interface CatalogEvaluation {
  evaluations: ContextEvaluation[];
  unknownDomains: string[];
  snapshotDate: string | null;
}
/** Where verdicts come from. Only vendor domain names ever go in. */
export interface Catalog {
  evaluate(domains: string[], context: UsageContext): Promise<CatalogEvaluation>;
  lookup(domain: string): Promise<ToolRecordV2 | null>;
}

const TOOLS = snapshot.tools as unknown as ToolRecordV2[];
const BY_DOMAIN = new Map(TOOLS.map((t) => [t.domain, t]));
export const SNAPSHOT_DATE = snapshot.snapshot_date;
export const snapshotTools = (): readonly ToolRecordV2[] => TOOLS;

/** The catalog bundled with this release. No network. */
export const offlineCatalog: Catalog = {
  async evaluate(domains, context) {
    const evaluations: ContextEvaluation[] = [];
    const unknownDomains: string[] = [];
    for (const d of domains) {
      const tool = BY_DOMAIN.get(d);
      if (tool) evaluations.push(evaluateContext(tool, context));
      else unknownDomains.push(d);
    }
    return { evaluations, unknownDomains, snapshotDate: SNAPSHOT_DATE };
  },
  async lookup(domain) {
    const labels = domain.toLowerCase().split(".");
    for (let i = 0; i < labels.length - 1; i++) {
      const tool = BY_DOMAIN.get(labels.slice(i).join("."));
      if (tool) return tool;
    }
    return null;
  },
};

export interface ApiOptions {
  base?: string;
  apiKey?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** What to suggest when the API cannot answer. */
  offlineHint?: string;
}

export class PolicyPeekApi implements Catalog {
  readonly base: string;
  readonly #key: string | undefined;
  readonly #fetch: typeof fetch;
  readonly #timeout: number;
  readonly #hint: string;

  constructor(options: ApiOptions = {}) {
    let url: URL;
    try {
      url = new URL(options.base ?? DEFAULT_API_BASE);
    } catch {
      throw new CliError(`Not a valid API address: ${options.base}`);
    }
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) throw new CliError("The API address must use https");
    this.base = url.origin;
    this.#key = options.apiKey || undefined;
    this.#fetch = options.fetch ?? ((...a) => fetch(...a));
    this.#timeout = options.timeoutMs ?? 15_000;
    this.#hint = options.offlineHint ?? ` Use --offline to check against the bundled catalog (${SNAPSHOT_DATE}).`;
  }

  /** The key goes only to `sign`, the one call that needs it. */
  async request(path: string, init: RequestInit = {}, withKey = false): Promise<{ status: number; body: unknown }> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");
    if (withKey && this.#key) headers.set("X-Api-Key", this.#key);
    let res: Response;
    let text: string;
    try {
      res = await this.#fetch(`${this.base}${path}`, { ...init, headers, redirect: "error", signal: AbortSignal.timeout(this.#timeout) });
      text = await res.text();
    } catch {
      throw new CliError(`Could not reach ${this.base}.${this.#hint}`);
    }
    let body: unknown = null;
    try {
      body = JSON.parse(text);
    } catch {
      if (res.ok) throw new CliError(`${this.base}${path.split("?")[0]} did not return JSON`);
    }
    return { status: res.status, body };
  }

  #fail(path: string, status: number, body: unknown): never {
    const code = isRecord(body) && typeof body.error === "string" ? ` (${body.error.slice(0, 80)})` : "";
    const hint = status === 404 || status >= 500 ? this.#hint : "";
    throw new CliError(`${this.base}${path} answered ${status}${code}.${hint}`);
  }

  async evaluate(domains: string[], context: UsageContext): Promise<CatalogEvaluation> {
    const out: CatalogEvaluation = { evaluations: [], unknownDomains: [], snapshotDate: null };
    for (let i = 0; i < domains.length; i += BATCH) {
      // Rules stay here: the API only needs to know which vendors to look up.
      const { status, body } = await this.request("/v2/audit", {
        method: "POST",
        body: JSON.stringify({ domains: domains.slice(i, i + BATCH), context }),
      });
      if (status !== 200) this.#fail("/v2/audit", status, body);
      const { result, catalog_snapshot_date } = body as AuditV2Response;
      if (!Array.isArray(result?.evaluations) || !Array.isArray(result.unknown_domains)) throw new CliError("Unexpected answer from /v2/audit");
      out.evaluations.push(...result.evaluations);
      out.unknownDomains.push(...result.unknown_domains);
      out.snapshotDate = catalog_snapshot_date;
    }
    return out;
  }

  async lookup(domain: string): Promise<ToolRecordV2 | null> {
    const { status, body } = await this.request(`/v2/lookup?domain=${encodeURIComponent(domain)}`);
    // The router's own 404 has no domain: that means the endpoint is missing, not the tool.
    if (status === 404 && isRecord(body) && typeof body.domain === "string") return null;
    if (status !== 200) this.#fail("/v2/lookup", status, body);
    const { tool } = body as LookupV2Response;
    if (!isRecord(tool)) throw new CliError("Unexpected answer from /v2/lookup");
    return { ...tool, domain: tool.matched_domain ?? tool.domain };
  }

  async changes(query: { domain?: string; since?: string; limit?: number }): Promise<ChangesV2Response> {
    const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]));
    const { status, body } = await this.request(`/v2/changes?${params}`);
    if (status !== 200) this.#fail("/v2/changes", status, body);
    return body as ChangesV2Response;
  }

  async sign(document: AiPbomDocument): Promise<AiPbomDocument> {
    if (!this.#key) throw new CliError("Signing needs a Pro API key. Set POLICYPEEK_API_KEY.");
    const { status, body } = await this.request(
      "/v2/attestations/sign",
      { method: "POST", body: JSON.stringify({ payload: document.payload }) },
      true,
    );
    if (status === 401 || status === 403) throw new CliError("Signing refused: this is not an active Pro API key.");
    if (status === 503) throw new CliError("Signing is not available on this API yet.");
    if (status === 409) throw new CliError("Signing refused: the scan does not match the live catalog.");
    if (status !== 200) this.#fail("/v2/attestations/sign", status, body);
    return (body as SignAttestationResponse).document;
  }

  async jwks(): Promise<JwksDocument> {
    const { status, body } = await this.request("/.well-known/policypeek-jwks.json");
    if (status !== 200) this.#fail("/.well-known/policypeek-jwks.json", status, body);
    return body as JwksDocument;
  }
}
