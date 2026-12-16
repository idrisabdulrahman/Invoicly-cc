import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "#/components/marketing/MarketingLayout";

export const Route = createFileRoute("/privacy")({
	// Own metadata: without it the route renders as a second page called
	// "Invoicly" with no description, which is what the sitemap lists.
	head: () => ({
		meta: [
			{ title: "Privacy — Invoicly" },
			{
				name: "description",
				content:
					"How Invoicly handles the data in your workspace: what is stored, who can see it, how long it is kept, and how to ask for an export or a deletion.",
			},
			{ property: "og:title", content: "Privacy — Invoicly" },
			{
				property: "og:description",
				content:
					"How Invoicly handles workspace data, who can see it, and how to request an export or deletion.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:url", content: "https://invoicly.cv/privacy" },
			{ name: "twitter:card", content: "summary_large_image" },
		],
		links: [{ rel: "canonical", href: "https://invoicly.cv/privacy" }],
	}),
	component: PrivacyPage,
});

function PrivacyPage() {
	return (
		<MarketingShell>
			<main className="mx-auto max-w-4xl px-6 py-20 text-ink">
				<h1 className="text-4xl font-semibold tracking-[-0.03em]">
					Privacy policy
				</h1>
				<div className="mt-8 space-y-6 text-sm leading-7 text-ink-3">
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">Data we store</h2>
						<p className="mt-2">
							Invoicly stores account profile data, client records, invoices,
							tax fields, payment details you enter, and export history needed
							to run the product.
						</p>
					</section>
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">How data is used</h2>
						<p className="mt-2">
							Data is used to create invoices, generate PDFs, send invoice
							emails, prepare exports, and keep your workspace secure. We do not
							sell customer or invoice data.
						</p>
					</section>
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">
							Exports and deletion
						</h2>
						<p className="mt-2">
							Your data is yours. Export invoices as PDF or CSV anytime. Account
							deletion removes workspace data subject to operational backup
							windows and legal retention needs.
						</p>
					</section>
				</div>
			</main>
		</MarketingShell>
	);
}
