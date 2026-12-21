import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Lock } from "lucide-react";
import type { ReactNode } from "react";

export const Route = createFileRoute("/settings/integrations")({
	component: IntegrationsSettingsPage,
});

const upcomingIntegrations = [
	{
		title: "Bachs",
		body: "Confirm bank transfers automatically on public invoices. Running in sandbox — not yet live for every workspace.",
		icon: <CreditCard className="h-5 w-5" />,
	},
];

function IntegrationsSettingsPage() {
	return (
		<div className="mx-auto w-full max-w-6xl space-y-8 pb-8">
			<header>
				<h1 className="text-3xl text-ink">Integrations</h1>
				<p className="mt-2 max-w-[52ch] text-sm leading-6 text-ink-3">
					Connect Invoicly with payment tools. This area is not open yet.
				</p>
			</header>

			<section className="rounded-lg border border-rule bg-paper p-6 sm:p-8">
				<div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
					<div className="min-w-0">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-rule bg-paper-2 text-ink-2">
								<Lock className="h-4 w-4" />
							</div>
							<h2 className="text-base font-medium text-ink">Coming soon</h2>
						</div>
						<p className="mt-4 max-w-[54ch] text-sm leading-6 text-ink-3">
							Integrations are being prepared for a later release. For now, use
							PDF and CSV exports from Compliance when you need to share records
							with your accountant.
						</p>
					</div>

					<div className="grid gap-3">
						{upcomingIntegrations.map((integration) => (
							<IntegrationCard key={integration.title} {...integration} />
						))}
					</div>
				</div>
			</section>
		</div>
	);
}

function IntegrationCard({
	icon,
	title,
	body,
}: {
	icon: ReactNode;
	title: string;
	body: string;
}) {
	return (
		<div className="rounded-lg border border-rule bg-paper-2 p-5">
			<div className="flex items-center justify-between gap-3">
				<div className="text-ink-3">{icon}</div>
				<span className="rounded-full border border-rule px-2.5 py-0.5 text-xs text-ink-3">
					Soon
				</span>
			</div>
			<p className="mt-4 text-sm font-medium text-ink">{title}</p>
			<p className="mt-1 text-[13px] leading-6 text-ink-3">{body}</p>
		</div>
	);
}
