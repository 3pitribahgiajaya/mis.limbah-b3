-- Allow authenticated BEN CRM users to read only national monthly summary rows.
-- Detailed customer/PIC invoice rows remain visible only to management roles.
drop policy if exists crm_invoice_actuals_select_authenticated
  on public.crm_invoice_actuals;

drop policy if exists crm_invoice_actuals_select_national_summary
  on public.crm_invoice_actuals;

create policy crm_invoice_actuals_select_national_summary
  on public.crm_invoice_actuals
  for select
  to authenticated
  using (
    customer_name is null
    and pic_name is null
    and region = 'NASIONAL'
  );
