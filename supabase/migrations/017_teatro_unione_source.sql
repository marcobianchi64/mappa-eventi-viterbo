-- Fonte AUTO-1: Teatro dell'Unione (cartellone stagione, WordPress)

INSERT INTO public.sources (
  id, name, source_type, territory_id, url,
  acquisition_mode, reliability, update_frequency, status, notes,
  connector, connector_config
) VALUES (
  'src-teatro-unione',
  'Teatro dell''Unione — Programma',
  'cultural',
  'IT-VT-VITERBO',
  'https://www.teatrounioneviterbo.it/',
  'automatic',
  'A',
  'daily',
  'active',
  'AUTO-1: homepage + pagine spettacolo (date in pagina)',
  'html-teatro-unione',
  '{"page_url":"https://www.teatrounioneviterbo.it/"}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  connector = EXCLUDED.connector,
  connector_config = EXCLUDED.connector_config,
  status = EXCLUDED.status,
  url = EXCLUDED.url,
  notes = EXCLUDED.notes;