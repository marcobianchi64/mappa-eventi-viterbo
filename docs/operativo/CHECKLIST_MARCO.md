# Checklist operativa — Marco (non tecnico)

Aggiornata man mano che Atlas evoluzione. Segui solo le voci **“Da fare ora”**; il resto è gestito dall’agente o dall’automazione.

## Quotidiano / abitudine

- [ ] Mappa: `git pull` su `main`, poi `npm run dev` (porta 5173 o 5174).
- [ ] Al promemoria Windows: **Sì** se vuoi aggiornare dati (collect/sync), **No** per saltare.

## Da fare ora

1. **Supabase** — apri [Supabase SQL Editor](https://supabase.com/dashboard) del progetto Atlas, apri il file `supabase/migrations/015_radar_v2_territory.sql` da GitHub (o dal PC dopo `git pull`), incolla **tutto** il contenuto ed esegui (una volta). Se compare un errore, copia il messaggio e scrivilo in chat.
2. **PC** — `git pull` su `main` (opzionale ma consigliato).

✅ **GitHub PR #25** (Radar v2) — già unita il 19/12/2026.

## Dopo Supabase + pull

- [ ] Control Center → Dashboard: controllare i numeri **Motore raccolta** (fonti auto, pin mappa 60g).
- [ ] Opzionale da terminale progetto: `npm run report:funnel` (stesso report in testo).

## Più avanti (ti avviseremo)

- Token **Meta Ad Library** (verifica identità Facebook, ~10 min + attesa).
- Tornata **interfaccia e grafica** quando il metodo è stabile su Viterbo.

## Non fare

- Non importare liste eventi da chat senza passare da Scoperta/verifica.
- Non lavorare ogni giorno su branch `cursor/*` — resta su `main` per la mappa.