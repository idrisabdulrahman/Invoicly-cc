import { createFileRoute } from "@tanstack/react-router";
import { validateAuthSearch } from "#/lib/auth-search";

export const Route = createFileRoute("/auth")({
	// A sign-in page has nothing to rank for and competes with the brand query.
	// Keep it out of the index; it is still reachable by anyone following a link.
	head: () => ({
		meta: [{ name: "robots", content: "noindex, nofollow" }],
	}),
	validateSearch: validateAuthSearch,
});
