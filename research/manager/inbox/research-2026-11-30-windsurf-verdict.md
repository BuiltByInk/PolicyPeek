# Windsurf verdict re-check: compliant_with_caveats -> not_compliant (impactful: public verdict and text)

- **What:** re-rate windsurf.com on the Free plan as not_compliant. The vendor's training opt-out is for paid plans only (Cognition Platform Terms 3.3.1; docs.devin.ai/admin/security). Includes a new summary, 3 new source URLs, the tool_policy_facts row and a guide patch.
- **Why:** the 15 Oct summary's "…" cut out the paid-plan condition. This follows the free-plan rating precedent (DeepL, VEED, Miro, Figma). The shared-domain rule doesn't apply (cognition.com isn't on KNOWN_SHARED_DOMAINS, and the terms name "Devin Desktop (fka Windsurf)").
- **Files:** data-updates/2026-11-30-windsurf-recheck/*
- **Risk:** a wrong verdict on a public card; the evidence is quoted in the README. It is a verdict-direction change, so it is escalated to Elliot.
- **Undo:** guarded UPDATE back to the 15 Oct values (they are in card-update.sql's guard).
- **Status:** draft PR, held for Elliot. Not run.
