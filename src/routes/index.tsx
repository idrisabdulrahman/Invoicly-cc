import { createFileRoute } from "@tanstack/react-router";
import { buildSiteSchema, SITE_URL } from "#/lib/site-schema";

export const Route = createFileRoute("/")({
	// Route-level meta only: the charset/viewport/title fallback and the
	// favicon/manifest links stay in __root.tsx. Title + description mirror
	// design/landing.html so the public page is indexable with its own copy.
	head: () => ({
		meta: [
			{ title: "Invoicly — Send the bill. Track the trail." },
			{
				name: "description",
				content:
					"Invoices, clients, VAT and WHT fields, reminders, PDFs and exports in one workspace for Nigerian businesses.",
			},
			{
				property: "og:title",
				content: "Invoicly — Send the bill. Track the trail.",
			},
			{
				property: "og:description",
				content:
					"Invoices, clients, VAT and WHT fields, reminders, PDFs and exports in one workspace for Nigerian businesses.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:url", content: `${SITE_URL}/` },
			{ name: "twitter:card", content: "summary_large_image" },
			{ "script:ld+json": buildSiteSchema() },
		],
		links: [{ rel: "canonical", href: `${SITE_URL}/` }],
	}),
});
