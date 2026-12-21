import { Check, FileDown, Link2 } from "lucide-react";
import { useId, useState } from "react";
import { SampleNote, StatusPill } from "#/components/marketing/ReminderQueue";

/* A working sample invoice, driven only by local React state.
 *
 * Amounts are stored in kobo integers and formatted once at the edge, so the
 * instrument never does fractional money math. Every figure is illustrative
 * and labelled; the tax rates come from the same Nigerian rule set used
 * elsewhere on the landing (VAT 7.5%, resident WHT 2% for goods and general
 * services). No request leaves the page. */

type InvoiceStatus = "draft" | "sent" | "paid";

const CLIENTS = [
	{ name: "Adaeze Foods Ltd", number: "INV-2026-0042" },
	{ name: "Kwara Solar Supply", number: "INV-2026-0041" },
	{ name: "Ilorin Print Works", number: "INV-2026-0038" },
] as const;

const ITEMS = [
	{
		id: "panel",
		label: "Solar panel 730W",
		category: "Goods / materials",
		unitKobo: 15_500_000,
	},
	{
		id: "install",
		label: "Installation service",
		category: "General services",
		unitKobo: 9_500_000,
	},
] as const;

type ItemId = (typeof ITEMS)[number]["id"];

const VAT_RATE = 0.075;
const WHT_RATE = 0.02;

function naira(kobo: number) {
	return `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
}

export function LandingInstrument() {
	const uid = useId();
	const clientId = `${uid}-client`;
	const itemId = `${uid}-item`;
	const qtyId = `${uid}-qty`;
	const whtId = `${uid}-wht`;

	const [clientName, setClientName] = useState<string>(CLIENTS[0].name);
	const [itemKey, setItemKey] = useState<ItemId>(ITEMS[0].id);
	const [quantity, setQuantity] = useState(4);
	const [whtEnabled, setWhtEnabled] = useState(true);
	const [status, setStatus] = useState<InvoiceStatus>("draft");

	const client =
		CLIENTS.find((entry) => entry.name === clientName) ?? CLIENTS[0];
	const item = ITEMS.find((entry) => entry.id === itemKey) ?? ITEMS[0];

	const subtotal = item.unitKobo * quantity;
	const vat = Math.round(subtotal * VAT_RATE);
	const wht = Math.round(subtotal * WHT_RATE);
	const total = subtotal + vat;
	const transfer = whtEnabled ? total - wht : total;

	const statusLabel =
		status === "draft" ? "Draft" : status === "sent" ? "Sent" : "Paid";
	const statusTone =
		status === "draft" ? "mute" : status === "sent" ? "info" : "ok";

	const steps: Array<{
		id: InvoiceStatus;
		label: string;
		detail: string;
	}> = [
		{
			id: "draft",
			label: "Draft",
			detail: "Client, lines, VAT and WHT saved.",
		},
		{
			id: "sent",
			label: "Sent",
			detail: "Public link and PDF ready to share.",
		},
		{ id: "paid", label: "Paid", detail: "Payment recorded on the invoice." },
	];
	const reached = status === "draft" ? 0 : status === "sent" ? 1 : 2;

	const advance = () => {
		if (status === "draft") {
			setStatus("sent");
			return;
		}
		if (status === "sent") {
			setStatus("paid");
			return;
		}
		setStatus("draft");
	};

	const reset = () => {
		setClientName(CLIENTS[0].name);
		setItemKey(ITEMS[0].id);
		setQuantity(4);
		setWhtEnabled(true);
		setStatus("draft");
	};

	return (
		<div id="invoice-demo" className="ts-demo" aria-labelledby={`${uid}-title`}>
			<header className="ts-demo__head">
				<div>
					<p id={`${uid}-title`} className="ts-demo__heading">
						One invoice, from draft to paid
					</p>
					<p className="ts-demo__lede">
						Change the inputs. Send the invoice, then record payment. Every
						number below is a working sample.
					</p>
				</div>
				<span className="ts-demo__live">
					<span aria-hidden="true" className="ts-demo__live-dot" />
					Live sample
				</span>
			</header>

			<div className="ts-demo__grid">
				<article className="ts-invoice" aria-label="Sample invoice result">
					<div className="ts-invoice__top">
						<div>
							<p className="ts-invoice__label">Sample invoice</p>
							<p className="ts-invoice__number">{client.number}</p>
						</div>
						<span role="status" aria-live="polite">
							<StatusPill tone={statusTone}>{statusLabel}</StatusPill>
						</span>
					</div>

					<dl className="ts-invoice__parties">
						<div>
							<dt>From</dt>
							<dd>Fr35No Inc. · Ilorin, Kwara State</dd>
						</div>
						<div>
							<dt>Bill to</dt>
							<dd>{client.name}</dd>
						</div>
						<div>
							<dt>Due</dt>
							<dd>{status === "paid" ? "Paid" : "14 days after sending"}</dd>
						</div>
					</dl>

					<div className="ts-invoice__line">
						<div>
							<span>{item.label}</span>
							<small>
								{item.category} · {quantity} × {naira(item.unitKobo)}
							</small>
						</div>
						<span className="hm-num">{naira(subtotal)}</span>
					</div>

					<dl className="ts-invoice__totals">
						<div>
							<dt>Subtotal</dt>
							<dd className="hm-num">{naira(subtotal)}</dd>
						</div>
						<div>
							<dt>VAT 7.5%</dt>
							<dd className="hm-num">{naira(vat)}</dd>
						</div>
						{whtEnabled ? (
							<div>
								<dt>WHT 2% withheld by client</dt>
								<dd className="hm-num">−{naira(wht)}</dd>
							</div>
						) : null}
						<div className="ts-invoice__total">
							<dt>Invoice total</dt>
							<dd className="hm-num" aria-live="polite">
								{naira(total)}
							</dd>
						</div>
						<div className="ts-invoice__transfer">
							<dt>Expected bank transfer</dt>
							<dd className="hm-num">{naira(transfer)}</dd>
						</div>
					</dl>

					<div className="ts-invoice__foot">
						{status === "draft" ? (
							<span>Public link and PDF are ready after you send it.</span>
						) : (
							<>
								<span>
									<Link2 aria-hidden="true" /> Public link ready
								</span>
								<span>
									<FileDown aria-hidden="true" /> PDF ready
								</span>
							</>
						)}
					</div>

					<p className="sr-only" role="status" aria-live="polite">
						Invoice total {naira(total)}. Expected bank transfer{" "}
						{naira(transfer)}. Status {statusLabel}.
					</p>

					<SampleNote />
				</article>

				<div className="ts-controls">
					<div className="ts-controls__fields">
						<div className="ts-controls__field">
							<label htmlFor={clientId}>Client</label>
							<select
								id={clientId}
								value={clientName}
								onChange={(event) => setClientName(event.target.value)}
							>
								{CLIENTS.map((entry) => (
									<option key={entry.name} value={entry.name}>
										{entry.name}
									</option>
								))}
							</select>
						</div>

						<div className="ts-controls__field">
							<label htmlFor={itemId}>Line item</label>
							<select
								id={itemId}
								value={itemKey}
								onChange={(event) => setItemKey(event.target.value as ItemId)}
							>
								{ITEMS.map((entry) => (
									<option key={entry.id} value={entry.id}>
										{entry.label} — {naira(entry.unitKobo)}
									</option>
								))}
							</select>
						</div>

						<div className="ts-controls__field">
							<div className="ts-controls__labelrow">
								<label htmlFor={qtyId}>Quantity</label>
								<output htmlFor={qtyId} className="ts-controls__value hm-num">
									{quantity}
								</output>
							</div>
							<input
								id={qtyId}
								type="range"
								min={1}
								max={8}
								step={1}
								value={quantity}
								onChange={(event) => setQuantity(Number(event.target.value))}
							/>
							<div className="ts-controls__ends" aria-hidden="true">
								<span>1</span>
								<span>8</span>
							</div>
						</div>
					</div>

					<div className="ts-controls__lower">
						<div className="ts-controls__options">
							<div className="ts-controls__check">
								<input
									id={whtId}
									type="checkbox"
									checked={whtEnabled}
									onChange={(event) => setWhtEnabled(event.target.checked)}
								/>
								<label htmlFor={whtId}>Client withholds 2% WHT</label>
							</div>
							<p className="ts-controls__hint">
								WHT comes out of the transfer and is recorded separately. It
								does not change the invoice total.
							</p>
						</div>

						<div className="ts-controls__actions">
							<button type="button" className="ts-button" onClick={advance}>
								{status === "draft"
									? "Send invoice"
									: status === "sent"
										? "Record payment"
										: "Reset sample"}
							</button>
							{status === "sent" ? (
								<button
									type="button"
									className="ts-text-button"
									onClick={reset}
								>
									Reset sample
								</button>
							) : null}
						</div>
					</div>

					<ol className="ts-steps" aria-label="Sample invoice status">
						{steps.map((step, index) => {
							const done = index <= reached;
							const current = index === reached;
							return (
								<li
									key={step.id}
									className={`ts-step${done ? " is-done" : ""}${current ? " is-current" : ""}`}
									aria-current={current ? "step" : undefined}
								>
									<span className="ts-step__mark" aria-hidden="true">
										{done ? <Check /> : null}
									</span>
									<span className="ts-step__text">
										<b>{step.label}</b>
										<small>{step.detail}</small>
									</span>
								</li>
							);
						})}
					</ol>
				</div>
			</div>
		</div>
	);
}
