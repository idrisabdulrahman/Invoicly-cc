import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Public-surface loading and motion contract.
 *
 * Pins the "no flashing" rules: the landing, auth and verification pages render
 * real content in SSR instead of a session spinner, auth controls stay inert
 * (but visually unchanged) until hydration, mode switches animate through a
 * shared tab indicator and measured height, and reveal motion never hides
 * content that is already in the viewport.
 */

const read = (relative: string) =>
	readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

const landing = read("./index.lazy.tsx");
const auth = read("./auth.lazy.tsx");
const verifyEmail = read("./verify-email.tsx");
const root = read("./__root.tsx");
const styles = read("../styles.css");
const themeToggle = read("../components/theme/theme-toggle.tsx");
const routeTransition = read("../components/navigation/RouteTransition.tsx");
const landingMotion = read("../components/marketing/useLandingMotion.ts");
const marketingMotion = read("../components/marketing/useMarketingMotion.ts");

describe("public surface loading and motion contract", () => {
	it("renders real content on the server instead of a session spinner", () => {
		expect(landing).not.toContain("AppLoader");
		expect(auth).not.toContain("AppLoader");
		expect(verifyEmail).not.toContain("AppLoader");
		expect(landing).toContain('id="smooth-wrapper"');
		expect(auth).toContain("ts-auth-shell");
	});

	it("keeps auth controls inert until hydration without dimming them", () => {
		expect(auth).toContain("data-hydrated={hydrated}");
		expect(auth).toContain("disabled={!hydrated");
		expect(styles).toContain('.ts-auth[data-hydrated="false"]');
		expect(styles).toMatch(/filter:\s*none/);
	});

	it("animates auth mode changes with a shared indicator and measured height", () => {
		expect(auth).toContain('layoutId="auth-tab-indicator"');
		expect(auth).toContain("ResizeObserver");
		expect(auth).toContain("useReducedMotion");
	});

	it("preloads Instrument Sans so first paint never swaps fonts", () => {
		expect(root).toContain('rel: "preload"');
		expect(root).toContain("/fonts/instrument-sans-latin-var.woff2");
	});

	it("never hides content that is already visible when reveal motion starts", () => {
		expect(landingMotion).toContain(
			"rect.bottom > 0 && rect.top < viewportHeight",
		);
		expect(marketingMotion).toContain(
			"rect.top >= viewportHeight || rect.bottom <= 0",
		);
		expect(styles).toContain("@keyframes ts-title-rise");
	});

	it("keeps dashboard route changes at full opacity", () => {
		expect(routeTransition).not.toContain("<AnimatePresence");
		expect(routeTransition).not.toContain("exit=");
		expect(routeTransition).toContain("opacity: 1");
	});

	it("renders both theme icons so SSR hydration cannot mismatch", () => {
		expect(themeToggle).toContain("dark:hidden");
		expect(themeToggle).toContain("dark:block");
	});
});
