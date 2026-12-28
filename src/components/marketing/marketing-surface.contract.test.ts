import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(
	new URL("../../styles.css", import.meta.url),
	"utf8",
);
const marketingLayout = readFileSync(
	new URL("./MarketingLayout.tsx", import.meta.url),
	"utf8",
);
const landingMotion = readFileSync(
	new URL("./useLandingMotion.ts", import.meta.url),
	"utf8",
);

describe("marketing surface contract", () => {
	it("paints the marketing surface from the .hm token scope when the document theme is dark", () => {
		const marketingScope = styles.slice(
			styles.indexOf(".hm {"),
			styles.indexOf("/* ── Editorial utility classes"),
		);

		expect(marketingScope).toContain("background-color: var(--hm-paper);");
		expect(marketingScope).toContain("color: var(--hm-ink);");
		expect(marketingScope).toMatch(
			/\.hm #smooth-content\s*{[^}]*background-color: var\(--hm-paper\);/s,
		);
	});

	it("declares the marketing palette in the .hm scope rather than inheriting it", () => {
		const marketingScope = styles.slice(
			styles.indexOf(".hm {"),
			styles.indexOf("/* ── Editorial utility classes"),
		);

		// The .hm scope owns every surface/line/text/accent value, so neither
		// `:root` light mode nor `.dark` on <html> can re-point it.
		for (const token of [
			"--hm-paper:",
			"--hm-paper-2:",
			"--hm-paper-3:",
			"--hm-paper-4:",
			"--hm-rule:",
			"--hm-rule-soft:",
			"--hm-ink:",
			"--hm-accent:",
			"--hm-font-num:",
			"--hm-r-card:",
		]) {
			expect(marketingScope).toContain(token);
		}
	});

	it("keeps the mobile navigation overlaid and closes it after choosing a link", () => {
		expect(styles).toMatch(/\.hm-mobile-menu\s*{[^}]*position:\s*absolute/s);
		expect(marketingLayout).toContain(
			'closest("details")?.removeAttribute("open")',
		);
	});

	it("keeps the header menu toggle inside the single nav row", () => {
		expect(marketingLayout).toContain("hm-nav-cta");
		expect(marketingLayout).toContain("hm-menu-toggle");
		expect(styles).toMatch(/\.hm-menu-toggle\s*{/);
		// The old second row (details below the flex row) is gone.
		expect(marketingLayout).not.toContain("pb-3 lg:hidden");
	});

	it("only reserves the hero nav offset while ScrollSmoother is fixed", () => {
		expect(styles).toMatch(/\.ts-has-smoother\s+\.ts-instrument\s*{/);
		expect(styles).not.toContain("--ts-nav-height: 8rem");
		expect(landingMotion).toContain("ts-has-smoother");
		expect(landingMotion).toContain('position === "fixed"');
	});

	it("keeps a Naira-capable Inter fallback in both numeral stacks", () => {
		expect(styles).toContain('--hm-font-num: "Geist Mono", "Inter",');
		expect(styles).toContain(
			'--hm-font-num: "IBM Plex Sans Condensed", "Inter",',
		);
	});
});
