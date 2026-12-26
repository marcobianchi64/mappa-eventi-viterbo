-- Anagrafica organizzatori (outreach, verifica fonti) — non pubblica in mappa Fase 0
-- Fonte iniziale: Albo regionale Pro Loco Lazio (Regione Lazio)

CREATE TABLE IF NOT EXISTS public.organizers (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'pro_loco'
    CHECK (kind IN ('pro_loco', 'association', 'venue', 'municipality', 'parish', 'commercial', 'other')),
  name TEXT NOT NULL,
  municipality TEXT NOT NULL,
  province_code TEXT NOT NULL CHECK (char_length(province_code) = 2),
  territory_id TEXT REFERENCES public.territories (id) ON DELETE SET NULL,
  address TEXT,
  email TEXT,
  website_url TEXT,
  outreach_status TEXT NOT NULL DEFAULT 'listed'
    CHECK (outreach_status IN ('listed', 'queued', 'contacted', 'responded', 'partner', 'opted_out', 'invalid')),
  source_key TEXT NOT NULL,
  source_row_number INTEGER,
  registry_provvedimento TEXT,
  registry_year INTEGER,
  external_refs JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizers_territory ON public.organizers (territory_id);
CREATE INDEX IF NOT EXISTS idx_organizers_province ON public.organizers (province_code, municipality);
CREATE INDEX IF NOT EXISTS idx_organizers_kind ON public.organizers (kind);
CREATE INDEX IF NOT EXISTS idx_organizers_outreach ON public.organizers (outreach_status);
DO $$
BEGIN
  ALTER TABLE public.organizers
    ADD CONSTRAINT organizers_source_row_unique UNIQUE (source_key, source_row_number);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

COMMENT ON TABLE public.organizers IS
  'Anagrafica inserzionisti/lead (Pro Loco, associazioni). Uso interno outreach e match eventi; scheda pubblica in Fase 5.';

ALTER TABLE public.organizers ENABLE ROW LEVEL SECURITY;

-- Solo operatori autenticati (Control Center / service role)
CREATE POLICY "organizers_admin_all"
  ON public.organizers FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP TRIGGER IF EXISTS organizers_updated_at ON public.organizers;
CREATE TRIGGER organizers_updated_at
  BEFORE UPDATE ON public.organizers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();