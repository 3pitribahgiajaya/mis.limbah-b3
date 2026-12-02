-- Restore detailed invoice visibility for management while keeping national summaries visible to all authenticated CRM users.
drop policy if exists crm_invoice_actuals_select_management
  on public.crm_invoice_actuals;

create policy crm_invoice_actuals_select_management
  on public.crm_invoice_actuals
  for select
  to authenticated
  using (
    private.crm_role() = any (array['admin'::text, 'director'::text])
  );
