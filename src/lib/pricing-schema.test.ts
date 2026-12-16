import { describe, expect, it } from "vitest";
import { PLAN_CATALOG } from "./entitlement";
import {
	buildFaqSchema,
	buildPricingSchema,
	PRICING_FAQ,
	PRICING_URL,
} from "./pricing-schema";

/**
 * Drift guard for the `/pricing` structured data.
 *
 * The markup exists so a crawler or an AI answer engine can quote a price. A
 * price that is typed into the schema by hand would go stale the first time the
 * catalog changes, while still looking authoritative to whatever read it. These
 * assertions pin the schema to `PLAN_CATALOG`, which is the same source the
 * checkout charges from.
 */

const schema = buildPricingSchema();

describe("buildPricingSchema", () => {
	it("describes a Product with a Brand", () => {
		expect(schema["@context"]).toBe("https://schema.org");
		expect(schema["@type"]).toBe("Product");
		expect(schema.brand).toEqual({ "@type": "Brand", name: "Invoicly" });
	});

	it("emits one Offer per purchasable plan", () => {
		expect(schema.offers).toHaveLength(Object.keys(PLAN_CATALOG).length);

		for (const offer of schema.offers) {
			expect(offer["@type"]).toBe("Offer");
			expect(offer.availability).toBe("https://schema.org/InStock");
			expect(offer.url).toBe(PRICING_URL);
		}
	});

	it("takes every price from PLAN_CATALOG", () => {
		const byName = new Map(
			Object.values(PLAN_CATALOG).map((plan) => [plan.name, plan.monthly]),
		);

		for (const offer of schema.offers) {
			expect(byName.get(offer.name)).toBe(offer.price);
			expect(offer.priceCurrency).toBe("NGN");
			expect(Number.isInteger(offer.price)).toBe(true);
		}
	});

	it("survives a JSON round-trip without dropping a price", () => {
		const parsed = JSON.parse(JSON.stringify(schema)) as typeof schema;

		expect(parsed.offers).toHaveLength(schema.offers.length);
		parsed.offers.forEach((offer, index) => {
			expect(offer.price).toBe(schema.offers[index]?.price);
		});
	});

	it("claims no image it cannot serve", () => {
		// `public/` ships no social card; a dangling image URL is a broken
		// promise rather than a richer result.
		expect("image" in schema).toBe(false);
	});
});

describe("buildFaqSchema", () => {
	const faq = buildFaqSchema();

	it("renders one Question per entry, in order", () => {
		expect(faq["@type"]).toBe("FAQPage");
		expect(faq.mainEntity).toHaveLength(PRICING_FAQ.length);

		faq.mainEntity.forEach((entity, index) => {
			expect(entity.name).toBe(PRICING_FAQ[index]?.question);
			expect(entity.acceptedAnswer.text).toBe(PRICING_FAQ[index]?.answer);
		});
	});

	it("has no unanswered or duplicated question", () => {
		const questions = PRICING_FAQ.map((entry) => entry.question);
		expect(new Set(questions).size).toBe(questions.length);

		for (const entry of PRICING_FAQ) {
			expect(entry.answer.length).toBeGreaterThan(60);
		}
	});

	it("keeps the honesty line where the trial and compliance are asked about", () => {
		// The two answers a competitor would most like to overstate. If either
		// stops naming the limit, the page is claiming something it does not do.
		// Looked up by topic rather than exact wording so a rephrased question
		// cannot silently skip the assertion.
		const byTopic = (needle: string) =>
			PRICING_FAQ.find((entry) => entry.question.includes(needle))?.answer;

		expect(byTopic("NRS")).toContain("not NRS-certified");
		expect(byTopic("trial")).toContain("read-only");
	});
});
