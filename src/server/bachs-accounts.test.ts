import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	bachsSingleAccountMode,
	getWorkspaceBachsAccount,
	resolveBachsSeller,
} from "./bachs-accounts";
import type { Supabase } from "./data/workspaces";

/**
 * Fake of the only query shape this module makes:
 * `.from(t).select(c).eq(a).eq(b).eq(c).maybeSingle()`.
 */
function fakeClient(row: unknown, error: unknown = null): Supabase {
	const builder = {
		select: () => builder,
		eq: () => builder,
		maybeSingle: async () => ({ data: row, error }),
	};
	return { from: () => builder } as unknown as Supabase;
}

const configured = {
	workspace: "workspace-a",
	account: "acct_platform",
	product: "prod_platform",
};

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("Bachs single-account flag", () => {
	it("is off unless the deployment opts in", () => {
		expect(bachsSingleAccountMode()).toBe(false);
	});

	it("parses truthy and falsy spellings", () => {
		for (const on of ["1", "true", "YES", "on"]) {
			vi.stubEnv("BACHS_SINGLE_ACCOUNT_MODE", on);
			expect(bachsSingleAccountMode(), on).toBe(true);
		}
		for (const off of ["", "0", "false", "no", "off"]) {
			vi.stubEnv("BACHS_SINGLE_ACCOUNT_MODE", off);
			expect(bachsSingleAccountMode(), off).toBe(false);
		}
	});
});

describe("getWorkspaceBachsAccount", () => {
	it("returns the connected account and its product", async () => {
		const client = fakeClient({
			external_account_id: "acct_sellerB",
			product_id: "prod_sellerB",
		});
		expect(await getWorkspaceBachsAccount(client, "workspace-b")).toEqual({
			account: "acct_sellerB",
			product: "prod_sellerB",
		});
	});

	it("treats an account with no product as absent, not as chargeable", async () => {
		const client = fakeClient({
			external_account_id: "acct_sellerB",
			product_id: null,
		});
		expect(await getWorkspaceBachsAccount(client, "workspace-b")).toBeNull();
	});

	it("returns null when the workspace has no row", async () => {
		expect(
			await getWorkspaceBachsAccount(fakeClient(null), "workspace-b"),
		).toBeNull();
	});

	it("surfaces a database error rather than reporting no account", async () => {
		// A query failure is not "this seller has no account"; swallowing it
		// would silently hide a broken deployment.
		const client = fakeClient(null, { message: "permission denied" });
		await expect(
			getWorkspaceBachsAccount(client, "workspace-b"),
		).rejects.toBeTruthy();
	});
});

describe("resolveBachsSeller", () => {
	it("uses the workspace's own account without any flag set", async () => {
		// The publishing path: per-seller works on its own, flag or no flag.
		const client = fakeClient({
			external_account_id: "acct_sellerB",
			product_id: "prod_sellerB",
		});
		expect(await resolveBachsSeller(client, "workspace-b", configured)).toEqual(
			{
				account: "acct_sellerB",
				product: "prod_sellerB",
				source: "workspace",
			},
		);
	});

	it("refuses the env account when the development flag is off", async () => {
		expect(
			await resolveBachsSeller(fakeClient(null), "workspace-a", configured),
		).toBeNull();
	});

	it("allows the env account only for the workspace it was bound to", async () => {
		vi.stubEnv("BACHS_SINGLE_ACCOUNT_MODE", "true");

		expect(
			await resolveBachsSeller(fakeClient(null), "workspace-a", configured),
		).toEqual({
			account: "acct_platform",
			product: "prod_platform",
			source: "single-account",
		});
		// A second workspace must not settle into workspace-a's account.
		expect(
			await resolveBachsSeller(fakeClient(null), "workspace-b", configured),
		).toBeNull();
	});

	it("prefers the workspace's own account over the env fallback", async () => {
		vi.stubEnv("BACHS_SINGLE_ACCOUNT_MODE", "true");
		const client = fakeClient({
			external_account_id: "acct_sellerA",
			product_id: "prod_sellerA",
		});
		const seller = await resolveBachsSeller(client, "workspace-a", configured);
		expect(seller?.source).toBe("workspace");
		expect(seller?.account).toBe("acct_sellerA");
	});
});

/**
 * The binding table holds an external account id, so its access surface is
 * pinned at the source. A later grant to `authenticated` would expose every
 * workspace's settlement account to any signed-in user.
 */
describe("workspace_payment_accounts stays server-only", () => {
	const sql = readFileSync(
		fileURLToPath(
			new URL(
				"../../supabase/migrations/20261217000000_workspace_payment_accounts.sql",
				import.meta.url,
			),
		),
		"utf8",
	);

	it("enables RLS and grants nothing to anon or authenticated", () => {
		expect(sql).toMatch(/enable row level security/i);
		expect(sql).toMatch(
			/revoke all on table public\.workspace_payment_accounts from anon, authenticated/i,
		);
		// No policy at all: the service role is the only reader, which is what
		// makes the absence of client grants meaningful.
		expect(sql).not.toMatch(/create policy/i);
	});

	it("refuses anything that is not a Bachs account or product id", () => {
		expect(sql).toMatch(/external_account_id ~ '\^acct_'/);
		expect(sql).toMatch(/product_id ~ '\^prod_'/);
	});
});
