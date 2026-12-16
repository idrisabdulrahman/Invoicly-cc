/** Canonical production origin, shared by the public routes' metadata. */
export const SITE_URL = "https://invoicly.cv";

export const SITE_NAME = "Invoicly";

/**
 * `Organization` + `WebSite` for the homepage's `script:ld+json` entry.
 *
 * Two honest constraints shape this:
 * - No `sameAs`. Invoicly has no verified public social profiles, and pointing
 *   at one it does not own would assert a relationship that is not real.
 * - No `aggregateRating` and no `review`. There are zero customers; fabricated
 *   rating markup is both a Google structured-data violation and a lie.
 */
export function buildSiteSchema() {
	return [
		{
			"@context": "https://schema.org",
			"@type": "Organization",
			name: SITE_NAME,
			url: `${SITE_URL}/`,
			logo: `${SITE_URL}/icon-512.png`,
			description:
				"Invoicing and payment tracking for Nigerian businesses: VAT and WHT fields, public invoice links, payment reminders, and accountant-ready exports.",
			email: "support@invoicly.cv",
			areaServed: { "@type": "Country", name: "Nigeria" },
		},
		{
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: SITE_NAME,
			url: `${SITE_URL}/`,
		},
	];
}
