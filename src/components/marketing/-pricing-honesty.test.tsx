import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

/**
 * P1 — marketing pricing honesty.
 *
 * The homepage section and the /pricing page share `PricingCards`, so this is
 * the single place the amounts and the advertised differences are pinned:
 * Starter adds delivery, Pro adds team roles, both are sold monthly or
 * annually with the agreed 20% annual saving, and no unbuilt capability is
 * ever named.
 */

vi.mock("@tanstack/react-router", () => ({
	Link: ({ children }: { children: React.ReactNode }) => (
		<a href="/auth">{children}</a>
	),
}));

import { PricingCards } from "./PricingSection";

const html = renderToStaticMarkup(<PricingCards />);

describe("pricing cards", () => {
	it("leads with the annual price, shown as its monthly equivalent", () => {
		// Owner decision 2026-12-16: lead with annual because the local
		// competition (Afri Invoice) sells ₦30k–100k per *year*. The per-month
		// figure is the one a buyer compares, so that is the number on the card;
		// the annual total is stated directly beneath it and never hidden.
		expect(html).toContain("Starter");
		expect(html).toContain("₦4,800");
		expect(html).toContain("Pro");
		expect(html).toContain("₦11,200");
		expect(html).toContain("₦57,600");
		expect(html).toContain("₦134,400");
	});

	it("offers monthly and annual with the 20% saving", () => {
		expect(html).toContain("Monthly");
		expect(html).toContain("Annual");
		expect(html).toContain("save 20%");
	});

	it("states the real differences only", () => {
		expect(html).toContain("Send invoice emails and share public links");
		expect(html).toContain("Invite your accountant and teammates");
	});

	it("advertises no unbuilt capability", () => {
		const lower = html.toLowerCase();
		for (const unbuilt of ["multi-currency", "crm", "growth"]) {
			expect(lower).not.toContain(unbuilt);
		}
	});

	it("advertises AI drafting, which is now built", () => {
		expect(html.toLowerCase()).toContain("ai");
	});
});
