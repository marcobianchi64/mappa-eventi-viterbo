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

## Anagrafica Pro Loco Lazio (quando apriamo PR dedicata)

1. Supabase SQL Editor → incolla ed esegui `supabase/migrations/016_organizer_registry.sql`.
2. Poi esegui `supabase/seed_organizers_proloco_lazio.sql` (elenco ~343 Pro Loco; ~59 in provincia VT).
3. Dettagli: `docs/operativo/ANAGRAFICA_ORGANIZZATORI.md`.

## Più avanti (ti avviseremo)

- Token **Meta Ad Library** (verifica identità Facebook, ~10 min + attesa).
- Tornata **interfaccia e grafica** quando il metodo è stabile su Viterbo.

## Non fare

- Non importare liste eventi da chat senza passare da Scoperta/verifica.
- Non lavorare ogni giorno su branch `cursor/*` — resta su `main` per la mappa.