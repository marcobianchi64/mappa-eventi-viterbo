# Checklist operativa — Marco (non tecnico)

Aggiornata man mano che Atlas evoluzione. Segui solo le voci **“Da fare ora”**; il resto è gestito dall’agente o dall’automazione.

## Quotidiano / abitudine

- [ ] Mappa: `git pull` su `main`, poi `npm run dev` (porta 5173 o 5174).
- [ ] Al promemoria Windows: **Sì** se vuoi aggiornare dati (collect/sync), **No** per saltare.

## Da fare ora

1. **GitHub Secrets** (una volta, quando l’agente apre la PR «ricerca ibrida»):  
   Repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**  
   Nome: `PERPLEXITY_API_KEY` — valore: chiave da [Perplexity API](https://www.perplexity.ai/account/api) (piano a consumo, pochi €/mese sul pilota).

✅ Migration `015_radar_v2_territory.sql` su Supabase — fatto se hai eseguito lo SQL.  
✅ PR #25 Radar v2 — unita.

## Dopo la chiave Perplexity

- [ ] Control Center → Dashboard: controllare i numeri **Motore raccolta** (fonti auto, pin mappa 60g).
- [ ] Opzionale da terminale progetto: `npm run report:funnel` (stesso report in testo).

✅ **Anagrafica Pro Loco Lazio** — migration `016` + seed su Supabase (tabella `organizers`, ~343 righe). Dettagli: `docs/operativo/ANAGRAFICA_ORGANIZZATORI.md`.

## Da fare ora (dopo anagrafica)

- [ ] **Verifica veloce Supabase** (SQL Editor, opzionale):  
  `SELECT COUNT(*) FROM organizers;` (~343) e  
  `SELECT COUNT(*) FROM organizers WHERE territory_id = 'IT-VT';` (~59).
- [ ] **Chiave Perplexity** — vedi voce sopra (serve quando attiviamo ricerca/radar automatico).
- [ ] **Quotidiano**: promemoria sync + Control Center → Dashboard (motore raccolta).

## Taccuino — adempimenti futuri (dic 2026)

*Aggiornato dalla strategia copertura + ricerca ibrida. Non fare tutto insieme: ordine suggerito.*

### Obiettivo pilota VT

- Copertura utile **~70%** con automazione (fonti dinamiche + collect + Perplexity **solo quando serve**).
- **~30%** restante: a costo quasi zero (vedi sotto), non con più API a tappeto.

### Ritmo Scoperta / 4 prompt tematici (non calendario fisso)

I **4 prompt** = **4 temi in un ciclo** (sagre, musica, cultura, sport/famiglie), non quattro giorni obbligati a settimana.

| Fase | Quando lanciare un ciclo (tutti e 4 o solo i temi mancanti) |
|------|-------------------------------------------------------------|
| **Bootstrap** | Se la mappa è scarsa: **ogni 3–4 giorni**, oppure **un giorno sì e uno no** se vuoi accelerare |
| **Stabile** | Se `report:gap` è accettabile: **solo buchi** (comune/categoria a zero) — anche 1–2 temi mirati |
| **Manutenzione** | **On-demand** o **1 ciclo ogni 1–2 settimane**; nessun cron automatico sul pilota |

Meglio legare il run al **gap** che al calendario. Dopo collect + Radar non serve ripetere spesso tutti e 4 i temi.

### Marco — prossimi passi (in ordine)

1. [ ] Secret GitHub `PERPLEXITY_API_KEY` (+ stessa chiave in `packages/collector/.env` se lanci comandi da PC).
2. [ ] Baseline: `npm run report:funnel` e `npm run report:gap` — salvare numeri (pin mappa 60g, comuni vuoti).
2b. [ ] **Teatro dell'Unione sul collector:** Supabase SQL Editor → esegui `supabase/migrations/017_teatro_unione_source.sql` → poi `npm run collect` (aggiunge il cartellone ~60g).
3. [ ] Dopo PR **`discovery:auto`** (agente): lanciare **solo a mano** quando serve copertura → file in `docs/operativo/runs/` → **Scoperta** o `npm run import:discovery -- --dry-run` → verifica righe → import reale.
4. [ ] Alternativa **zero costi API**: ChatGPT nel browser + stessi 4 prompt (`PROMPT_RICERCA_EVENTI.md`) + Scoperta/import come oggi.
5. [ ] **Verifica manuale** su ogni batch: `url_evento`, comune VT, no duplicati; prime **fonti nuove** validate a mano prima di promuoverle in Radar.
6. [ ] Outreach Pro Loco VT (tab **Organizzatori**): email invito — **link pagina ufficiale** preferito, oppure comunicata / WhatsApp (`docs/operativo/CANALI_ORGANIZZATORI.md`). Configura `VITE_ATLAS_OPS_WHATSAPP` in `apps/web/.env` per CTA in mappa.
7. [ ] Gold set ~40 eventi / 60 gg (URL verificati) — per misurare se arriviamo a **recall ≥ 80%** sul pilota.

### Agente / sviluppo (quando Marco conferma «Perplexity on-demand»)

- [ ] Comando `npm run discovery:auto` (4 temi da `PROMPT_RICERCA_EVENTI.md`, output `.md`, **no** scrittura DB automatica).
- [ ] Workflow GitHub **solo `workflow_dispatch`** (niente cron giornaliero sul pilota).
- [ ] Radar `search` + `activate` + `collect` restano separati; opzionale dopo batch Scoperta.
- [ ] (Dopo) Soglie in `territories.config`: sotto recall → run discovery; territorio maturo → solo collect/Radar.
- [ ] (Dopo) **Runbook unico** operativo + allineare `FONTI_VITERBO.md` alla realtà seed/migration (revisione doc leggera, non refactor codice).

### Modello copertura (da non dimenticare)

| Fetta | Come |
|-------|------|
| **~70%** | Collect su fonti attive · Radar (URL → nuove fonti) · Perplexity search/discovery **on-demand** |
| **~30%** | Segnalazioni mappa · outreach organizzatori · Scoperta mirata su buchi da `report:gap` · calendari comunali/Pro Loco gratuiti · 1–2 query Perplexity solo su comuni a zero |

**Non** in Fase 1: scraping social automatico; import massivo tabelle chat senza URL; OpenAI API finché Perplexity non basta sul pilota.

**Legge / contenuti:** vedi `docs/strategia/POLITICA_CONTENUTI_E_FONTI.md` (intermediario → link organizzatore; niente testi/foto del giornale come contenuto principale).

**Decisione 30/12/2026 (motore ricerca):** Perplexity Search on-demand + collect; ChatGPT browser solo per controllo a campione; tabella LLM automatica solo su buchi (`report:gap`).

### Scala nazionale (molto più avanti)

- Territori **attivi** uno per uno (non 107 province in cron automatico).
- Perplexity / search solo su territori sotto soglia o in **accensione** nuova provincia.
- Poi: performance, multilingua, provider search astratto (vedi `docs/strategia/MOTORE_RICERCA_IBRIDO.md`).

### Più avanti (come prima)

- Token **Meta Ad Library** (verifica identità Facebook, ~10 min + attesa).
- Tornata **interfaccia e grafica** quando il metodo è stabile su Viterbo.

## Non fare

- Non importare liste eventi da chat senza passare da Scoperta/verifica (`--dry-run` prima dell’import reale).
- Non lavorare ogni giorno su branch `cursor/*` — resta su `main` per la mappa.