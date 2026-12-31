import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
	NRS_INFORMATIONAL_DISCLAIMER,
	NRS_OFFICIAL_SOURCES,
	NRS_OFFICIAL_SOURCES_INTRO,
} from "./nigeria";

/* E-invoicing SPEC fixes A1–A3: the product has no NRS clearance
 * integration, so no UI copy may imply one and no "FIRS" reference may
 * survive the NRS rename. These are source-level contract checks in the
 * style of marketing-surface.contract.test.ts — they pin the copy itself,
 * which rendering tests would only mirror. */

const SRC_DIR = fileURLToPath(new URL("../../", import.meta.url));

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = `${dir}${entry.name}`;
		if (entry.isDirectory()) return sourceFiles(`${path}/`);
		if (!/\.(ts|tsx)$/.test(entry.name)) return [];
		// Test files may spell out banned words to assert against them, and
		// routeTree.gen.ts is generated from the route files themselves.
		if (/\.test\.tsx?$/.test(entry.name) || entry.name.endsWith(".gen.ts"))
			return [];
		return [path];
	});
}

function readRoute(name: string) {
	return readFileSync(new URL(`../../routes/${name}`, import.meta.url), "utf8");
}

/* Every route a member of the public can reach without signing in, except
 * /compliance. Owner decision 2026-12-16 kept the e-invoicing / NRS work
 * behind EINVOICING_ENABLED and out of marketing copy; the compliance page now
 * states plainly that e-invoicing is switched off and not NRS-certified. */
const PUBLIC_MARKETING_ROUTES = [
	"index.tsx",
	"index.lazy.tsx",
	"features.tsx",
	"pricing.tsx",
	"reminders.tsx",
	"security.tsx",
	"terms.tsx",
];

/* Official-sources grounding. The copy is no longer rendered on any surface
 * (see PUBLIC_MARKETING_ROUTES above), but the constants stay in the tree as the
 * behind-the-scenes reference for the flag-gated feature, so they keep their own
 * truthfulness guards. */

describe("NRS honesty claims (e-invoicing SPEC A1-A3)", () => {
	it("keeps the disclaimer wording stable", () => {
		expect(NRS_INFORMATIONAL_DISCLAIMER).toBe(
			"Informational summary. Not a tax filing and not NRS-cleared.",
		);
	});

	it("renames FIRS to NRS everywhere in src UI and copy", () => {
		const offenders = sourceFiles(SRC_DIR).filter((path) =>
			/\bFIRS\b/.test(readFileSync(path, "utf8")),
		);
		expect(offenders).toEqual([]);
	});

	it("banners the Compliance page with the not-NRS-cleared disclaimer", () => {
		// A2: visible banner on the Compliance page, sourced from the shared
		// constant so the UI and export artifacts cannot drift.
		expect(readRoute("settings.compliance.tsx")).toContain(
			"NRS_INFORMATIONAL_DISCLAIMER",
		);
	});

	it("keeps the public marketing routes free of e-invoicing authority copy", () => {
		// A1: "tax lines" claim removed from hero copy and meta description…
		const landing = readRoute("index.lazy.tsx");
		expect(landing).not.toMatch(/tax lines/i);
		expect(readRoute("index.tsx")).not.toMatch(/tax lines/i);
		// …and no public page discusses the authority at all (owner decision
		// 2026-12-16). The capability stays in the tree; the copy stays out.
		for (const route of PUBLIC_MARKETING_ROUTES) {
			expect(readRoute(route), route).not.toMatch(/\bNRS\b|\bMBS\b/);
		}
		// /compliance only names the authority to disclaim it.
		expect(readRoute("compliance.tsx")).toContain(
			"E-invoicing is switched off by default: it is not offered to users, not NRS-certified, and does not submit invoices to the NRS or MBS.",
		);
	});

	it("keeps the flag-gated in-app disclaimer so a mock can never read as real", () => {
		// The one place the authority may still appear is inside <EInvoicingOnly>,
		// which renders nothing while EINVOICING_ENABLED is off. Removing that
		// disclaimer is what would let a mock result pass as clearance.
		const compliance = readRoute("settings.compliance.tsx");
		expect(compliance).toContain("NRS_INFORMATIONAL_DISCLAIMER");
		expect(compliance).toContain("<EInvoicingOnly>");
	});
});

/* Priority-4 guard: no UI/copy may claim official NRS/MBS existence of a
 * recognised clearance or IRN until a real certified-provider integration
 * exists. Negation-aware so the honest "not NRS-cleared" disclaimers pass
 * while a positive claim on any line fails. */
const README_PATH = fileURLToPath(
	new URL("../../../README.md", import.meta.url),
);

const CLEARANCE_CLAIM_PATTERNS: RegExp[] = [
	/\bNRS[-\s]?(?:certified|cleared|approved|accredited|compliant)\b/i,
	/\bMBS[-\s]?(?:certified|cleared|approved|accredited|compliant)\b/i,
	/\bcertified e-?invoicing\b/i,
	/\bclearance\b[^.\n]{0,30}\b(?:issued|granted|obtained|confirmed|validated|secured)\b/i,
	/\bIRN\b[^.\n]{0,30}\b(?:issued|generated|created|obtained|validated)\b/i,
];

/** A claim is honest only where the same line negates it. */
const NEGATION_PATTERN =
	/\b(?:not|never|no|none|without|cannot|can't|isn't|aren't|doesn't|don't|unable|unsupported)\b/i;

function clearanceClaims(text: string): string[] {
	const claims: string[] = [];
	for (const line of text.split("\n")) {
		if (NEGATION_PATTERN.test(line)) continue;
		for (const pattern of CLEARANCE_CLAIM_PATTERNS) {
			const match = line.match(pattern);
			if (match) claims.push(`${match[0]} :: ${line.trim()}`);
		}
	}
	return claims;
}

describe("no positive NRS/MBS clearance claim anywhere", () => {
	it("makes no positive clearance claim in src UI/copy or the README", () => {
		const files = [...sourceFiles(SRC_DIR), README_PATH];
		const offenders = files.flatMap((path) =>
			clearanceClaims(readFileSync(path, "utf8")).map(
				(claim) => `${path}: ${claim}`,
			),
		);
		expect(offenders).toEqual([]);
	});

	it("labels mock clearance as mock rather than real", () => {
		const sheet = readFileSync(
			new URL(
				"../../features/invoices/components/invoice-details-sheet.tsx",
				import.meta.url,
			),
			"utf8",
		);
		expect(sheet).toContain("MOCK SANDBOX");
		expect(sheet).toMatch(/MOCK SANDBOX — NOT NRS CLEARED/);
	});
});

/* Priority-1 honesty: automatic bank-transfer verification is not advertised
 * as operational while the live provider end-to-end is still unverified, so
 * the surfaces keep the pilot / coming-soon framing. */
describe("bank-transfer collection framing", () => {
	it("keeps collection framed as pilot and not open yet", () => {
		expect(readRoute("pricing.tsx")).toMatch(
			/bank transfer[\s\S]{0,40}in pilot/i,
		);
		const integrations = readRoute("settings.integrations.tsx");
		expect(integrations).toContain("Coming soon");
		expect(integrations).toMatch(/not\s+open yet/i);
	});
});

/* Official-sources grounding for the same copy. The URLs were fetched live
 * and verified genuine; these tests pin them, their scheme, the
 * non-affiliation wording, and the absence of claim words so the
 * "further reading" block can never drift into a compliance claim. */

const NRS_OFFICIAL_SOURCE_URLS = [
	"https://community.nrsmbs.com/kb/what-is-mbs-e-invoicing",
	"https://community.nrsmbs.com/kb/clearance-reporting",
	"https://einvoice.nrs.gov.ng/",
	"https://nrs.gov.ng/",
];

const NON_AFFILIATION_PHRASE = "not connected to or endorsed by the NRS";

/* Banned in the official-sources copy — both the shared constants and the
 * route slice that renders the section. Scoped to claim words that would
 * turn a reference list into a compliance/clearance/certification claim;
 * "endorsed" is only ever allowed inside the non-affiliation phrase, which
 * is pinned separately. */
const BANNED_SOURCE_CLAIM_PATTERNS: RegExp[] = [
	/\bcompliant\b/i,
	/\bcertified\b/i,
	/\bcertification\b/i,
	/\baccredited\b/i,
	/\bcleared by\b/i,
	/\bcleared with\b/i,
	/\bapproved by\b/i,
	/\bofficial partner\b/i,
	/\bpartner(ed|ship) with\b/i,
	/\bauthori[sz]ed (agent|reseller|integrator)\b/i,
	/\bworks? (closely )?with the nrs\b/i,
];

function officialSourcesCopy(): string {
	return [
		NRS_OFFICIAL_SOURCES_INTRO,
		...NRS_OFFICIAL_SOURCES.flatMap((source) => [
			source.title,
			source.description,
		]),
	].join("\n");
}

describe("NRS official sources grounding", () => {
	it("pins the four verified official source URLs, all https", () => {
		expect(NRS_OFFICIAL_SOURCES.map((source) => source.url)).toEqual(
			NRS_OFFICIAL_SOURCE_URLS,
		);
		for (const url of NRS_OFFICIAL_SOURCE_URLS) {
			expect(url.startsWith("https://")).toBe(true);
		}
	});

	it("renders the official-sources list on no surface at all", () => {
		// Owner decision 2026-12-16: users are told nothing about the authority.
		// The constants survive in `features/compliance/nigeria.ts` as the
		// behind-the-scenes reference, but no route may import or render them.
		// This is the guard that stops the block being quietly put back.
		const offenders = sourceFiles(SRC_DIR)
			.filter((path) => !/^.*features\/compliance\/nigeria\.ts$/.test(path))
			.filter((path) => !/\.test\.tsx?$/.test(path))
			.filter((path) =>
				/NRS_OFFICIAL_SOURCES/.test(readFileSync(path, "utf8")),
			);
		expect(offenders).toEqual([]);
	});

	it("states in the constant that Invoicly is not connected to or endorsed by the NRS", () => {
		expect(NRS_OFFICIAL_SOURCES_INTRO).toContain(NON_AFFILIATION_PHRASE);
	});

	it("keeps claim words out of the official-sources copy", () => {
		// The copy is no longer rendered, but it stays in the tree for the
		// flag-gated feature, so it keeps the same ban as before.
		const copy = officialSourcesCopy();
		for (const pattern of BANNED_SOURCE_CLAIM_PATTERNS) {
			expect(copy, pattern.source).not.toMatch(pattern);
		}
		// "endorsed" survives only inside the negated phrase.
		expect(
			copy.replace(new RegExp(NON_AFFILIATION_PHRASE, "gi"), ""),
		).not.toMatch(/\bendorsed\b/i);
	});
});
