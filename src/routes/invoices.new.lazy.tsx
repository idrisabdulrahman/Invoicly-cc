import { createLazyFileRoute } from "@tanstack/react-router";
import { CreateInvoicePanel } from "#/features/invoices/components/create-invoice-panel";
import { useCanWrite } from "#/lib/use-entitlement";

export const Route = createLazyFileRoute("/invoices/new")({
	component: NewInvoice,
});

function NewInvoice() {
	const canMutate = useCanWrite();
	return (
		<div className="mx-auto w-full max-w-[900px] px-0 pb-8 pt-2">
			<header className="mb-5">
				<h1 className="text-3xl text-ink">New invoice</h1>
				<p className="mt-2 max-w-[60ch] text-sm leading-6 text-ink-3">
					Compose the document, choose a client and a priced item, then preview
					it before saving.
				</p>
			</header>
			{canMutate ? (
				<CreateInvoicePanel mode="page" />
			) : (
				<p className="mt-6 rounded-md border border-warn-line bg-warn-soft px-4 py-3 text-sm leading-6 text-ink">
					Your free trial ended or you have reached the 10-invoice trial limit,
					so invoices cannot be created. Reading, exports, and workspace
					switching still work. Upgrade from Settings to resume.
				</p>
			)}
		</div>
	);
}
