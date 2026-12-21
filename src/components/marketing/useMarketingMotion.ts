import { useEffect, useLayoutEffect } from "react";
import { type GsapClient, loadGsapClient } from "./gsap-client";

// Layout-effect timing on the client (no animation flash), inert on the
// server where effect callbacks never run.
const useIsoLayoutEffect =
	typeof window !== "undefined" ? useLayoutEffect : useEffect;

const REVEAL_TO = {
	opacity: 1,
	y: 0,
	duration: 0.5,
	ease: "power3.out",
	stagger: 0.07,
	overwrite: true,
} as const;

export function useMarketingMotion(): void {
	useIsoLayoutEffect(() => {
		let cancelled = false;
		let mm: ReturnType<GsapClient["gsap"]["matchMedia"]> | undefined;

		void loadGsapClient().then(({ gsap, ScrollTrigger }) => {
			if (cancelled) return;
			mm = gsap.matchMedia();

			mm.add("(prefers-reduced-motion: no-preference)", () => {
				// Marketing pages render on the server and paint immediately. Only
				// hide elements that start below the fold, so an already-visible
				// hero or heading never blinks off when GSAP finishes loading.
				const viewportHeight = window.innerHeight;
				const belowFold = gsap.utils
					.toArray<HTMLElement>("[data-fade-scroll]")
					.filter((element) => {
						const rect = element.getBoundingClientRect();
						return rect.top >= viewportHeight || rect.bottom <= 0;
					});
				if (belowFold.length === 0) return;

				gsap.set(belowFold, { opacity: 0, y: 8 });
				ScrollTrigger.batch(belowFold, {
					start: "top 88%",
					once: true,
					onEnter: (batch) => {
						gsap.to(batch, REVEAL_TO);
					},
				});
			});
		});

		return () => {
			cancelled = true;
			mm?.revert();
		};
	}, []);
}
