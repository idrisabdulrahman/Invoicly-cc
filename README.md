<p align="center">
  <img src="public/invoicly-lockup-horizontal-light.svg" alt="Invoicly" width="220" />
</p>

<h1 align="center">From first draft to paid invoice, with a clear trail.</h1>

<p align="center">
  Invoicly brings invoicing, customer details, payment follow-ups, and finance records into one focused workspace for Nigerian businesses.
</p>

<p align="center">
  <a href="#what-you-can-do">Explore the product</a> ·
  <a href="#try-it-locally">Run it locally</a> ·
  <a href="#plans-and-trial">Plans</a>
</p>

<p align="center">
  <img src="docs/images/invoice-lifecycle.svg" alt="Invoice lifecycle: draft and validation, customer delivery, then payment tracking" width="100%" />
</p>

## What you can do

Invoicly keeps the everyday work around an invoice together:

- Create standard, pro-forma, credit-note, and debit-note documents with customer and product details.
- Review line items, tax categories, totals, payment terms, and due dates before delivery.
- Share a customer-safe invoice page, download a PDF, or send an invoice by email.
- Track payments, collect online through Bachs where the workspace is enabled for the pilot, and see what remains outstanding.
- Record part payments against an invoice, and let a buyer mark an invoice as paid by transfer for you to confirm.
- Schedule reminders and recurring invoices, then review the reminder and delivery history.
- Keep clients, products, and a sales pipeline; log expenses; review reports and per-client statements.
- Export invoice and tax summaries for your accountant (tax summary CSV, customer ledger CSV, QuickBooks CSV), and invite an accountant as a read-only viewer.

## Payments

A public invoice can be paid two independent ways:

- **Bank transfer to the seller's own account.** The seller's bank details appear on the invoice; the buyer transfers directly and taps "I've paid", which the seller confirms. No processor is involved.
- **Online collection through Bachs (pilot).** Bank transfer collection is in pilot and switches on per workspace as Bachs accounts are verified. Where the workspace has been enabled with a connected Bachs account, the invoice offers a "Pay invoice by bank transfer" button. Bachs hosts the checkout, takes an NGN bank transfer, and a webhook settles the invoice. The money collects into the seller's Bachs balance and is paid out to their bank; Bachs charges ₦50 per NGN payout. Invoicly takes no commission.

Per-seller accounts live in `workspace_payment_accounts` (one connected account per workspace). `BACHS_SINGLE_ACCOUNT_MODE` is a development-only flag that permits the single account in the env set, bound to one workspace.

## Plans and trial

| Plan | Price | Adds |
| --- | --- | --- |
| Starter | ₦6,000 for 30 days, or ₦57,600 for 12 months | Delivery (email send, public link, hosted PDF), recurring invoices, reminders, payment tracking, CSV exports |
| Pro | ₦14,000 for 30 days, or ₦134,400 for 12 months | Everything in Starter, plus team roles (accountant viewer, members) and optional AI draft line items |

- Every account starts with 14 days or 10 invoices free, no card required.
- Plans are one-time naira payments: no auto-renew. When a period ends the workspace becomes read-only, while reading, exports, switching plans and deleting keep working.
- Bachs has no NGN recurring rail, so neither period is a subscription. The per-month figures on the pricing page are equivalents, not instalments.

## E-invoicing (disabled by default)

The repository carries e-invoicing groundwork — structured invoice data, validation, lifecycle states, an audit trail, a retryable submission queue, and a provider adapter — behind `EINVOICING_ENABLED` (default off). It is not offered to users. It is not NRS-certified and does not submit invoices to the NRS or MBS. The scope is in [docs/e-invoicing/SPEC.md](docs/e-invoicing/SPEC.md).

## What sits behind the workspace

The browser talks to the TanStack Start application. Server routes verify the session and workspace before reading or changing business data. Supabase Postgres holds the data with row-level security, and Better Auth is the identity system.

## Built with

- TanStack Start and TanStack Router
- React 19, TypeScript, and Vite
- Supabase Postgres and Better Auth
- Tailwind CSS 4
- Vitest, Biome, and Playwright
- Nitro on Cloudflare Workers with static assets

## Try it locally

### You will need

- Node.js 22 or newer
- pnpm 10.32.1
- A Supabase project or local Supabase stack
- Better Auth and database environment settings

### Start the app

```bash
corepack enable
pnpm install
cp .env.example .env.local
```

Fill in the Supabase URL and keys, Better Auth secret and URL, database connection, and the server-side signing settings described in `.env.example`. Add Resend credentials only when you want to exercise email delivery. Bachs is optional: configure exactly one env set (sandbox or live), never both — a mixed set fails closed. Keep secrets out of commits and screenshots.

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful checks

```bash
pnpm test          # Unit and integration tests
pnpm typecheck     # TypeScript
pnpm check         # Biome lint and formatting checks
pnpm test:e2e      # Playwright end-to-end tests
pnpm build:worker  # Cloudflare Workers production build
pnpm deploy:worker # Build and deploy the Worker
```

The live Supabase tests need a separately configured test project and are not run by `pnpm test`; they are gated behind `A10_LIVE=1`.

## Project status

Invoicly is live at [invoicly.cv](https://invoicly.cv). Invoicing, delivery, reminders, recurring invoices, compliance fields, exports, team roles, and AI drafting are shipped. Online collection through Bachs is in pilot and switches on per workspace as Bachs accounts are verified; it requires a connected Bachs account, and the single-account pilot path is behind `BACHS_SINGLE_ACCOUNT_MODE`.

Invoicly stays focused on invoicing, billing, payments, customers, delivery, Nigerian tax context, and lightweight product tools that support selling. It is not an ERP, warehouse, procurement, or payroll system.

## Contributing

Before changing product behavior, read the relevant section of the docs under `docs/`. Keep tests on mocks; do not send real invoices, email, or provider requests from tests.

## License

No open-source license is currently provided. All rights are reserved by the project owner.
