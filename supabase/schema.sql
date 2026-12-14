-- ============================================================================
-- VOLTE. CRM — PROSPECÇÃO PRESENCIAL (O!Fluxo & Volte!Sempre.)
-- Script SQL completo para executar de uma só vez no SQL Editor do Supabase.
-- ============================================================================

-- Extensão para geração de UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TENANTS (Estrutura Multitenant — padrão: 'volte')
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  allowed_rep_domain TEXT NOT NULL DEFAULT 'usevolte.com.br',
  whatsapp_group_name TEXT DEFAULT 'Equipe Comercial Volte.',
  whatsapp_group_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. USUÁRIOS DO CRM (Managers e Representantes — sem Supabase Auth)
--    Senha/PIN padrão: '1234'
--    Campos PIX/documentos/endereço são exibidos exclusivamente ao Manager.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.crm_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'volte' REFERENCES public.tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  pin TEXT NOT NULL DEFAULT '1234',
  role TEXT NOT NULL DEFAULT 'rep' CHECK (role IN ('manager', 'rep')),
  active BOOLEAN NOT NULL DEFAULT TRUE,

  -- Dados pessoais e operacionais
  full_name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  cpf TEXT DEFAULT '',
  rg TEXT DEFAULT '',
  address TEXT DEFAULT '',
  city TEXT DEFAULT 'Curitiba - PR',
  product_focus TEXT NOT NULL DEFAULT 'ambos' CHECK (product_focus IN ('ambos', 'ofluxo', 'volte_sempre')),

  -- Dados financeiros e PIX (uso exclusivo do Manager)
  pix_key_type TEXT DEFAULT 'cpf' CHECK (pix_key_type IN ('cpf', 'telefone', 'email', 'aleatoria', '')),
  pix_key TEXT DEFAULT '',
  bank_info TEXT DEFAULT '',
  daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 0,
  default_commission NUMERIC(10, 2) NOT NULL DEFAULT 0,
  manager_notes TEXT DEFAULT '',

  -- Presença em tempo real nos tablets
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  last_seen_at TIMESTAMPTZ,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  current_address TEXT DEFAULT '',
  current_product TEXT DEFAULT 'ofluxo',
  device_info TEXT DEFAULT '',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_users_tenant_role ON public.crm_users(tenant_id, role);
CREATE INDEX IF NOT EXISTS idx_crm_users_email_lower ON public.crm_users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_crm_users_online ON public.crm_users(tenant_id, is_online, last_seen_at DESC);

-- ============================================================================
-- 3. VISITAS / PROSPECÇÕES PRESENCIAIS
--    Etapa 1: 'facade_captured' (foto + GPS salvos antes de entrar na loja)
--    Etapa 2: 'completed' (representante sai da loja e preenche os dados)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'volte' REFERENCES public.tenants(id) ON DELETE CASCADE,
  rep_id UUID NOT NULL REFERENCES public.crm_users(id) ON DELETE CASCADE,

  -- Produto representado (separado claramente)
  product TEXT NOT NULL CHECK (product IN ('ofluxo', 'volte_sempre')),

  -- Fluxo presencial em 2 etapas
  workflow_stage TEXT NOT NULL DEFAULT 'facade_captured'
    CHECK (workflow_stage IN ('facade_captured', 'completed')),

  -- Foto da fachada + localização capturada automaticamente
  facade_photo_url TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  address TEXT DEFAULT '',
  neighborhood TEXT DEFAULT '',
  city TEXT DEFAULT '',

  -- Dados preenchidos ao sair da loja
  store_name TEXT DEFAULT '',
  contact_name TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  attended_by TEXT DEFAULT '' CHECK (attended_by IN ('', 'dono', 'gerente', 'funcionario', 'outro')),

  -- Status da prospecção
  status TEXT NOT NULL DEFAULT 'em_visita' CHECK (
    status IN (
      'em_visita',
      'voltar_depois',
      'proposta_feita',
      'vai_pensar',
      'voltar_tal_dia',
      'dono_ausente',
      'visita_tecnica',
      'fechado',
      'sem_interesse'
    )
  ),

  -- Agenda / Retornos / Dono ausente
  return_date TIMESTAMPTZ,
  owner_usual_days TEXT DEFAULT '',

  -- Visita técnica (regra Volte: somente após pagamento da mensalidade)
  monthly_fee_paid BOOLEAN NOT NULL DEFAULT FALSE,
  technical_visit_date TIMESTAMPTZ,

  -- Observações opcionais
  observations TEXT DEFAULT '',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visits_tenant_created ON public.visits(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_rep_created ON public.visits(rep_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_product ON public.visits(tenant_id, product);
CREATE INDEX IF NOT EXISTS idx_visits_status ON public.visits(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_visits_return_date ON public.visits(rep_id, return_date);

-- ============================================================================
-- 4. EXTRATO FINANCEIRO (Diárias + Comissões — A Pagar e Pagos)
--    Visível e gerenciado exclusivamente pelo Manager.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.financial_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'volte' REFERENCES public.tenants(id) ON DELETE CASCADE,
  rep_id UUID NOT NULL REFERENCES public.crm_users(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('diaria', 'comissao', 'bonus', 'desconto')),
  product TEXT NOT NULL DEFAULT 'geral' CHECK (product IN ('geral', 'ofluxo', 'volte_sempre')),
  description TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  reference_date DATE NOT NULL DEFAULT CURRENT_DATE,
  paid_at TIMESTAMPTZ,
  payment_note TEXT DEFAULT '',
  created_by UUID REFERENCES public.crm_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_tenant_rep ON public.financial_entries(tenant_id, rep_id, reference_date DESC);
CREATE INDEX IF NOT EXISTS idx_financial_status ON public.financial_entries(tenant_id, status);

-- ============================================================================
-- 5. ALERTAS SONOROS REMOTOS PARA OS TABLETS
--    target_rep_id NULL = envia para TODOS os representantes online
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sound_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'volte' REFERENCES public.tenants(id) ON DELETE CASCADE,
  target_rep_id UUID REFERENCES public.crm_users(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.crm_users(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL DEFAULT 'Liderança Volte',
  sound_type TEXT NOT NULL DEFAULT 'chime' CHECK (sound_type IN ('chime', 'urgent', 'celebration', 'ping')),
  title TEXT NOT NULL,
  message TEXT DEFAULT '',
  speak_tts BOOLEAN NOT NULL DEFAULT TRUE,
  acknowledged_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sound_alerts_tenant_created ON public.sound_alerts(tenant_id, created_at DESC);

-- ============================================================================
-- 6. TRIGGERS AUTOMÁTICOS DE updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tenants_updated_at ON public.tenants;
CREATE TRIGGER trg_tenants_updated_at
  BEFORE UPDATE ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_crm_users_updated_at ON public.crm_users;
CREATE TRIGGER trg_crm_users_updated_at
  BEFORE UPDATE ON public.crm_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_visits_updated_at ON public.visits;
CREATE TRIGGER trg_visits_updated_at
  BEFORE UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. SEGURANÇA / RLS E PERMISSÕES (Acesso via crm_users sem Supabase Auth)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.tenants,
  public.crm_users,
  public.visits,
  public.financial_entries,
  public.sound_alerts
TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sound_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_tenants" ON public.tenants;
CREATE POLICY "allow_all_tenants" ON public.tenants FOR ALL USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "allow_all_crm_users" ON public.crm_users;
CREATE POLICY "allow_all_crm_users" ON public.crm_users FOR ALL USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "allow_all_visits" ON public.visits;
CREATE POLICY "allow_all_visits" ON public.visits FOR ALL USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "allow_all_financial_entries" ON public.financial_entries;
CREATE POLICY "allow_all_financial_entries" ON public.financial_entries FOR ALL USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "allow_all_sound_alerts" ON public.sound_alerts;
CREATE POLICY "allow_all_sound_alerts" ON public.sound_alerts FOR ALL USING (TRUE) WITH CHECK (TRUE);

-- ============================================================================
-- 8. STORAGE PARA FOTOS DAS FACHADAS (Bucket público: 'fachadas')
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('fachadas', 'fachadas', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DROP POLICY IF EXISTS "fachadas_public_read" ON storage.objects;
CREATE POLICY "fachadas_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'fachadas');

DROP POLICY IF EXISTS "fachadas_public_insert" ON storage.objects;
CREATE POLICY "fachadas_public_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'fachadas');

DROP POLICY IF EXISTS "fachadas_public_update" ON storage.objects;
CREATE POLICY "fachadas_public_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'fachadas');

DROP POLICY IF EXISTS "fachadas_public_delete" ON storage.objects;
CREATE POLICY "fachadas_public_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'fachadas');

-- ============================================================================
-- 9. REALTIME (Atualização instantânea no painel do Manager e Alertas Sonoros)
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'crm_users'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.crm_users;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'visits'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.visits;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'financial_entries'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.financial_entries;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'sound_alerts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.sound_alerts;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tenants'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tenants;
  END IF;
END $$;

-- ============================================================================
-- 10. DADOS INICIAIS (Tenant Volte + 3 Líderes/Managers com PIN padrão 1234)
-- ============================================================================
INSERT INTO public.tenants (id, name, allowed_rep_domain, whatsapp_group_name)
VALUES ('volte', 'Volte.', 'usevolte.com.br', 'Equipe Comercial Volte.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.crm_users (tenant_id, email, pin, role, active, full_name, product_focus, city)
VALUES
  ('volte', 'c2mchip@gmail.com', '1234', 'manager', TRUE, 'Liderança Volte (C2M)', 'ambos', 'Curitiba - PR'),
  ('volte', 'joaodavies24@gmail.com', '1234', 'manager', TRUE, 'João Davies', 'ambos', 'Curitiba - PR'),
  ('volte', 'joaovictordavies123@gmail.com', '1234', 'manager', TRUE, 'João Victor Davies', 'ambos', 'Curitiba - PR')
ON CONFLICT (email) DO UPDATE
SET role = 'manager', active = TRUE;

-- Fim do script! Seu banco Volte CRM está 100% pronto.
