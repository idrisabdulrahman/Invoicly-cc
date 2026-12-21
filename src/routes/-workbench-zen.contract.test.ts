import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (relative: string) =>
	readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

const styles = read("../styles.css");
const callout = read("../components/redesign/callout.tsx");
const integrations = read("./settings.integrations.tsx");
const recurring = read("./settings.recurring.tsx");
const security = read("./settings.security.tsx");
const newInvoice = read("./invoices.new.lazy.tsx");
const newClient = read("./clients.new.lazy.tsx");
const newProduct = read("./invoices.products.new.tsx");

describe("workbench + marketing zen voice", () => {
	it("uses the Instrument Sans 500 display voice for workbench page titles and marketing subpages", () => {
		expect(styles).toContain(".hm-app:not(.ts-auth-shell) main h1");
		expect(styles).toMatch(
			/\.hm-app\s*\{[^}]*--hm-font-display:\s*"Instrument Sans"/s,
		);
		expect(styles).toMatch(/\.hm-display\s*\{[^}]*font-weight:\s*500/s);
		expect(styles).toMatch(/\.hm-title\s*\{[^}]*font-weight:\s*500/s);
	});

	it("keeps callouts on a quiet paper surface with semantic border/icon", () => {
		expect(callout).toContain("bg-paper");
		expect(callout).not.toContain("bg-warn-soft");
		expect(callout).not.toContain("bg-info-soft");
		expect(callout).not.toContain("bg-danger-soft");
	});

	it("aligns settings subpages to the shared workbench width and calm surfaces", () => {
		expect(security).toContain("mx-auto w-full max-w-6xl space-y-8 pb-8");
		expect(integrations).toContain("mx-auto w-full max-w-6xl space-y-8 pb-8");
		expect(integrations).toContain("Coming soon");
		expect(integrations).toContain("Soon");
		expect(recurring).not.toContain("uppercase tracking-[0.08em]");
		expect(recurring).toContain("font-num");
	});

	it("gives every create page a visible, consistent heading", () => {
		expect(newInvoice).toContain(
			'<h1 className="text-3xl text-ink">New invoice</h1>',
		);
		expect(newInvoice).not.toContain('className="sr-only">New invoice');
		expect(newClient).toContain(
			'<h1 className="text-3xl text-ink">New client</h1>',
		);
		expect(newProduct).toContain(
			'<h1 className="text-3xl text-ink">New product</h1>',
		);
	});
});
