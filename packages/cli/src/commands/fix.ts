import { SNAPSHOT_DATE } from "../catalog.ts";
import { CliError } from "../errors.ts";
import { planFixes } from "../fix.ts";
import { formatFixMarkdown, formatFixPretty, type FixReport } from "../formatters/fix.ts";
import type { Io } from "../io.ts";
import { DISCLAIMER } from "../labels.ts";
import { presetLabel } from "../policy.ts";
import { runScan, type ScanFlags } from "./scan.ts";

export type FixFlags = Pick<ScanFlags, "config" | "context" | "preset" | "out" | "offline"> & { json?: boolean; markdown?: boolean };

/**
 * What can be done about each vendor that fails or warns. Always offline: every
 * option needs evidence, and the bundled catalog carries it. Changes no file and
 * never fails on policy violations, which is `scan`'s job.
 */
export async function fixCommand(io: Io, dir: string | undefined, flags: FixFlags): Promise<number> {
  if (flags.json && flags.markdown) throw new CliError("Choose one of --json and --markdown");
  const audit = await runScan(io, dir, { ...flags, offline: true });
  const report: FixReport = {
    context: audit.config.context,
    preset: presetLabel(audit.config),
    snapshotDate: SNAPSHOT_DATE,
    fixes: planFixes(audit, audit.config),
  };
  let text: string;
  if (flags.json) {
    const { context, preset, snapshotDate, fixes } = report;
    text = `${JSON.stringify({ passed: audit.result.passed, context, policy_preset: preset, catalog_snapshot_date: snapshotDate, vendors: fixes, disclaimer: DISCLAIMER }, null, 2)}\n`;
  } else {
    text = flags.markdown ? formatFixMarkdown(report) : formatFixPretty(report, flags.out ? (_, t) => t : io.paint);
  }
  io.write(text, flags.out);
  return 0;
}
