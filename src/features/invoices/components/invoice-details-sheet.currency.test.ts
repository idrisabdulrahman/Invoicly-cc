import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * M4 — the static FX table must be gone for good.
 *
 * The editor used to carry a hardcoded `NGN_PER_CURRENCY` table (USD 1500,
 * GBP 1900) and a `convertAmount` helper. That is a second money authority; M4
 * removes it. This contract fails if either identifier returns to the invoice
 * money path.
 *
 * Editing now lives in the composer sheet, so the details sheet is read-only
 * and currency selection is owned by `create-invoice-panel.tsx`.
 */

const sheet = readFileSync(
	new URL("./invoice-details-sheet.tsx", import.meta.url),
	"utf8",
);
const panel = readFileSync(
	new URL("./create-invoice-panel.tsx", import.meta.url),
	"utf8",
);

describe("details sheet currency contract", () => {
	it("has no static conversion table on the invoice money path", () => {
		for (const source of [sheet, panel]) {
			expect(source).not.toContain("NGN_PER_CURRENCY");
			expect(source).not.toContain("convertAmount");
		}
	});

	it("leaves currency selection to the composer and explains rate capture", () => {
		// The read-only sheet never changes currency, so it carries no picker.
		expect(sheet).not.toContain("const updateCurrency");
		expect(sheet).not.toContain("CURRENCY_OPTIONS");

		// It still states when the NGN rate is captured and can show the stored
		// rate for a foreign-currency invoice.
		expect(sheet).toContain("live NGN rate is captured");
		expect(sheet).toContain("rate captured at issue");

		// The composer owns the shared currency list and the currency switch.
		expect(panel).toContain("INVOICE_CURRENCY_OPTIONS");
		expect(panel).toContain("const updateCurrency");
	});
});
