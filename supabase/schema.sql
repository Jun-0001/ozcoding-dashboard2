-- HCP Payment-Prescribing Dashboard: Supabase schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run.

create table if not exists public.open_payments (
  id bigint generated always as identity primary key,
  covered_recipient_npi text,
  recipient_first_name text,
  recipient_last_name text,
  recipient_city text,
  recipient_state text,
  covered_recipient_type text,
  recipient_primary_type text,
  recipient_specialty text,
  submitting_manufacturer text,
  payment_manufacturer text,
  payment_amount_usd numeric,
  date_of_payment text,
  payment_count integer,
  payment_form text,
  payment_nature text,
  physician_ownership_indicator text,
  third_party_payment_indicator text,
  related_product_indicator text,
  product_1 text,
  product_2 text,
  product_3 text,
  product_4 text,
  product_5 text,
  record_id text,
  dispute_status text,
  program_year text,
  payment_publication_date text
);

create table if not exists public.part_d_prescriber (
  id bigint generated always as identity primary key,
  prscrbr_npi text,
  prscrbr_last_org_name text,
  prscrbr_first_name text,
  prscrbr_city text,
  prscrbr_state_abrvtn text,
  prscrbr_state_fips text,
  prscrbr_type text,
  prscrbr_type_src text,
  brnd_name text,
  gnrc_name text,
  tot_clms numeric,
  tot_30day_fills numeric,
  tot_day_suply numeric,
  tot_drug_cst numeric,
  tot_benes numeric,
  ge65_sprsn_flag text,
  ge65_tot_clms numeric,
  ge65_tot_30day_fills numeric,
  ge65_tot_drug_cst numeric,
  ge65_tot_day_suply numeric,
  ge65_bene_sprsn_flag text,
  ge65_tot_benes numeric
);

create index if not exists idx_open_payments_npi on public.open_payments (covered_recipient_npi);
create index if not exists idx_part_d_npi on public.part_d_prescriber (prscrbr_npi);

-- Row Level Security: the dashboard reads with the public "publishable" (anon) key,
-- so we need an explicit read-only policy. No write policy is created for anon,
-- so the browser can only ever SELECT, never modify data.
alter table public.open_payments enable row level security;
alter table public.part_d_prescriber enable row level security;

drop policy if exists "public read open_payments" on public.open_payments;
create policy "public read open_payments" on public.open_payments
  for select to anon, authenticated using (true);

drop policy if exists "public read part_d_prescriber" on public.part_d_prescriber;
create policy "public read part_d_prescriber" on public.part_d_prescriber
  for select to anon, authenticated using (true);
