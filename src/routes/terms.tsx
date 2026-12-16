import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "#/components/marketing/MarketingLayout";

export const Route = createFileRoute("/terms")({
	// Own metadata: without it the route renders as a second page called
	// "Invoicly" with no description, which is what the sitemap lists.
	head: () => ({
		meta: [
			{ title: "Terms — Invoicly" },
			{
				name: "description",
				content:
					"The terms that apply to an Invoicly account: plans and payment, what the product does and does not do, your data, and how the service can end.",
			},
			{ property: "og:title", content: "Terms — Invoicly" },
			{
				property: "og:description",
				content:
					"Plans and payment, what Invoicly does and does not do, your data, and how the service can end.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:url", content: "https://invoicly.cv/terms" },
			{ name: "twitter:card", content: "summary_large_image" },
		],
		links: [{ rel: "canonical", href: "https://invoicly.cv/terms" }],
	}),
	component: TermsPage,
});

function TermsPage() {
	return (
		<MarketingShell>
			<main className="mx-auto max-w-4xl px-6 py-20 text-ink">
				<h1 className="text-4xl font-semibold tracking-[-0.03em]">Terms</h1>
				<div className="mt-8 space-y-6 text-sm leading-7 text-ink-3">
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">Product use</h2>
						<p className="mt-2">
							Invoicly helps businesses create invoices, manage clients, send
							reminders, and export finance records. You are responsible for
							account access, invoice accuracy, and lawful use of the service.
						</p>
					</section>
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">
							Invoice and tax disclaimer
						</h2>
						<p className="mt-2">
							Invoicly provides invoice formatting and calculation support. It
							does not replace legal, tax, or accounting advice. Confirm VAT,
							WHT, and record-keeping requirements with your accountant or tax
							adviser.
						</p>
					</section>
					<section className="rounded-md border border-rule bg-paper-2 p-5">
						<h2 className="text-base font-medium text-ink">Payments</h2>
						<p className="mt-2">
							Payment collection may route through third-party providers such as
							Bachs. Provider fees, settlement timing, chargebacks, and payment
							disputes are handled under the provider terms.
						</p>
					</section>
				</div>
			</main>
		</MarketingShell>
	);
}
