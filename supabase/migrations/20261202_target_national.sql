-- BEN CRM national target settings (2026 baseline)
-- Target-only tables. No revenue actual table/column is changed.
ALTER TABLE public.crm_members DROP CONSTRAINT IF EXISTS crm_members_role_check;
ALTER TABLE public.crm_members ADD CONSTRAINT crm_members_role_check
 CHECK (role IN ('admin','director','spv','sales','hse','customer_service','operasional','technical','viewer'));

CREATE TABLE IF NOT EXISTS public.crm_target_settings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 fiscal_year integer NOT NULL CHECK (fiscal_year BETWEEN 2020 AND 2100),
 target_amount numeric(18,2) NOT NULL CHECK (target_amount > 0),
 period_type text NOT NULL DEFAULT 'annual' CHECK (period_type='annual'),
 allocation_basis text NOT NULL DEFAULT 'combined' CHECK (allocation_basis='combined'),
 scope text NOT NULL DEFAULT 'national' CHECK (scope='national'),
 distribution_method text NOT NULL DEFAULT 'equal' CHECK (distribution_method IN ('equal','weighted','manual')),
 status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','archived')),
 notes text,
 created_by uuid REFERENCES auth.users(id),
 updated_by uuid REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(fiscal_year,scope)
);
CREATE TABLE IF NOT EXISTS public.crm_target_monthly (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 setting_id uuid NOT NULL REFERENCES public.crm_target_settings(id) ON DELETE CASCADE,
 month smallint NOT NULL CHECK (month BETWEEN 1 AND 12),
 target_amount numeric(18,2) NOT NULL CHECK (target_amount>=0),
 distribution_method text NOT NULL DEFAULT 'equal' CHECK (distribution_method IN ('equal','weighted','manual')),
 updated_by uuid REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(setting_id,month)
);
CREATE TABLE IF NOT EXISTS public.crm_target_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 setting_id uuid REFERENCES public.crm_target_settings(id) ON DELETE SET NULL,
 fiscal_year integer NOT NULL,
 event_type text NOT NULL CHECK (event_type IN ('created','updated')),
 before_data jsonb,
 after_data jsonb NOT NULL,
 changed_by uuid REFERENCES auth.users(id),
 changed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.crm_target_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_target_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_target_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY crm_target_settings_read ON public.crm_target_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY crm_target_settings_insert ON public.crm_target_settings FOR INSERT TO authenticated
 WITH CHECK ((SELECT private.crm_role()) IN ('admin','director') AND created_by=(SELECT auth.uid()));
CREATE POLICY crm_target_settings_update ON public.crm_target_settings FOR UPDATE TO authenticated
 USING ((SELECT private.crm_role()) IN ('admin','director'))
 WITH CHECK ((SELECT private.crm_role()) IN ('admin','director') AND updated_by=(SELECT auth.uid()));
CREATE POLICY crm_target_monthly_read ON public.crm_target_monthly FOR SELECT TO authenticated USING (true);
CREATE POLICY crm_target_monthly_write ON public.crm_target_monthly FOR ALL TO authenticated
 USING ((SELECT private.crm_role()) IN ('admin','director'))
 WITH CHECK ((SELECT private.crm_role()) IN ('admin','director'));
CREATE POLICY crm_target_audit_read ON public.crm_target_audit FOR SELECT TO authenticated
 USING ((SELECT private.crm_role()) IN ('admin','director'));
CREATE POLICY crm_target_audit_insert ON public.crm_target_audit FOR INSERT TO authenticated
 WITH CHECK (changed_by=(SELECT auth.uid()));
GRANT SELECT,INSERT,UPDATE ON public.crm_target_settings,public.crm_target_monthly TO authenticated;
GRANT SELECT,INSERT ON public.crm_target_audit TO authenticated;
CREATE OR REPLACE FUNCTION public.crm_log_target_settings_change()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 INSERT INTO public.crm_target_audit(setting_id,fiscal_year,event_type,before_data,after_data,changed_by)
 VALUES(NEW.id,NEW.fiscal_year,CASE WHEN TG_OP='INSERT' THEN 'created' ELSE 'updated' END,
 CASE WHEN TG_OP='INSERT' THEN NULL ELSE to_jsonb(OLD) END,to_jsonb(NEW),auth.uid());
 RETURN NEW;
END; $$;
CREATE TRIGGER trg_crm_target_settings_audit AFTER INSERT OR UPDATE ON public.crm_target_settings
 FOR EACH ROW EXECUTE FUNCTION public.crm_log_target_settings_change();
INSERT INTO public.crm_target_settings(fiscal_year,target_amount,period_type,allocation_basis,scope,distribution_method,status,notes)
 VALUES(2026,120000000000,'annual','combined','national','equal','active','Target nasional BEN CRM 2026; tidak mengubah data aktual.')
 ON CONFLICT(fiscal_year,scope) DO NOTHING;
INSERT INTO public.crm_target_monthly(setting_id,month,target_amount,distribution_method)
 SELECT s.id,m,CASE WHEN m=12 THEN s.target_amount-(s.target_amount/12)*11 ELSE s.target_amount/12 END,'equal'
 FROM public.crm_target_settings s CROSS JOIN generate_series(1,12) AS m
 WHERE s.fiscal_year=2026 AND s.scope='national'
 ON CONFLICT(setting_id,month) DO NOTHING;
