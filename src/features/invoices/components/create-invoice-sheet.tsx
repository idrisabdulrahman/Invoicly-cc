import { X } from "lucide-react";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
} from "#/components/ui/sheet";
import type { ImportedInvoiceDraft } from "#/features/invoices/import-spreadsheet";
import type {
	InvoiceDocumentType,
	InvoiceRecord,
} from "#/features/invoices/types";
import { CreateInvoicePanel } from "./create-invoice-panel";

type CreateInvoiceSheetProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated?: (invoiceId: string) => void;
	initialDraft?: ImportedInvoiceDraft | null;
	initialDocumentType?: InvoiceDocumentType;
	/** Edit mode: prefill the same sheet from an existing DRAFT invoice. */
	invoice?: InvoiceRecord | null;
	/** Called after an edit-mode save succeeds, with the invoice id. */
	onSaved?: (invoiceId: string) => void;
};

/**
 * One composer surface for both creation and draft editing. Editing reuses the
 * exact right-side sheet as New invoice (prefilled, with Save changes) instead
 * of maintaining a second inline edit form.
 */
export function CreateInvoiceSheet({
	open,
	onOpenChange,
	onCreated,
	initialDraft,
	initialDocumentType = "standard",
	invoice,
	onSaved,
}: CreateInvoiceSheetProps) {
	const isEditing = Boolean(invoice);
	const title = isEditing
		? `Edit ${invoice?.invoiceNumber ?? "invoice"}`
		: "Create invoice";

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				contentClassName="w-full p-0 md:p-0 sm:max-w-[600px]"
				className="flex h-full min-h-0 flex-col border-rule bg-paper p-0 text-ink"
				title={title}
			>
				<SheetHeader className="flex shrink-0 flex-row items-center justify-between gap-4 space-y-0 border-b border-rule px-5 py-3 text-left">
					<div className="min-w-0">
						{/* The dialog's accessible name comes from SheetContent's
						    SheetTitle; this visible label mirrors it for sighted users. */}
						<span
							aria-hidden="true"
							className="block truncate text-sm font-medium text-ink"
						>
							{title}
						</span>
						<SheetDescription className="sr-only">
							{isEditing
								? "Edit this draft invoice without leaving the list."
								: "Create a new invoice without leaving the dashboard."}
						</SheetDescription>
					</div>
					<button
						type="button"
						onClick={() => onOpenChange(false)}
						aria-label="Close invoice composer"
						title="Close"
						className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-rule bg-paper text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--color-focus)]"
					>
						<X className="h-4 w-4" />
					</button>
				</SheetHeader>
				<div className="min-h-0 flex-1">
					{!isEditing || invoice ? (
						<CreateInvoicePanel
							mode="sheet"
							onCreated={onCreated}
							initialDraft={initialDraft}
							initialDocumentType={initialDocumentType}
							initialInvoice={invoice ?? null}
							onSaved={onSaved}
						/>
					) : null}
				</div>
			</SheetContent>
		</Sheet>
	);
}
