import { describe, it, expect } from "vitest";
import { cronJobFor } from "./index";

describe("cronJobFor", () => {
  it("maps each schedule in wrangler.toml to exactly one job", () => {
    expect(cronJobFor("*/15 * * * *")).toBe("stuck-check");
    expect(cronJobFor("0 4 * * *")).toBe("due-rechecks");
    expect(cronJobFor("30 3 * * *")).toBe("purge-ips");
    expect(cronJobFor("0 8 1 * *")).toBe("monthly-attestations");
  });

  it("returns null for anything else, so a typo can't silently run another job", () => {
    expect(cronJobFor("31 3 * * *")).toBeNull();
    expect(cronJobFor("")).toBeNull();
    // The held-review digest reuses 0 4 * * *; do not add a 17:00 trigger.
    expect(cronJobFor("0 17 * * *")).toBeNull();
  });
});
