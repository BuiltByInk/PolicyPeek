// Site-wide schema.org entities (Organization + WebSite), emitted on every
// page by Layout.astro (10 Dec 2026, entity disambiguation). policypeek.com is
// an unrelated insurance site; the name, alternateName, description and @id
// below tie "PolicyPeek" to this AI privacy policy checker on
// getpolicypeek.com. Pages reference the organisation by its @id.
export const SITE = "https://getpolicypeek.com";
export const ORG_ID = `${SITE}/#organization`;
export const WEBSITE_ID = `${SITE}/#website`;

export const ORG_NAME = "PolicyPeek";
export const ORG_ALT_NAME = "PolicyPeek: AI Privacy Policy Checker";
export const ORG_DESCRIPTION =
  "PolicyPeek is a free AI privacy policy checker at getpolicypeek.com. It reads AI tools' own privacy policies and terms and says whether each tool trains on your data, with the quoted clause, source link and date checked. Not affiliated with policypeek.com.";

// Official profiles for Organization.sameAs entity disambiguation.
// PolicyPeek's own profiles only: the public site never names other brands
// (tests/pages.test.mjs). Add Chrome Web Store, LinkedIn, X etc. once live and confirmed.
export const SAME_AS: string[] = [
  "https://github.com/BuiltByInk/PolicyPeek",
  "https://github.com/BuiltByInk/policypeek-action",
  "https://github.com/marketplace/actions/policypeek-ai-vendor-check",
];

export const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORG_ID,
  name: ORG_NAME,
  alternateName: ORG_ALT_NAME,
  url: SITE,
  description: ORG_DESCRIPTION,
  logo: { "@type": "ImageObject", url: `${SITE}/apple-touch-icon.png` },
  ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
};

export const websiteLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: ORG_NAME,
  alternateName: ORG_ALT_NAME,
  url: SITE,
  description: "Plain-English verdicts on whether AI tools train on your data, sourced from each tool's own privacy policy.",
  inLanguage: "en-GB",
  publisher: { "@id": ORG_ID },
};

/** Reference to the organisation for page-level `publisher` / `author`. */
export const orgRef = { "@type": "Organization", "@id": ORG_ID, name: ORG_NAME, url: SITE };
