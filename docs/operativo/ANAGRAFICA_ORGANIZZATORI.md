# Anagrafica organizzatori (outreach)

Tabella Supabase **`organizers`**: lead Pro Loco / associazioni per **verifica fonti** e **email outreach** (inserimento gratuito sulla mappa). Dati **non pubblici** in mappa — solo operatori autenticati (RLS).

## Fonte Lazio

- PDF [Albo regionale Pro Loco Lazio — Allegato 1](https://www.regione.lazio.it/sites/default/files/2026-10/Albo-regionale-pro-loco-lazio-Allegato1.pdf) (associazioni **attive**).
- CSV versionato: `fixtures/proloco-lazio-albo-2026-10.csv` (~343 righe; pilota **VT** ~59).
- Seed SQL: `supabase/seed_organizers_proloco_lazio.sql` (dopo migrazione `016_organizer_registry.sql`).

## Setup Supabase (Marco)

1. SQL Editor → esegui `supabase/migrations/016_organizer_registry.sql` (se non già in migrazioni remote).
2. Esegui `supabase/seed_organizers_proloco_lazio.sql`.

## Control Center

Tab **Organizzatori** (dopo login): filtro predefinito **Viterbo (IT-VT)**, email/sito, cambio stato outreach, export CSV.

## Rigenerare da PDF aggiornato

```bash
curl -fsSL -o /tmp/albo-proloco-lazio.pdf \
  'https://www.regione.lazio.it/sites/default/files/2026-10/Albo-regionale-pro-loco-lazio-Allegato1.pdf'
pip install pypdf -q
python3 scripts/extract-proloco-lazio.py /tmp/albo-proloco-lazio.pdf
```

Poi commit di CSV + seed e riesegui seed su Supabase.

## Campi utili

| Campo | Uso |
|--------|-----|
| `municipality`, `province_code`, `territory_id` | Filtro VT (`IT-VT`) |
| `email` | Quasi sempre PEC — integrare con sito per email operativa |
| `website_url` | Ricerca calendario eventi |
| `outreach_status` | `listed` → `queued` → `contacted` → … |
| `source_row_number` | Allineamento con PDF Regione |

Vedi anche [MONETIZZAZIONE.md](../strategia/MONETIZZAZIONE.md) (outreach Fase 5) e [CANALI_ORGANIZZATORI.md](./CANALI_ORGANIZZATORI.md) (link / WhatsApp / email — priorità e testo invito).