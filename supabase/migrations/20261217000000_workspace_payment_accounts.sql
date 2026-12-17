-- Per-seller Bachs account binding.
--
-- Online collection used a single Bachs account configured in the Worker env and
-- bound to one workspace (BACHS_*_WORKSPACE_ID), so only that workspace could be
-- paid online. Publishing to more than one seller needs the account each
-- workspace's collections settle to, stored next to the workspace rather than in
-- the env.
--
-- Server-only, following integration_connections: no grants to anon or
-- authenticated and no policies. `external_account_id` is not a credential — the
-- API key stays in the Worker's env — but nothing in the browser needs it, and a
-- table with no client path cannot leak it by accident.
--
-- Onboarding (creating or linking the Bachs Connect account) is not built yet, so
-- this table starts empty and `resolveBachsSeller` keeps failing closed: an
-- unbound workspace is offered its own bank details only.
--
-- Reversal:
--   drop table public.workspace_payment_accounts;

create table public.workspace_payment_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  provider text not null check (provider in ('bachs')),
  status text not null default 'pending'
    check (status in ('pending', 'connected', 'error')),
  external_account_id text not null check (external_account_id ~ '^acct_'),
  product_id text check (product_id is null or product_id ~ '^prod_'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One account per provider per workspace: two would make settlement ambiguous.
  unique (workspace_id, provider)
);

create index workspace_payment_accounts_workspace_idx
  on public.workspace_payment_accounts (workspace_id);

alter table public.workspace_payment_accounts enable row level security;
revoke all on table public.workspace_payment_accounts from anon, authenticated;
