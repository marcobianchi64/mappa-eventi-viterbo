-- Seed territorio: Provincia di Terni (senza fonti — da definire in espansione)
-- Idempotente: usa ON CONFLICT DO NOTHING

INSERT INTO public.territories (id, name, level, parent_id, country_code) VALUES
  ('IT-10', 'Umbria', 'region', 'IT', 'IT'),
  ('IT-TR', 'Provincia di Terni', 'province', 'IT-10', 'IT'),
  ('IT-TR-TERNI', 'Terni', 'municipality', 'IT-TR', 'IT')
ON CONFLICT (id) DO NOTHING;