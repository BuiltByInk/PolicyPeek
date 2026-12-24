import type { AiPbomDocument, ChangesV2Response } from "../../core/src/index.ts";
import { offlineCatalog, PolicyPeekApi, SNAPSHOT_DATE, type ApiOptions, type Catalog } from "../../cli/src/catalog.ts";
import { CliError } from "../../cli/src/errors.ts";

export interface SubmitResult {
  status: number;
  body: unknown;
}

/** Everything the server needs from outside. The Worker and the stdio server each pass one. */
export interface PolicyPeekAdapter {
  /** Shown with results, so an agent knows how fresh they are. */
  source: string;
  catalog: Catalog;
  hasKey: boolean;
  /** True on the remote server: a check can only be submitted with a Pro key. */
  submitNeedsPro?: boolean;
  changes(query: { domain?: string; since?: string; limit?: number }): Promise<ChangesV2Response>;
  submitCheck(domain: string, sourceUrl: string): Promise<SubmitResult>;
  sign(document: AiPbomDocument): Promise<AiPbomDocument>;
}

export function apiAdapter({ submitNeedsPro = false, ...options }: ApiOptions & { submitNeedsPro?: boolean }): PolicyPeekAdapter {
  const api = new PolicyPeekApi(options);
  return {
    source: `live catalog (${api.base})`,
    catalog: api,
    hasKey: Boolean(options.apiKey),
    submitNeedsPro,
    changes: (q) => api.changes(q),
    submitCheck: (domain, source_url) =>
      api.request(
        "/v1/check",
        {
          method: "POST",
          body: JSON.stringify({ domain, source_url }),
          // Having a key is not enough: the API confirms it is an active Pro key.
          ...(submitNeedsPro ? { headers: { "X-Require-Pro": "1" } } : {}),
        },
        true,
      ),
    sign: (d) => api.sign(d),
  };
}

export function offlineAdapter(): PolicyPeekAdapter {
  const refuse = (what: string) => async (): Promise<never> => {
    throw new CliError(`${what} needs the network, and this server runs with --offline.`);
  };
  return {
    source: `bundled catalog, ${SNAPSHOT_DATE}`,
    catalog: offlineCatalog,
    hasKey: false,
    changes: refuse("The change history"),
    submitCheck: refuse("Submitting a check"),
    sign: refuse("Signing"),
  };
}
