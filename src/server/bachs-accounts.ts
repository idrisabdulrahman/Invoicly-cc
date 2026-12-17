import type { Supabase } from "./data/workspaces";

/**
 * Whether this deployment may fall back to the single Bachs account configured
 * in the Worker env. Development and staging only.
 *
 * Default OFF, parsed like `VITE_EINVOICING_ENABLED`. With it off, a workspace
 * must hold its own connected Bachs account before online collection is
 * offered, so money collected for one seller can never settle into another
 * seller's account.
 */
export function bachsSingleAccountMode(): boolean {
	const value = process.env.BACHS_SINGLE_ACCOUNT_MODE;
	return ["1", "true", "yes", "on"].includes(
		String(value ?? "")
			.trim()
			.toLowerCase(),
	);
}

/**
 * Which Bachs account a workspace's collections settle to.
 *
 * Two sources, in priority order:
 *
 * 1. **The workspace's own connected account** (`workspace_payment_accounts`).
 *    This is the publishing path: each seller connects their own Bachs account,
 *    and their invoices are paid into it. It applies whether or not the
 *    development flag is on.
 * 2. **The single account in the Worker env**, only when
 *    `BACHS_SINGLE_ACCOUNT_MODE` is on **and** the invoice belongs to the one
 *    workspace that env account was bound to (`BACHS_*_WORKSPACE_ID`). That flag
 *    is a development affordance; leaving it unset means every seller must have
 *    their own account, and a workspace without one is offered its own bank
 *    details only.
 *
 * Nothing here falls back to "some account": if neither source resolves, the
 * caller gets null and no online collection is offered. Collecting into an
 * account that is not the seller's would be worse than collecting nothing.
 */
export type BachsSeller = {
	account: string;
	product: string;
	/** Where the account came from. Recorded on the charge for reconciliation. */
	source: "workspace" | "single-account";
};

/**
 * The workspace's own connected Bachs account, or null.
 *
 * A row without a product id cannot be charged (Bachs prices a checkout from a
 * product or a raw amount, and this rail uses the product), so it is treated as
 * absent rather than failing later inside the Bachs call.
 */
export async function getWorkspaceBachsAccount(
	client: Supabase,
	workspaceId: string,
): Promise<{ account: string; product: string } | null> {
	const { data, error } = await client
		.from("workspace_payment_accounts")
		.select("external_account_id, product_id")
		.eq("workspace_id", workspaceId)
		.eq("provider", "bachs")
		.eq("status", "connected")
		.maybeSingle();
	if (error) throw error;
	if (!data?.product_id) return null;
	return { account: data.external_account_id, product: data.product_id };
}

export async function resolveBachsSeller(
	client: Supabase,
	workspaceId: string,
	config: { workspace: string; account: string; product: string },
): Promise<BachsSeller | null> {
	const own = await getWorkspaceBachsAccount(client, workspaceId);
	if (own) return { ...own, source: "workspace" };

	if (!bachsSingleAccountMode()) return null;
	if (workspaceId !== config.workspace) return null;
	return {
		account: config.account,
		product: config.product,
		source: "single-account",
	};
}
