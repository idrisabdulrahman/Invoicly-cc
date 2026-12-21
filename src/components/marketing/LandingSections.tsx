import {
	Banknote,
	BellRing,
	Check,
	FileDown,
	FileText,
	Hash,
	Link2,
	LockKeyhole,
	ReceiptText,
	Users,
} from "lucide-react";
import { SampleNote } from "#/components/marketing/ReminderQueue";

/* Landing sections below the opening instrument. Each one answers a question
 * about the same invoice: what record it leaves, what the customer opens, how
 * reminders behave, how tax is shown before sending, what can be exported, and
 * who can access it. All sample figures are labelled. */

const trailRows = [
	{
		step: "Created",
		title: "Client, lines, VAT and WHT saved",
		detail: "Number, terms, tax fields and client record stay together.",
	},
	{
		step: "Sent",
		title: "Public link and PDF ready",
		detail: "The customer opens a safe page or downloads the PDF.",
	},
	{
		step: "Reminder",
		title: "Queued 3 days before due",
		detail: "Rules send it automatically; exceptions stay visible.",
	},
	{
		step: "Paid",
		title: "Payment recorded",
		detail: "Paid date, reference and activity stay on the invoice.",
	},
] as const;

const scheduleRows = [
	{
		when: "3 days before",
		detail: "First reminder sends automatically in plain language.",
	},
	{
		when: "Due date",
		detail: "A short nudge on the day the invoice falls due.",
	},
	{
		when: "Every 3 days",
		detail: "Pause one invoice or mark it for manual follow-up anytime.",
	},
] as const;

const whtRows = [
	{ category: "Goods / materials", resident: "2%", nonResident: "0%" },
	{ category: "General services", resident: "2%", nonResident: "5%" },
	{ category: "Professional fees", resident: "5%", nonResident: "10%" },
] as const;

const taxChecks = [
	"Flag missing seller or buyer tax IDs.",
	"Show manual tax and WHT override warnings.",
	"Export tax summaries for accountant review.",
	"Keep compliance snapshots attached to invoices.",
] as const;

const exportRows = [
	{
		ext: "CSV",
		file: "Invoice report",
		detail: "Every invoice with VAT, WHT and payment status.",
		icon: ReceiptText,
	},
	{
		ext: "CSV",
		file: "Tax summary",
		detail: "VAT and WHT totals by month for your accountant.",
		icon: FileText,
	},
	{
		ext: "CSV",
		file: "Customer ledger",
		detail: "What each customer owes, paid or still open.",
		icon: Users,
	},
	{
		ext: "PDF",
		file: "Styled invoice",
		detail: "The issued invoice, ready to send or print.",
		icon: FileDown,
	},
] as const;

const securityRows = [
	{
		icon: Hash,
		title: "Invoice numbers",
		detail:
			"Issued numbers are unique within a workspace and stay assigned after cancellation.",
	},
	{
		icon: Users,
		title: "Viewer access",
		detail: "Viewers can read workspace records without changing them.",
	},
	{
		icon: FileText,
		title: "Invoice activity",
		detail:
			"When an invoice is created, edited, sent or canceled, a record shows who did it and when.",
	},
	{
		icon: LockKeyhole,
		title: "Workspace access",
		detail: "Private billing records require sign-in and workspace membership.",
	},
] as const;

export function TrailSection() {
	return (
		<section id="trail" className="ts-section" aria-labelledby="trail-title">
			<div className="ts-section__inner">
				<div className="ts-section__intro">
					<h2 id="trail-title" className="ts-h2">
						Every invoice leaves a trail.
					</h2>
					<p className="ts-lede">
						Status, reminders, payment dates and references stay on the invoice,
						so you can answer “who has paid?” any day.
					</p>
				</div>

				<ol className="ts-trail">
					{trailRows.map((row) => (
						<li key={row.step} className="ts-trail__row">
							<span className="ts-trail__mark" aria-hidden="true">
								<Check />
							</span>
							<span className="ts-trail__step">{row.step}</span>
							<span className="ts-trail__title">{row.title}</span>
							<span className="ts-trail__detail">{row.detail}</span>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}

export function CustomerLinkSection() {
	return (
		<section
			id="customer"
			className="ts-section ts-section--tint"
			aria-labelledby="customer-title"
		>
			<div className="ts-section__inner ts-split">
				<div className="ts-split__copy">
					<h2 id="customer-title" className="ts-h2">
						What your customer opens.
					</h2>
					<p className="ts-lede">
						Send one random public link. Your customer sees the invoice, the
						amount due and the payment details without creating an account.
					</p>
					<div className="ts-note">
						<Link2 aria-hidden="true" />
						<p>
							Anyone with the link can view it without signing in. Links do not
							expire automatically and cannot be revoked from the app yet.
						</p>
					</div>
				</div>

				<div className="ts-window">
					<div className="ts-window__bar">
						<span className="ts-window__dots" aria-hidden="true">
							<i />
							<i />
							<i />
						</span>
						<span>invoicly · Public invoice</span>
					</div>
					<div className="ts-public">
						<div className="ts-public__head">
							<div>
								<p className="ts-public__label">Invoice</p>
								<p className="ts-public__number">INV-2026-0042</p>
							</div>
							<div className="ts-public__amount">
								<p className="ts-public__label">Amount due</p>
								<p className="ts-public__due hm-num">₦666,500</p>
							</div>
						</div>
						<dl className="ts-public__meta">
							<div>
								<dt>From</dt>
								<dd>Fr35No Inc.</dd>
							</div>
							<div>
								<dt>Bill to</dt>
								<dd>Adaeze Foods Ltd</dd>
							</div>
							<div>
								<dt>Due</dt>
								<dd>21 October 2026</dd>
							</div>
						</dl>
						<div className="ts-public__line">
							<span>Solar panel 730W × 4</span>
							<span className="hm-num">₦620,000</span>
						</div>
						<div className="ts-public__line ts-public__line--muted">
							<span>VAT 7.5%</span>
							<span className="hm-num">₦46,500</span>
						</div>
						<div className="ts-public__actions">
							<span className="ts-public__method">
								<Banknote aria-hidden="true" /> Pay by bank transfer
							</span>
							<span className="ts-public__file">
								<FileDown aria-hidden="true" /> Invoice PDF
							</span>
						</div>
						<SampleNote />
					</div>
				</div>
			</div>
		</section>
	);
}

export function RemindersSection() {
	return (
		<section
			id="reminders"
			className="ts-section"
			aria-labelledby="reminders-title"
		>
			<div className="ts-section__inner ts-split ts-split--reverse">
				<div className="ts-split__copy">
					<h2 id="reminders-title" className="ts-h2">
						Polite by default.
						<br />
						Visible when it isn&apos;t.
					</h2>
					<p className="ts-lede">
						Reminders follow the schedule you set, in plain language. When a
						customer promises a date or an invoice needs a person, it moves out
						of the queue and stays visible for follow-up.
					</p>
					<dl className="ts-schedule">
						{scheduleRows.map((row) => (
							<div key={row.when} className="ts-schedule__row">
								<dt>{row.when}</dt>
								<dd>{row.detail}</dd>
							</div>
						))}
					</dl>
				</div>

				<div className="ts-letter">
					<div className="ts-letter__head">
						<BellRing aria-hidden="true" />
						<div>
							<p className="ts-letter__label">Sample reminder email</p>
							<p className="ts-letter__subject">
								Invoice INV-2026-0042 from Fr35No Inc.
							</p>
						</div>
					</div>
					<dl className="ts-letter__meta">
						<div>
							<dt>To</dt>
							<dd>accounts@adaezefoods.ng</dd>
						</div>
						<div>
							<dt>Send</dt>
							<dd>3 days before the due date</dd>
						</div>
					</dl>
					<div className="ts-letter__body">
						<p>Hello Adaeze Foods,</p>
						<p>
							A reminder that invoice INV-2026-0042 for ₦666,500 is due on 21
							October 2026. Let us know if you have a question about it.
						</p>
						<p>Fr35No Inc.</p>
					</div>
					<SampleNote />
				</div>
			</div>
		</section>
	);
}

export function TaxSection() {
	return (
		<section id="tax" className="ts-section ts-tax" aria-labelledby="tax-title">
			<div className="ts-tax__vat">
				<p className="ts-tax__figure" aria-hidden="true">
					7.5
					<sup>%</sup>
				</p>
				<p className="ts-lede ts-tax__vatline">
					Nigeria standard VAT, applied by default to taxable supplies.
				</p>

				<table className="ts-table">
					<caption className="sr-only">
						Sample resident and non-resident withholding tax rates by category
					</caption>
					<thead>
						<tr>
							<th scope="col">WHT category</th>
							<th scope="col" className="ts-table__num">
								Resident
							</th>
							<th scope="col" className="ts-table__num">
								Non-resident
							</th>
						</tr>
					</thead>
					<tbody>
						{whtRows.map((row) => (
							<tr key={row.category}>
								<th scope="row">{row.category}</th>
								<td className="ts-table__num hm-num">{row.resident}</td>
								<td className="ts-table__num hm-num">{row.nonResident}</td>
							</tr>
						))}
					</tbody>
				</table>
				<p className="ts-tax__source">
					Real rule values from the app’s Nigerian tax rule set.
				</p>
			</div>

			<div className="ts-tax__advice">
				<h2 id="tax-title" className="ts-h2">
					Compliance support,
					<br />
					not legal advice.
				</h2>
				<ul className="ts-checklist">
					{taxChecks.map((item) => (
						<li key={item}>
							<Check aria-hidden="true" />
							{item}
						</li>
					))}
				</ul>
				<p className="ts-tax__disclaimer">
					Invoicly helps structure invoice data for Nigerian finance workflows.
					Confirm VAT, WHT, and filing treatment with your accountant or tax
					advisor.
				</p>
			</div>
		</section>
	);
}

export function RecordsSection() {
	return (
		<section
			id="records"
			className="ts-section"
			aria-labelledby="records-title"
		>
			<div className="ts-section__inner">
				<div className="ts-section__intro">
					<h2 id="records-title" className="ts-h2">
						Records your accountant can open.
					</h2>
					<p className="ts-lede">
						When finance asks, download the invoice record, tax summary or
						customer ledger. Every export is labelled with what it contains.
					</p>
				</div>

				<div className="ts-files">
					<div className="ts-files__head" aria-hidden="true">
						<span>File</span>
						<span>What is inside</span>
						<span>Format</span>
					</div>
					{exportRows.map((row) => (
						<div key={row.file} className="ts-files__row">
							<span className="ts-files__name">
								<row.icon aria-hidden="true" />
								{row.file}
							</span>
							<span className="ts-files__detail">{row.detail}</span>
							<span className="ts-files__ext">{row.ext}</span>
						</div>
					))}
					<SampleNote />
				</div>
			</div>
		</section>
	);
}

export function SecuritySection() {
	return (
		<section
			id="security"
			className="ts-section ts-section--tint"
			aria-labelledby="security-title"
		>
			<div className="ts-section__inner ts-split">
				<div className="ts-split__copy">
					<h2 id="security-title" className="ts-h2">
						Know who can access an invoice.
					</h2>
					<p className="ts-lede">
						Your team and your customers see different things. Private billing
						records need sign-in and workspace membership; a public link shows
						only the invoice it belongs to.
					</p>
					<div className="ts-note">
						<LockKeyhole aria-hidden="true" />
						<p>
							Role and activity records make it clear who changed, sent or
							canceled an invoice.
						</p>
					</div>
				</div>

				<dl className="ts-security">
					{securityRows.map((row) => (
						<div key={row.title} className="ts-security__row">
							<dt>
								<row.icon aria-hidden="true" />
								{row.title}
							</dt>
							<dd>{row.detail}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	);
}
