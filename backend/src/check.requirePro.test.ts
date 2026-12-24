import { describe, expect, it } from "vitest";
import { setup } from "./v2/testDb";

// The remote MCP server sends X-Require-Pro (Elliot's ruling, 2026-12-24).
describe("POST /v1/check with X-Require-Pro", () => {
  const body = { domain: "co.uk", source_url: "https://co.uk/privacy" }; // refused later, as invalid_domain
  const send = async (headers: Record<string, string>) => {
    const s = await setup();
    const res = await s.post("/v1/check", body, headers);
    return { status: res.status, error: ((await res.json()) as { error: string }).error, slotTouched: s.log.some((q) => q.includes("anonymous_check_log")) };
  };

  it("refuses a missing, unknown or free key before the free limit is touched", async () => {
    for (const key of [undefined, "made-up", "free-key"]) {
      const headers = { "X-Require-Pro": "1", ...(key ? { "X-Api-Key": key } : {}) };
      expect(await send(headers)).toEqual({ status: 403, error: "pro_key_required", slotTouched: false });
    }
  });

  it("lets an active Pro key through, and changes nothing without the header", async () => {
    expect(await send({ "X-Require-Pro": "1", "X-Api-Key": "paid-key" })).toEqual({ status: 400, error: "invalid_domain", slotTouched: false });
    expect(await send({})).toEqual({ status: 400, error: "invalid_domain", slotTouched: true });
  });
});
