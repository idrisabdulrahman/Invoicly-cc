import { PLAN_CATALOG } from "#/lib/entitlement";

/** Canonical production URL for the pricing page. */
export const PRICING_URL = "https://invoicly.cv/pricing";

/**
 * `schema.org/Product` describing the two purchasable plans, for the `/pricing`
 * route's `script:ld+json` meta entry.
 *
 * Amounts are read from `PLAN_CATALOG` rather than typed here. The whole point
 * of the markup is that a crawler or an AI answer engine can quote the price,
 * so a hand-typed number would be worse than no markup at all: it would go
 * stale silently while still looking authoritative. `pricing-schema.test.ts`
 * pins that coupling.
 *
 * `image` is intentionally absent — `public/` ships no social card, and an
 * `og:image` pointing at a file that does not exist is a broken promise, not a
 * rich result.
 */
export function buildPricingSchema() {
	return {
		"@context": "https://schema.org",
		"@type": "Product",
		name: "Invoicly",
		description:
			"Invoicing workspace for Nigerian businesses: VAT and WHT fields, public invoice links, payment reminders, and accountant-ready exports.",
		brand: { "@type": "Brand", name: "Invoicly" },
		url: PRICING_URL,
		// Both periods are offered, and the page leads with annual, so the markup
		// carries both. A single monthly offer would contradict what a visitor
		// (or an AI answer engine) actually sees on the page.
		offers: Object.values(PLAN_CATALOG).flatMap((plan) => [
			{
				"@type": "Offer",
				name: `${plan.name} — monthly`,
				description: "Billed monthly, one-time naira payment, no auto-renew.",
				price: plan.monthly,
				priceCurrency: "NGN",
				url: PRICING_URL,
				availability: "https://schema.org/InStock",
			},
			{
				"@type": "Offer",
				name: `${plan.name} — annual`,
				description: `Billed once for twelve months, ${plan.savingPercent}% saving, no auto-renew.`,
				price: plan.annual,
				priceCurrency: "NGN",
				url: PRICING_URL,
				availability: "https://schema.org/InStock",
			},
		]),
	};
}

/**
 * The pricing objections a Nigerian SMB owner actually raises, answered plainly.
 *
 * This array is the single source for both the visible FAQ block on `/pricing`
 * and the `FAQPage` structured data below, so the rendered answer and the
 * machine-readable answer cannot disagree. Google stopped showing FAQ rich
 * results for most sites, so the value here is the AI answer engine and the
 * buyer reading the page — not a snippet.
 *
 * Every answer must stay true to the product boundary: no compliance claim, no
 * all-in-one promise, no debt-collection implication.
 */
export const PRICING_FAQ = [
	{
		question: "What happens when the 14-day trial ends?",
		answer:
			"Your workspace becomes read-only. Reading, exports, switching plans and deleting still work, and anything already queued stays queued and resumes if you upgrade. Nothing is deleted and nothing is held hostage. There is no auto-renew, and we email you before access lapses.",
	},
	{
		question: "Am I billed monthly, or once?",
		answer:
			"Once. There is no recurring billing and no auto-renew on either plan. Starter is ₦6,000 for 30 days or ₦57,600 for 12 months; Pro is ₦14,000 for 30 days or ₦134,400 for 12 months. You pay a single amount for the period you chose, and we email you before access lapses so you decide whether to renew. The per-month figures on the plans are what the period works out to, not an instalment.",
	},
	{
		question: "Do I need a credit card to start?",
		answer:
			"No. Every account starts with 14 days or 10 invoices, whichever comes first, without a card. Plans are one-time naira payments by card or bank transfer after that.",
	},
	{
		question: "Can my accountant use it directly?",
		answer:
			"Yes, on Pro. You can invite your accountant as a read-only viewer, so they pull the tax summary and customer ledger themselves instead of asking you to export it. Viewers can read workspace records without changing them.",
	},
	{
		question: "Why not just keep using Excel and WhatsApp?",
		answer:
			"Because the record is the part that breaks. Excel has no numbering discipline, no status, no proof of what was sent, and no export an accountant wants. Most businesses keep the habits that already work — sending a link in the chat, getting paid by transfer — and let Invoicly hold the trail underneath.",
	},
	{
		question: "Does Invoicly chase my customers or send legal notices?",
		answer:
			"No. It queues polite reminders before, on and after the due date, and you can pause any invoice or mark it for manual follow-up. It stays inside invoicing and has no legal escalation or debt-collection tools.",
	},
] as const;

/** `FAQPage` structured data built from `PRICING_FAQ`. */
export function buildFaqSchema() {
	return {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: PRICING_FAQ.map((entry) => ({
			"@type": "Question",
			name: entry.question,
			acceptedAnswer: { "@type": "Answer", text: entry.answer },
		})),
	};
}
