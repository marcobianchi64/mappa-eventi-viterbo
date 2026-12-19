-- Radar v2: config territorio (multiprovincia), probe candidati, seed Viterbo pilota

ALTER TABLE public.territories
  ADD COLUMN IF NOT EXISTS config JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.source_candidates
  ADD COLUMN IF NOT EXISTS probe_kind TEXT,
  ADD COLUMN IF NOT EXISTS probe_acquisition_url TEXT,
  ADD COLUMN IF NOT EXISTS last_probed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS promoted_source_id TEXT REFERENCES public.sources (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_source_candidates_probe
  ON public.source_candidates (territory_id, status, probe_kind);

-- Pilota Viterbo: finestra collect 60 giorni + seed discovery (nessun hard-code nel collector)
UPDATE public.territories
SET config = config || '{
  "collect_horizon_days": 60,
  "radar_seeds": [
    {"url": "https://comune.viterbo.it/vivere-il-comune/eventi/", "label": "Comune di Viterbo"},
    {"url": "https://www.provincia.viterbo.it/", "label": "Provincia di Viterbo"},
    {"url": "https://www.tusciaweb.eu/category/eventi/", "label": "Tusciaweb Eventi"},
    {"url": "https://www.viterbolandia.it/", "label": "Viterbolandia"},
    {"url": "https://occhioviterbese.it/agenda-della-tuscia/", "label": "Occhio Viterbese Agenda"},
    {"url": "https://www.eventivicino.it/eventi/provincia-di-viterbo", "label": "Eventi Vicino VT"},
    {"url": "https://www.visitlazio.com/offerte/eventi", "label": "Visit Lazio eventi"},
    {"url": "https://www.sagr.it/sagre/viterbo", "label": "Sagr.it Viterbo"}
  ]
}'::jsonb
WHERE id = 'IT-VT';