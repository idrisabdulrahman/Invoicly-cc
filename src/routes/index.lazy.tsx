import {
	createLazyFileRoute,
	Link,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { LandingInstrument } from "#/components/marketing/LandingInstrument";
import {
	CustomerLinkSection,
	RecordsSection,
	RemindersSection,
	SecuritySection,
	TaxSection,
	TrailSection,
} from "#/components/marketing/LandingSections";
import {
	MarketingFooter,
	MarketingNav,
} from "#/components/marketing/MarketingLayout";
import { PricingSection } from "#/components/marketing/PricingSection";
import { useLandingMotion } from "#/components/marketing/useLandingMotion";
import { AppLoader } from "#/components/ui/app-loader";
import { authClient } from "#/lib/auth-client";

export const Route = createLazyFileRoute("/")({
	component: LandingPage,
});

/* Taste Skill 2.6, instrument direction: one working result leads the page,
 * its inputs and limits sit beside it, then the same invoice is traced through
 * the trail, customer view, reminders, tax, exports and access. */

const railItems = ["Invoice", "Public link", "Reminder", "Payment"] as const;

function LandingPage() {
	const navigate = useNavigate();
	const hash = useLocation({ select: (location) => location.hash });
	const { data: session, isPending: sessionPending } = authClient.useSession();
	const containerRef = useRef<HTMLDivElement>(null);

	// The marketing markup (with #smooth-wrapper) only renders once the session
	// is resolved and there's no user — gate motion init on that.
	const ready = !sessionPending && !session?.user;
	const scrollToHash = useLandingMotion(containerRef, ready);

	useEffect(() => {
		if (!sessionPending && session?.user) {
			void navigate({ to: "/invoices", replace: true });
		}
	}, [navigate, session?.user, sessionPending]);

	useEffect(() => {
		if (!ready || !hash) return;
		const frame = requestAnimationFrame(() => {
			// The smoother transforms the page, so a native jump would land at the
			// wrong offset. Fall back to `scrollIntoView` only before it is live.
			if (scrollToHash(hash)) return;
			document
				.getElementById(hash.replace(/^#/, ""))
				?.scrollIntoView({ behavior: "instant" });
		});
		return () => cancelAnimationFrame(frame);
	}, [ready, hash, scrollToHash]);

	if (sessionPending || session?.user) {
		return (
			<div className="hm flex min-h-screen items-center justify-center bg-paper">
				<AppLoader label={null} />
			</div>
		);
	}

	return (
		<div ref={containerRef} className="hm min-h-screen">
			{/* Keep the sticky nav above the landing content. */}
			<MarketingNav />

			<div id="smooth-wrapper">
				<div id="smooth-content">
					<main id="main" className="ts-landing">
						<section
							id="top"
							className="ts-instrument"
							aria-labelledby="hero-title"
						>
							<div className="ts-instrument__rail" data-fade-scroll>
								<ul className="ts-rail__list">
									{railItems.map((item) => (
										<li key={item}>{item}</li>
									))}
								</ul>
							</div>

							<h1 id="hero-title" data-split className="ts-title">
								Getting paid shouldn&apos;t
								<br />
								feel like begging.
							</h1>
							<p className="ts-context">
								Reminders go out on your schedule, in plain language. Following
								up on money you are owed stops needing nerve.
							</p>
							<div className="ts-action" data-fade-scroll>
								<div className="ts-action__row">
									<Link
										to="/auth"
										search={{ mode: "sign-up" }}
										className="ts-button"
										data-magnetic
									>
										Start free trial
									</Link>
									<a href="#trail" className="ts-action__link">
										See how one invoice moves
									</a>
								</div>
								<p className="ts-action__note">
									Try 14 days free — no credit card required.
								</p>
							</div>
						</section>

						<section
							className="ts-demo-section"
							aria-label="Working sample invoice"
						>
							<LandingInstrument />
						</section>

						<TrailSection />
						<CustomerLinkSection />
						<RemindersSection />
						<TaxSection />
						<RecordsSection />
						<SecuritySection />
						<PricingSection />
					</main>

					<MarketingFooter />
				</div>
			</div>
		</div>
	);
}
