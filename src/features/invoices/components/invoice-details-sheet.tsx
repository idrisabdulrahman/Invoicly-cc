import { useQuery } from "@tanstack/react-query";
import {
	ArrowDownToLine,
	CalendarClock,
	CheckCircle2,
	Copy,
	ExternalLink,
	FileText,
	Send,
	Share2,
} from "lucide-react";
import {
	cloneElement,
	isValidElement,
	type ReactElement,
	type ReactNode,
	useEffect,
	useId,
	useState,
} from "react";
import { FaTelegram, FaWhatsapp } from "react-icons/fa6";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "#/components/ui/sheet";
import { Spinner } from "#/components/ui/spinner";
import { toast } from "#/components/ui/use-toast";
import { calculateInvoiceCompliance } from "#/features/compliance/calculate";
import {
	defaultTaxTreatmentForSellerTaxStatus,
	defaultWithholdingSelection,
	legacyWithholdingSelectionFromPreset,
	NIGERIA_FOREIGN_CURRENCY_WARNING,
	NIGERIA_TAX_RULE_SET_VERSION,
	SELLER_TAX_STATUS_OPTIONS,
	WITHHOLDING_CATEGORY_OPTIONS,
	WITHHOLDING_ENTITY_TYPE_OPTIONS,
	WITHHOLDING_RESIDENCY_OPTIONS,
} from "#/features/compliance/nigeria";
import { netPayableFromCompliance } from "#/features/compliance/persist";
import {
	JURISDICTION_OPTIONS,
	type JurisdictionCode,
	type SellerTaxStatus,
	TAX_TREATMENT_OPTIONS,
	type TaxTreatment,
} from "#/features/compliance/types";
import { isEInvoicingEnabled } from "#/features/einvoicing/flag";
import { EInvoicingOnly } from "#/features/einvoicing/live-safe";
import type { MockScenario } from "#/features/einvoicing/provider-adapter";
import { invoiceTotal } from "#/features/invoices/calculate";
import { CorrectInvoiceDialog } from "#/features/invoices/components/correct-invoice-dialog";
import { DeliveryUpgradeNotice } from "#/features/invoices/components/delivery-upgrade-notice";
import { GraceDeleteInvoiceControl } from "#/features/invoices/components/grace-delete-invoice-control";
import { InvoiceVersionHistory } from "#/features/invoices/components/invoice-version-history";
import { PaymentClaimsSection } from "#/features/invoices/components/payment-claims-section";
import { formatInvoiceDate, formatMoney } from "#/features/invoices/format";
import { buildInvoiceShareLinks } from "#/features/invoices/share-links";
import type { InvoiceRecord } from "#/features/invoices/types";
import { INVOICE_DOCUMENT_TYPE_LABELS } from "#/features/invoices/types";
import { useUnifiedAuth } from "#/lib/auth-hook";
import { useSupabaseSession } from "#/lib/supabase-session";
import { useWorkspaceDeliveryCapability } from "#/lib/use-delivery-capability";
import { isInvoiceIssued } from "#/server/data/invoice-numbering";
import { cancelSchedule, reschedule } from "#/server/data/invoices";
import { getInvoiceWorkspaceSettings } from "#/server/data/workspaces";

type Props = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	invoice: InvoiceRecord | null | undefined;
	onStatusChange?: (
		id: string,
		status: InvoiceRecord["status"],
		details?: { paidAt?: number; paymentReference?: string },
	) => Promise<void> | void;
	onRecordPayment?: (
		id: string,
		amount: number,
		reference?: string,
	) => Promise<void> | void;
	/**
	 * Editing belongs to the composer sheet, never this one. A draft viewed here
	 * hands the row id back so the list can close this sheet and open the
	 * composer.
	 */
	onEditDraft?: (invoiceId: string) => void;
};

type SubmissionGuidanceResponse = {
	ok: boolean;
	status?: string;
	rejectionGuidance?: { code: string; fix: string } | null;
	error?: string;
};

function formatDate(value: string) {
	return formatInvoiceDate(value, "ng");
}

// Thin adapter: maps an invoice record onto the shared, pure link builder.
// Link formatting/encoding lives only in `buildInvoiceShareLinks`.
function invoiceShareLinks(invoice: InvoiceRecord) {
	const origin = typeof window !== "undefined" ? window.location.origin : "";
	return buildInvoiceShareLinks({
		token: invoice.token,
		origin,
		invoiceNumber: invoice.invoiceNumber,
		customerName: invoice.customerName,
		documentType: invoice.documentType,
		amountLabel: formatMoney(invoice.total, invoice.currency),
	});
}

async function readSendEmailPayload(response: Response) {
	const body = await response.text();
	if (!body) return {};

	try {
		return JSON.parse(body) as { ok?: boolean; error?: string };
	} catch {
		const message = body
			.replace(/<[^>]*>/g, " ")
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 240);
		return { error: message || undefined };
	}
}

function withDerivedCompliance(invoice: InvoiceRecord): InvoiceRecord {
	const existingCompliance = invoice.compliance;
	const seller = {
		...existingCompliance?.seller,
		legalName:
			existingCompliance?.seller?.legalName ||
			existingCompliance?.seller?.tradingName ||
			"Invoicly Workspace",
		tradingName:
			existingCompliance?.seller?.tradingName ??
			existingCompliance?.seller?.legalName ??
			"Invoicly Workspace",
		countryCode: (existingCompliance?.seller?.countryCode ??
			"NG") as JurisdictionCode,
	};
	const buyer = {
		...existingCompliance?.buyer,
		legalName:
			existingCompliance?.buyer?.legalName || invoice.customerName || "Client",
		countryCode: (existingCompliance?.buyer?.countryCode ??
			"NG") as JurisdictionCode,
	};
	const withholding =
		existingCompliance?.withholding ??
		(existingCompliance?.withholdingTaxPreset
			? legacyWithholdingSelectionFromPreset(
					existingCompliance.withholdingTaxPreset,
				)
			: defaultWithholdingSelection());
	const compliance = calculateInvoiceCompliance({
		seller,
		buyer,
		sellerTaxStatus: (existingCompliance?.sellerTaxStatus ??
			"vat_registered") as SellerTaxStatus,
		placeOfSupply: (existingCompliance?.placeOfSupply ??
			buyer.countryCode ??
			"NG") as JurisdictionCode,
		currency: invoice.currency,
		taxRuleSetVersion:
			existingCompliance?.taxRuleSetVersion ?? NIGERIA_TAX_RULE_SET_VERSION,
		taxTreatment: (existingCompliance?.taxTreatment ??
			defaultTaxTreatmentForSellerTaxStatus(
				(existingCompliance?.sellerTaxStatus ??
					"vat_registered") as SellerTaxStatus,
			)) as TaxTreatment,
		taxRate: existingCompliance?.taxRate,
		taxLabel: existingCompliance?.taxLabel,
		withholding,
		withholdingTaxPreset: existingCompliance?.withholdingTaxPreset,
		lineItems: invoice.lineItems,
	});

	return {
		...invoice,
		compliance: {
			...compliance,
			seller,
			buyer,
		},
	};
}

function Section({
	title,
	subtitle,
	children,
}: {
	title: string;
	subtitle?: string;
	children: ReactNode;
}) {
	return (
		<section className="ui-panel rounded-lg border border-rule bg-paper-2">
			<div className="border-b border-rule px-5 py-4">
				<h3 className="text-sm font-medium text-ink">{title}</h3>
				{subtitle ? (
					<p className="mt-1 text-sm text-ink-2">{subtitle}</p>
				) : null}
			</div>
			<div className="px-5 py-5">{children}</div>
		</section>
	);
}

function Field({
	label,
	children,
	htmlFor,
}: {
	label: string;
	children: ReactNode;
	htmlFor?: string;
}) {
	// Associate the visible label with its control. When the control is a single
	// element and the caller did not supply an id, inject a generated one so the
	// label does not point at nothing (the previous `FieldLabel` div gave screen
	// readers no programmatic association at all).
	const generatedId = useId();
	const controlId = htmlFor ?? generatedId;
	const control =
		htmlFor || !isValidElement(children)
			? children
			: cloneElement(children as ReactElement<{ id?: string }>, {
					id: controlId,
				});

	return (
		<div>
			<label
				htmlFor={controlId}
				className="mb-2 block text-xs font-medium text-ink-2"
			>
				{label}
			</label>
			{control}
		</div>
	);
}

function CompactMetric({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-md border border-rule bg-paper px-3 py-3">
			<div className="text-xs text-ink-3">{label}</div>
			<div className="mt-2 text-base font-medium text-ink">{value}</div>
		</div>
	);
}

/**
 * READ-ONLY presentation for any invoice opened in this sheet. Editing lives
 * in the composer sheet, so this surface only reads the document back: the
 * same values the old inline editor held, rendered as a description list with
 * no inputs, selects, drag handles, or add/remove controls.
 */
function ReadOnlyField({ label, value }: { label: string; value: ReactNode }) {
	const display =
		value === null || value === undefined || value === "" ? "—" : value;
	return (
		<div className="min-w-0">
			<dt className="text-xs font-medium text-ink-2">{label}</dt>
			<dd className="mt-1 break-words text-sm text-ink">{display}</dd>
		</div>
	);
}

function optionLabel<T extends string>(
	options: ReadonlyArray<{ value: T; label: string }>,
	value: T | null | undefined,
): string {
	return (
		options.find((option) => option.value === value)?.label ?? value ?? "—"
	);
}

function editorDocToPlainText(notes: InvoiceRecord["notes"]): string {
	if (!notes) return "";
	if (typeof notes === "string") return notes.trim();
	return notes.content
		.map((node) =>
			(node.content ?? []).map((inline) => inline.text ?? "").join(""),
		)
		.filter((line) => line.trim().length > 0)
		.join("\n")
		.trim();
}

/**
 * The three document sections ("Invoice details", "Nigeria compliance", "Line
 * items") rendered read-only for drafts and issued invoices alike. No invoice
 * opened in this sheet can be edited here; the composer owns writing.
 */
function DraftDocumentSummary({ draft }: { draft: InvoiceRecord }) {
	const compliance = draft.compliance;
	const currency = draft.currency.trim().toUpperCase();
	const sellerTaxStatus =
		compliance?.sellerTaxStatus ?? ("vat_registered" as SellerTaxStatus);
	const taxTreatment = compliance?.taxTreatment ?? ("none" as TaxTreatment);
	const withholdingCategory = compliance?.withholding?.category ?? "none";

	return (
		<>
			<Section
				title="Invoice details"
				subtitle="Core billing information and dates."
			>
				<div className="mb-5 grid gap-3 @sm:grid-cols-2 @2xl:grid-cols-4">
					<CompactMetric
						label="Issue date"
						value={formatDate(draft.issueDate)}
					/>
					<CompactMetric label="Due date" value={formatDate(draft.dueDate)} />
					<CompactMetric label="Status" value={draft.status.toUpperCase()} />
					<CompactMetric
						label="Total"
						value={formatMoney(invoiceTotal(draft), draft.currency)}
					/>
				</div>

				<dl className="grid min-w-0 gap-4 @sm:grid-cols-2">
					<ReadOnlyField label="Invoice number" value={draft.invoiceNumber} />
					<ReadOnlyField
						label="Customer name"
						value={draft.customerName || "Unassigned"}
					/>
					<ReadOnlyField
						label="Customer PO number"
						value={draft.customerPoNumber || "—"}
					/>
					<ReadOnlyField label="Currency" value={currency} />
					<ReadOnlyField label="Template" value={draft.template} />
				</dl>

				{currency !== "NGN" ? (
					<p className="mt-3 text-xs text-ink-3">
						{draft.exchangeRate
							? `NGN rate captured at issue: ${formatMoney(
									draft.exchangeRate,
									"NGN",
								)} per 1 ${currency}${
									draft.exchangeRateSource
										? ` · ${draft.exchangeRateSource}`
										: ""
								}${
									draft.exchangeRateCapturedAt
										? ` · ${new Date(
												draft.exchangeRateCapturedAt,
											).toLocaleDateString("en-NG")}`
										: ""
								}`
							: "The live NGN rate is captured when this invoice is issued. NGN figures are for reporting and tax only."}
					</p>
				) : null}
			</Section>

			<Section
				title="Nigeria compliance"
				subtitle="TIN, VAT, WHT, and settlement guidance for this invoice."
			>
				<dl className="grid gap-4 @sm:grid-cols-2">
					<ReadOnlyField
						label="Seller TIN"
						value={compliance?.seller?.taxId || "Not provided"}
					/>
					<ReadOnlyField
						label="CAC RC Number"
						value={compliance?.seller?.rcNumber || "Not provided"}
					/>
					<ReadOnlyField
						label="Buyer TIN"
						value={compliance?.buyer?.taxId || "Not provided"}
					/>
					<ReadOnlyField
						label="Buyer email for reminders"
						value={compliance?.buyer?.email || "Not provided"}
					/>
					<ReadOnlyField
						label="Seller country"
						value={optionLabel(
							JURISDICTION_OPTIONS,
							compliance?.seller?.countryCode,
						)}
					/>
					<ReadOnlyField
						label="Buyer country"
						value={optionLabel(
							JURISDICTION_OPTIONS,
							compliance?.buyer?.countryCode,
						)}
					/>
					<ReadOnlyField
						label="Seller tax status"
						value={optionLabel(SELLER_TAX_STATUS_OPTIONS, sellerTaxStatus)}
					/>
					<ReadOnlyField
						label="Tax treatment"
						value={optionLabel(TAX_TREATMENT_OPTIONS, taxTreatment)}
					/>
					<ReadOnlyField
						label="VAT rate"
						value={`${compliance?.taxRate ?? 0}%`}
					/>
					<ReadOnlyField
						label="WHT category"
						value={optionLabel(
							WITHHOLDING_CATEGORY_OPTIONS,
							withholdingCategory,
						)}
					/>
					<ReadOnlyField
						label="WHT recipient type"
						value={optionLabel(
							WITHHOLDING_ENTITY_TYPE_OPTIONS,
							compliance?.withholding?.recipientEntityType,
						)}
					/>
					<ReadOnlyField
						label="WHT residency"
						value={optionLabel(
							WITHHOLDING_RESIDENCY_OPTIONS,
							compliance?.withholding?.recipientResidency,
						)}
					/>
				</dl>

				<div className="mt-5 grid gap-3 @sm:grid-cols-2 @2xl:grid-cols-4">
					<CompactMetric
						label="Subtotal"
						value={formatMoney(compliance?.subtotal ?? 0, draft.currency)}
					/>
					<CompactMetric
						label={`${compliance?.taxLabel ?? "VAT"} (${compliance?.taxRate ?? 0}%)`}
						value={formatMoney(compliance?.totalTax ?? 0, draft.currency)}
					/>
					<CompactMetric
						label={`${compliance?.withholdingTaxLabel ?? "WHT"} (${compliance?.withholdingTaxRate ?? 0}%)`}
						value={formatMoney(
							-(compliance?.withholdingTaxAmount ?? 0),
							draft.currency,
						)}
					/>
					<CompactMetric
						label="Net amount payable"
						value={formatMoney(
							compliance ? netPayableFromCompliance(compliance) : 0,
							draft.currency,
						)}
					/>
				</div>

				{compliance?.regulatoryNotice ? (
					<div className="mt-4 rounded-md border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
						{compliance.regulatoryNotice}
					</div>
				) : null}

				{compliance?.warnings.length ? (
					<div className="mt-4 flex flex-wrap gap-2">
						{compliance.warnings.map((warning) => (
							<span
								key={warning}
								className="inline-flex rounded-full border border-warn-line bg-warn-soft px-2.5 py-1 text-[11px] text-warn"
							>
								{warning.replaceAll("_", " ")}
							</span>
						))}
					</div>
				) : null}
			</Section>

			<Section
				title="Line items"
				subtitle="Read-only summary of the invoice lines."
			>
				<ul className="divide-y divide-rule">
					{draft.lineItems.map((item) => (
						<li
							key={item.id}
							className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
						>
							<div className="min-w-0">
								<p className="break-words text-sm font-medium text-ink">
									{item.name || "Untitled item"}
								</p>
								<p className="mt-1 text-xs text-ink-3">
									{item.quantity} × {formatMoney(item.price, draft.currency)}
								</p>
							</div>
							<span className="font-num text-sm font-medium text-ink tabular-nums">
								{formatMoney(item.quantity * item.price, draft.currency)}
							</span>
						</li>
					))}
				</ul>

				<div className="mt-4 w-full max-w-[260px] space-y-2 rounded-md border border-rule bg-paper px-4 py-3">
					<div className="flex items-center justify-between text-sm text-ink-2">
						<span>Subtotal</span>
						<span className="text-ink">
							{formatMoney(compliance?.subtotal ?? 0, draft.currency)}
						</span>
					</div>
					{(compliance?.totalTax ?? 0) > 0 ? (
						<div className="flex items-center justify-between text-sm text-ink-2">
							<span>
								{compliance?.taxLabel ?? "VAT"} ({compliance?.taxRate ?? 0}%)
							</span>
							<span className="text-ink">
								{formatMoney(compliance?.totalTax ?? 0, draft.currency)}
							</span>
						</div>
					) : null}
					{(compliance?.withholdingTaxAmount ?? 0) > 0 ? (
						<div className="flex items-center justify-between text-sm text-ink-2">
							<span>
								{compliance?.withholdingTaxLabel ?? "WHT"} (
								{compliance?.withholdingTaxRate ?? 0}%)
							</span>
							<span className="text-ink">
								-
								{formatMoney(
									compliance?.withholdingTaxAmount ?? 0,
									draft.currency,
								)}
							</span>
						</div>
					) : null}
					<div className="flex items-center justify-between border-t border-rule pt-2 text-sm">
						<span className="text-ink-2">Net payable</span>
						<span className="text-lg font-semibold text-ink">
							{formatMoney(invoiceTotal(draft), draft.currency)}
						</span>
					</div>
				</div>
			</Section>
		</>
	);
}

function DraftNotesReadOnly({ draft }: { draft: InvoiceRecord }) {
	const paymentDetails = draft.paymentDetails?.trim() ?? "";
	const internalNote = editorDocToPlainText(draft.notes);
	return (
		<>
			<dl className="grid gap-4 @sm:grid-cols-2">
				<ReadOnlyField
					label="Payment details"
					value={
						paymentDetails ? (
							<span className="whitespace-pre-wrap">{paymentDetails}</span>
						) : (
							"Not provided"
						)
					}
				/>
				<ReadOnlyField
					label="Internal note"
					value={
						internalNote ? (
							<span className="whitespace-pre-wrap">{internalNote}</span>
						) : (
							"Not provided"
						)
					}
				/>
			</dl>
			{draft.currency.trim().toUpperCase() !== "NGN" ? (
				<p className="mt-3 text-xs text-warn">
					{NIGERIA_FOREIGN_CURRENCY_WARNING}
				</p>
			) : null}
		</>
	);
}

function ScheduledSendControls({
	rescheduleAt,
	onRescheduleAtChange,
	onReschedule,
	onCancelSchedule,
}: {
	rescheduleAt: string;
	onRescheduleAtChange: (value: string) => void;
	onReschedule: () => void;
	onCancelSchedule: () => void;
}) {
	return (
		<div className="mt-3 space-y-2 rounded-md border border-brand-line bg-brand-soft p-3">
			<div className="flex flex-wrap items-end gap-2">
				<label className="text-xs text-ink-3">
					Scheduled send time
					<input
						aria-label="Reschedule invoice"
						type="datetime-local"
						min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
						value={rescheduleAt}
						onChange={(event) => onRescheduleAtChange(event.target.value)}
						className="mt-1 block h-9 rounded-md border border-rule bg-paper px-2 text-sm text-ink"
					/>
				</label>
				<Button
					type="button"
					onClick={onReschedule}
					disabled={!rescheduleAt}
					className="h-9"
				>
					Reschedule
				</Button>
				<Button
					type="button"
					variant="ghost"
					onClick={onCancelSchedule}
					className="h-9 border border-danger-line text-danger"
				>
					Cancel schedule
				</Button>
			</div>
		</div>
	);
}

function InvoiceDetailsLoader() {
	return (
		<div
			role="status"
			aria-label="Loading invoice details"
			className="flex min-h-[60vh] items-center justify-center"
		>
			<Spinner size={28} className="text-brand !stroke-brand" />
		</div>
	);
}

export function InvoiceDetailsSheet({
	open,
	onOpenChange,
	invoice,
	onStatusChange,
	onRecordPayment,
	onEditDraft,
}: Props) {
	const authState = useUnifiedAuth();
	const userId = authState.data?.user?.id;
	const { client: supabaseClient } = useSupabaseSession(userId);
	// M2: the WORKSPACE's delivery capability, read from the server so a member
	// of a Pro workspace is not shown the upgrade notice their owner does not
	// need. The server refuses a send the plan does not cover; the UI mirrors it.
	const {
		allowed: canDeliver,
		isPending: deliveryPending,
		isError: deliveryError,
		refetch: refetchDelivery,
	} = useWorkspaceDeliveryCapability();
	const requireSupabase = () => {
		if (!supabaseClient || !userId) throw new Error("Session unavailable");
		return { client: supabaseClient, userId };
	};
	const workspaceQuery = useQuery({
		queryKey: ["invoice-details-workspace", userId],
		queryFn: () => {
			const context = requireSupabase();
			return getInvoiceWorkspaceSettings(context.client, context.userId);
		},
		enabled: Boolean(supabaseClient && userId),
	});
	const workspace = workspaceQuery.data;
	// H1: the correction and grace-delete RPCs require role owner|member (a
	// read-only viewer is refused at the database). Hide the write controls once
	// the role resolves to `viewer` so the UI never offers a refused write; the
	// version history stays visible to every member. While the role is still
	// loading (`undefined`) the controls show, exactly as before, and the
	// database refuses a viewer who reaches them.
	const isViewer = workspace?.role === "viewer";
	const submissionGuidanceQuery = useQuery({
		queryKey: ["invoice-submission-guidance", userId, invoice?.id],
		queryFn: async () => {
			const response = await fetch(
				`/api/invoice/submission/${encodeURIComponent(invoice!.id)}`,
				{ credentials: "include" },
			);
			const payload = (await response.json()) as SubmissionGuidanceResponse;
			if (!response.ok || !payload.ok) {
				throw new Error(payload.error ?? "Could not load sandbox status.");
			}
			return payload;
		},
		enabled:
			isEInvoicingEnabled() &&
			Boolean(open && invoice?.id && supabaseClient && userId),
	});
	const [draft, setDraft] = useState<InvoiceRecord | null>(
		invoice ? withDerivedCompliance(invoice) : null,
	);
	const [recipientEmail, setRecipientEmail] = useState("");
	const [paymentReference, setPaymentReference] = useState("");
	const [isSendingEmail, setIsSendingEmail] = useState(false);
	const [isSubmittingEInvoice, setIsSubmittingEInvoice] = useState(false);
	const [submissionScenario, setSubmissionScenario] =
		useState<MockScenario>("success");
	const [submissionError, setSubmissionError] = useState<string | null>(null);
	const [submissionMessage, setSubmissionMessage] = useState<string | null>(
		null,
	);
	const [rescheduleAt, setRescheduleAt] = useState("");
	const [emailStatus, setEmailStatus] = useState<string | null>(null);
	const [showPayment, setShowPayment] = useState(false);
	// Voiding an issued invoice is irreversible (corrections are credit notes),
	// so it asks first instead of flipping the status on one click (UX-08).
	const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

	useEffect(() => {
		const normalizedInvoice = invoice ? withDerivedCompliance(invoice) : null;
		setDraft(normalizedInvoice);
		setEmailStatus(null);
		setRecipientEmail(normalizedInvoice?.compliance?.buyer?.email ?? "");
		setRescheduleAt(
			normalizedInvoice?.scheduledAt
				? new Date(normalizedInvoice.scheduledAt).toISOString().slice(0, 16)
				: "",
		);
		setPaymentReference(normalizedInvoice?.paymentReference ?? "");
		setShowPayment(Boolean(normalizedInvoice?.paymentReference));
	}, [invoice]);

	useEffect(() => {
		if (!workspace) return;
		setDraft((prev) => {
			if (!prev || prev.compliance?.sellerTaxStatus) return prev;
			return withDerivedCompliance({
				...prev,
				compliance: prev.compliance
					? {
							...prev.compliance,
							sellerTaxStatus:
								(workspace.sellerTaxStatus as SellerTaxStatus | undefined) ??
								"vat_registered",
							taxRuleSetVersion:
								workspace.taxRuleSetVersion ?? NIGERIA_TAX_RULE_SET_VERSION,
						}
					: prev.compliance,
			});
		});
	}, [workspace]);

	// M3b: the server already stored the correction; show the corrected document.
	const onCorrected = (corrected: InvoiceRecord) => {
		setDraft(corrected);
	};

	// M3b: a grace delete removed the row; close the sheet on the (now stale) id.
	const onGraceDeleted = () => {
		toast({ title: "Invoice deleted", variant: "success" });
		onOpenChange(false);
	};

	const onSendEmail = async () => {
		if (!draft) return;
		const to = recipientEmail.trim().toLowerCase();
		if (!/^\S+@\S+\.\S+$/.test(to)) {
			setEmailStatus("Enter a valid email address.");
			return;
		}

		setIsSendingEmail(true);
		setEmailStatus(null);

		try {
			const response = await fetch(
				`/api/invoice/send/${encodeURIComponent(draft.id)}`,
				{
					method: "POST",
					credentials: "include",
					headers: {
						"Content-Type": "application/json",
					},
					body: JSON.stringify({ to }),
				},
			);

			const payload = await readSendEmailPayload(response);
			if (!response.ok || !payload.ok) {
				setEmailStatus(
					payload.error ?? `Failed to send invoice email (${response.status}).`,
				);
				return;
			}

			setEmailStatus("Invoice email sent.");
		} catch (error) {
			setEmailStatus(
				error instanceof Error
					? error.message
					: "Failed to send invoice email.",
			);
		} finally {
			setIsSendingEmail(false);
		}
	};

	const onRunMockSubmission = async () => {
		if (!draft) return;
		setIsSubmittingEInvoice(true);
		setSubmissionError(null);
		setSubmissionMessage(null);
		try {
			const response = await fetch(
				`/api/invoice/submission/${encodeURIComponent(draft.id)}`,
				{
					method: "POST",
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ scenario: submissionScenario }),
				},
			);
			const payload = (await response.json()) as SubmissionGuidanceResponse & {
				message?: string;
				issues?: Array<{ message?: string }>;
				mockClearance?: { irn: string; qrPayload: string };
			};
			if (!response.ok || !payload.ok) {
				setSubmissionError(
					payload.issues
						?.map((issue) => issue.message)
						.filter(Boolean)
						.join(" ") ||
						payload.error ||
						"Could not run the mock sandbox submission.",
				);
				return;
			}
			setSubmissionMessage(payload.message ?? "Mock sandbox run completed.");
			if (payload.mockClearance) {
				setDraft((previous) =>
					previous
						? {
								...previous,
								fiscalization: {
									status: "mock_cleared",
									provider: "mock",
									environment: "sandbox",
									mock: true,
									mockIrn: payload.mockClearance?.irn,
									qrCodePayload: payload.mockClearance?.qrPayload,
								},
							}
						: previous,
				);
			}
			await submissionGuidanceQuery.refetch();
		} catch {
			setSubmissionError("Could not run the mock sandbox submission.");
		} finally {
			setIsSubmittingEInvoice(false);
		}
	};

	const onReschedule = async () => {
		if (!draft) return;
		try {
			const context = requireSupabase();
			await reschedule(context.client, context.userId, {
				invoiceId: draft.id,
				scheduledAt: new Date(rescheduleAt).toISOString(),
			});
			setDraft((p) =>
				p ? { ...p, scheduledAt: Date.parse(rescheduleAt) } : p,
			);
			toast({ title: "Invoice rescheduled", variant: "success" });
		} catch (error) {
			toast({
				title: "Could not reschedule",
				description: error instanceof Error ? error.message : "Try again.",
				variant: "error",
			});
		}
	};

	const onCancelSchedule = async () => {
		if (!draft) return;
		const context = requireSupabase();
		await cancelSchedule(context.client, context.userId, draft.id);
		setDraft((p) =>
			p ? { ...p, status: "draft", scheduledAt: undefined } : p,
		);
		toast({ title: "Schedule canceled", variant: "success" });
	};

	const activityItems = draft
		? [
				{
					id: "created",
					label: "Invoice created",
					meta: new Date(draft.createdAt).toLocaleDateString(),
					description: "Invoice record created.",
					icon: FileText,
				},
				...(draft.lifecycle?.sentAt
					? [
							{
								id: "sent",
								label: "Invoice sent",
								meta: new Date(draft.lifecycle.sentAt).toLocaleDateString(),
								description: "Invoice email submitted for delivery.",
								icon: Send,
							},
						]
					: []),
				...(draft.lifecycle?.emailDeliveredAt
					? [
							{
								id: "delivered",
								label: "Email delivered",
								meta: new Date(
									draft.lifecycle.emailDeliveredAt,
								).toLocaleDateString(),
								description: "Delivery provider accepted the invoice email.",
								icon: Send,
							},
						]
					: []),
				...(draft.lifecycle?.firstViewedAt
					? [
							{
								id: "viewed",
								label: "First viewed",
								meta: new Date(
									draft.lifecycle.firstViewedAt,
								).toLocaleDateString(),
								description: "Recipient opened the invoice.",
								icon: ExternalLink,
							},
						]
					: []),
				{
					id: "due",
					label: "Payment due",
					meta: formatDate(draft.dueDate),
					description: "Expected settlement date for this invoice.",
					icon: CalendarClock,
				},
				...(draft.lifecycle?.paymentReceivedAt
					? [
							{
								id: "paid",
								label: "Payment received",
								meta: new Date(
									draft.lifecycle.paymentReceivedAt,
								).toLocaleDateString(),
								description: "Payment confirmed.",
								icon: CheckCircle2,
							},
						]
					: []),
				{
					id: "status",
					label: "Current status",
					meta:
						draft.status === "partially-paid"
							? "PARTIALLY PAID"
							: draft.status.toUpperCase(),
					description: "Latest workflow state applied to this invoice.",
					icon: CheckCircle2,
				},
			]
		: [];

	// Editing belongs to the composer sheet (`onEditDraft`). This sheet only
	// reads the document back, for drafts and issued invoices alike; issued
	// invoices also keep their correction/version-history controls.
	const draftIssued = draft ? isInvoiceIssued(draft) : false;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					contentClassName="w-full sm:max-w-[680px] lg:max-w-[760px] p-0"
					className="flex h-full min-h-0 flex-col border-rule bg-paper p-0 text-ink bg-none"
					title={
						draft
							? `${draftIssued ? "Invoice" : "Edit"} ${draft.invoiceNumber}`
							: "Invoice details"
					}
				>
					{draft ? (
						<>
							<div className="border-b border-rule bg-paper px-6 py-5">
								<SheetHeader className="space-y-0 text-left">
									<div className="flex items-start justify-between gap-6">
										<div>
											<SheetTitle className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
												{
													INVOICE_DOCUMENT_TYPE_LABELS[
														draft.documentType ?? "standard"
													]
												}{" "}
												· {draft.invoiceNumber}
											</SheetTitle>
											<SheetDescription className="mt-2 text-sm text-ink-2">
												{draftIssued
													? "Issued invoice — read-only. Corrections are issued as a credit or debit note."
													: "Review this draft here, then open the composer to edit it."}
											</SheetDescription>
										</div>
										<div className="grid gap-1 text-right text-sm text-ink-2">
											<div>
												<span className="text-ink-3">Customer:</span>{" "}
												<span className="text-ink">
													{draft.customerName || "Unassigned"}
												</span>
											</div>
											<div>
												<span className="text-ink-3">Amount:</span>{" "}
												<span className="text-ink">
													{formatMoney(invoiceTotal(draft), draft.currency)}
												</span>
											</div>
										</div>
									</div>
								</SheetHeader>
							</div>

							<div className="@container flex-1 overflow-y-auto px-6 py-6">
								<div className="space-y-6">
									<DraftDocumentSummary draft={draft} />
									{draft.status === "scheduled" ? (
										<Section
											title="Scheduled send"
											subtitle="Change or cancel when this draft is sent."
										>
											<ScheduledSendControls
												rescheduleAt={rescheduleAt}
												onRescheduleAtChange={setRescheduleAt}
												onReschedule={() => void onReschedule()}
												onCancelSchedule={() => void onCancelSchedule()}
											/>
										</Section>
									) : null}

									<div className="grid gap-6 @2xl:grid-cols-2">
										<Section title="Status">
											<div className="space-y-3">
												<div className="rounded-md border border-rule bg-paper px-3 py-2 text-sm capitalize text-ink">
													{draft.status === "unpaid"
														? "sent"
														: draft.status.replace("-", " ")}
												</div>
												<div className="grid gap-2 @sm:grid-cols-2">
													<Button
														type="button"
														variant="ghost"
														disabled={!onRecordPayment || draft.balance <= 0}
														onClick={async () => {
															if (!onRecordPayment) return;
															try {
																await onRecordPayment(
																	draft.id,
																	draft.balance,
																	paymentReference.trim() || undefined,
																);
															} catch {
																// The route already toasted the reason; keep the sheet honest.
																return;
															}
															setDraft((prev) =>
																prev
																	? {
																			...prev,
																			paymentAmount: prev.total,
																			balance: 0,
																			status: "paid",
																			paymentReference:
																				paymentReference.trim() ||
																				prev.paymentReference,
																		}
																	: prev,
															);
														}}
														className="h-9 whitespace-nowrap rounded-md border border-brand-line bg-brand-soft px-3 text-sm font-medium text-brand-on-soft hover:bg-brand-soft hover:text-brand-on-soft"
													>
														Mark as paid
													</Button>
													<Button
														type="button"
														variant="ghost"
														disabled={
															!onStatusChange || draft.status === "canceled"
														}
														onClick={() => setCancelConfirmOpen(true)}
														className="h-9 rounded-md border border-danger-line bg-danger-soft px-3 text-sm text-danger hover:bg-danger-soft"
													>
														Cancel invoice
													</Button>
													<AlertDialog
														open={cancelConfirmOpen}
														onOpenChange={setCancelConfirmOpen}
													>
														<AlertDialogContent className="border-rule bg-paper-2 text-ink">
															<AlertDialogHeader>
																<AlertDialogTitle>
																	Cancel this invoice?
																</AlertDialogTitle>
																<AlertDialogDescription className="text-ink-3">
																	The invoice stays on record with its number,
																	but it can no longer be paid or edited.
																	Corrections are issued as a credit note — this
																	cannot be undone.
																</AlertDialogDescription>
															</AlertDialogHeader>
															<AlertDialogFooter>
																<AlertDialogCancel className="border-rule bg-transparent text-ink-2 hover:bg-paper-3">
																	Keep invoice
																</AlertDialogCancel>
																<AlertDialogAction
																	onClick={(event) => {
																		event.preventDefault();
																		if (!onStatusChange) return;
																		setCancelConfirmOpen(false);
																		void (async () => {
																			try {
																				await onStatusChange(
																					draft.id,
																					"canceled",
																				);
																			} catch {
																				// The route already toasted the reason; keep the sheet honest.
																				return;
																			}
																			setDraft((prev) =>
																				prev
																					? {
																							...prev,
																							status: "canceled",
																							canceledAt: Date.now(),
																						}
																					: prev,
																			);
																		})();
																	}}
																	className="bg-danger text-paper hover:bg-danger"
																>
																	Cancel invoice
																</AlertDialogAction>
															</AlertDialogFooter>
														</AlertDialogContent>
													</AlertDialog>
												</div>
											</div>
										</Section>

										<EInvoicingOnly>
											<Section title="E-invoicing sandbox">
												<div className="space-y-3">
													<p className="rounded-md border border-warning-line bg-warning-soft p-3 text-sm text-ink">
														<strong>MOCK SANDBOX — NOT NRS CLEARED.</strong> No
														invoice is submitted to or cleared by an external
														provider, NRS, or MBS.
													</p>
													<label
														htmlFor="mock-submission-scenario"
														className="block text-xs font-medium text-ink-2"
													>
														Mock result scenario
													</label>
													<select
														id="mock-submission-scenario"
														value={submissionScenario}
														onChange={(event) =>
															setSubmissionScenario(
																event.target.value as MockScenario,
															)
														}
														className="h-10 w-full rounded-md border border-rule bg-paper px-3 text-sm text-ink outline-none"
													>
														<option value="success">
															Accepted mock submission
														</option>
														<option value="rejection">
															Mock buyer TIN rejection
														</option>
														<option value="timeout">Mock timeout</option>
														<option value="duplicate">Mock duplicate</option>
														<option value="cleared">
															Mock-cleared demo artifacts
														</option>
													</select>
													<Button
														type="button"
														variant="ghost"
														disabled={
															isSubmittingEInvoice ||
															["completed", "rejected", "dead_letter"].includes(
																submissionGuidanceQuery.data?.status ?? "",
															)
														}
														onClick={onRunMockSubmission}
														className="h-9 rounded-md border border-rule bg-paper px-4 text-sm text-ink-2 hover:bg-paper-2 hover:text-ink"
													>
														{isSubmittingEInvoice
															? "Running mock scenario…"
															: "Run mock sandbox scenario"}
													</Button>
													{submissionGuidanceQuery.data?.status ? (
														<p className="text-xs text-ink-2">
															Stored sandbox status:{" "}
															{submissionGuidanceQuery.data.status}.
														</p>
													) : null}
													{submissionMessage ? (
														<p role="status" className="text-sm text-ink-2">
															{submissionMessage}
														</p>
													) : null}
													{submissionError ? (
														<p role="alert" className="text-sm text-danger">
															{submissionError}
														</p>
													) : null}
													{submissionGuidanceQuery.data?.rejectionGuidance ? (
														<div className="rounded-md border border-danger-line bg-danger-soft p-3 text-sm">
															<p className="font-medium text-danger">
																Invoice needs a fix
															</p>
															<p className="mt-1 text-ink-2">
																{
																	submissionGuidanceQuery.data.rejectionGuidance
																		.fix
																}
															</p>
														</div>
													) : null}
													{draft.fiscalization?.status === "mock_cleared" &&
													draft.fiscalization.mock === true &&
													draft.fiscalization.provider === "mock" ? (
														<div className="rounded-md border border-rule bg-paper-2 p-3 text-sm">
															<p className="font-semibold">
																MOCK SANDBOX — NOT NRS CLEARED
															</p>
															<p className="mt-1 text-ink-2">
																Mock IRN: {draft.fiscalization.mockIrn}
															</p>
														</div>
													) : null}
												</div>
											</Section>
										</EInvoicingOnly>

										<Section title="Share">
											{deliveryPending ? (
												<p className="text-xs text-ink-2">
													Checking your plan…
												</p>
											) : deliveryError ? (
												// H-4: a failed capability read must not read as
												// "delivery is paid" — a Pro workspace would be
												// told to upgrade by its own network error.
												<div className="flex flex-col items-start gap-2">
													<p role="alert" className="text-xs text-danger">
														Could not check your plan just now.
													</p>
													<Button
														type="button"
														variant="ghost"
														onClick={() => {
															void refetchDelivery();
														}}
														className="h-8 rounded-md border border-rule bg-paper px-3 text-xs text-ink-2 hover:bg-paper-2 hover:text-ink"
													>
														Retry
													</Button>
												</div>
											) : !canDeliver ? (
												<DeliveryUpgradeNotice />
											) : (
												<div className="space-y-3">
													<div>
														<label
															htmlFor="invoice-share-recipient-email"
															id="invoice-share-recipient-email-label"
															className="mb-2 block text-xs font-medium text-ink-2"
														>
															Recipient email
														</label>
														<div className="flex gap-2">
															<Input
																id="invoice-share-recipient-email"
																value={recipientEmail}
																onChange={(event) =>
																	setRecipientEmail(event.target.value)
																}
																type="email"
																placeholder="client@email.com"
																className="h-10 rounded-md border-rule bg-paper text-ink"
															/>
															<Button
																type="button"
																onClick={onSendEmail}
																disabled={isSendingEmail}
																variant="ghost"
																aria-label="Send invoice email"
																title="Send invoice email"
																aria-describedby="invoice-share-recipient-email-label"
																className="h-10 rounded-md border border-rule bg-paper px-3 hover:bg-paper-2"
															>
																{isSendingEmail ? (
																	<Spinner size={16} />
																) : (
																	<Send className="h-4 w-4" />
																)}
															</Button>
														</div>
														{emailStatus ? (
															<p className="mt-2 text-xs text-ink-2">
																{emailStatus}
															</p>
														) : null}
													</div>

													{draft.token ? (
														<div className="flex flex-wrap gap-2">
															<a
																href={invoiceShareLinks(draft).telegramHref}
																target="_blank"
																rel="noreferrer"
																aria-label="Share on Telegram"
																title="Share on Telegram"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<FaTelegram className="h-4 w-4" />
															</a>
															<a
																href={invoiceShareLinks(draft).whatsappHref}
																target="_blank"
																rel="noreferrer"
																aria-label="Share on WhatsApp"
																title="Share on WhatsApp"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<FaWhatsapp className="h-4 w-4" />
															</a>
															<button
																type="button"
																onClick={async () => {
																	const links = invoiceShareLinks(draft);
																	if (navigator.share) {
																		const label =
																			INVOICE_DOCUMENT_TYPE_LABELS[
																				draft.documentType ?? "standard"
																			];
																		await navigator.share({
																			title: `${label} ${draft.invoiceNumber}`,
																			text: `${label} ${draft.invoiceNumber} for ${draft.customerName}`,
																			url: links.publicUrl,
																		});
																		return;
																	}
																	await navigator.clipboard.writeText(
																		links.publicUrl,
																	);
																}}
																aria-label="Share invoice link"
																title="Share invoice link"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<Share2 className="h-4 w-4" />
															</button>
															<button
																type="button"
																onClick={() =>
																	window.open(
																		`/i/${draft.token}`,
																		"_blank",
																		"noopener,noreferrer",
																	)
																}
																aria-label="Open invoice in new tab"
																title="Open invoice in new tab"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<ExternalLink className="h-4 w-4" />
															</button>
															<button
																type="button"
																onClick={() =>
																	void navigator.clipboard.writeText(
																		invoiceShareLinks(draft).publicUrl,
																	)
																}
																aria-label="Copy invoice link"
																title="Copy invoice link"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<Copy className="h-4 w-4" />
															</button>
															<a
																href={`/api/invoice/download/${encodeURIComponent(draft.token)}`}
																target="_blank"
																rel="noreferrer"
																aria-label="Download invoice PDF"
																title="Download invoice PDF"
																className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
															>
																<ArrowDownToLine className="h-4 w-4" />
															</a>
														</div>
													) : (
														<p className="text-xs text-ink-2">
															The public link is created the first time this
															invoice is sent.
														</p>
													)}
												</div>
											)}
										</Section>
									</div>

									{isInvoiceIssued(draft) ? (
										<Section
											title="Corrections & history"
											subtitle="Correct this issued invoice in place, or review its stored versions."
										>
											<div className="space-y-5">
												{isViewer ? null : (
													<CorrectInvoiceDialog
														invoice={draft}
														client={supabaseClient}
														userId={userId}
														onCorrected={onCorrected}
													/>
												)}
												<InvoiceVersionHistory
													invoiceId={draft.id}
													currentVersion={draft.version ?? 1}
													client={supabaseClient}
													userId={userId}
												/>
												{isViewer ? null : (
													<GraceDeleteInvoiceControl
														invoice={draft}
														client={supabaseClient}
														userId={userId}
														onDeleted={onGraceDeleted}
													/>
												)}
											</div>
										</Section>
									) : null}

									<Section title="Payment">
										{!showPayment ? (
											<Button
												type="button"
												variant="ghost"
												onClick={() => setShowPayment(true)}
												className="h-9 rounded-md border border-rule bg-paper px-4 text-sm text-ink-2 hover:bg-paper-2 hover:text-ink"
											>
												Add payment details
											</Button>
										) : (
											<div className="grid gap-4">
												<Field label="Payment reference">
													<Input
														value={paymentReference}
														onChange={(event) =>
															setPaymentReference(event.target.value)
														}
														placeholder="Transfer ref, bank ref, or receipt no."
														className="h-10 rounded-md border-rule bg-paper text-ink"
													/>
													<p className="mt-2 text-xs text-ink-2">
														Enter the reference, then use “Mark as paid” in the
														Status section above.
													</p>
												</Field>
											</div>
										)}
									</Section>

									<PaymentClaimsSection invoice={draft} />

									<Section
										title="Notes"
										subtitle="Use Bank Name, Account Name, and a 10-digit account number for Nigerian transfers."
									>
										<DraftNotesReadOnly draft={draft} />
									</Section>

									<Section title="Activity">
										<div className="space-y-3">
											{activityItems.map((item) => {
												const Icon = item.icon;
												return (
													<div
														key={item.id}
														className="rounded-md border border-rule bg-paper px-3 py-3"
													>
														<div className="flex items-start justify-between gap-3">
															<div className="flex items-start gap-3">
																<div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-md border border-ok-line bg-brand-soft text-ok">
																	<Icon className="h-4 w-4" />
																</div>
																<div>
																	<p className="text-sm font-medium text-ink">
																		{item.label}
																	</p>
																	<p className="mt-1 text-xs text-ink-2">
																		{item.description}
																	</p>
																</div>
															</div>
															<p className="text-xs text-ink-3">{item.meta}</p>
														</div>
													</div>
												);
											})}
										</div>
									</Section>
								</div>
							</div>

							{!draftIssued ? (
								<div className="shrink-0 border-t border-rule bg-paper-2 px-6 py-4">
									<div className="flex flex-wrap items-center justify-between gap-4">
										<p className="text-sm text-ink-2">
											This draft is read-only here. Open the composer to change
											its details.
										</p>
										<Button
											type="button"
											onClick={() => onEditDraft?.(draft.id)}
											className="h-10 rounded-md bg-brand-hi px-4 text-sm font-medium text-brand-ink hover:brightness-90"
										>
											Edit invoice
										</Button>
									</div>
								</div>
							) : null}
						</>
					) : (
						<InvoiceDetailsLoader />
					)}
				</SheetContent>
			</Sheet>
		</>
	);
}
