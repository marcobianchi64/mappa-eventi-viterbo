# Espansione territori Atlas

Atlas è **un’unica app** con più **edizioni** (deploy o build con variabile d’ambiente). Il pilota Viterbo resta l’edizione predefinita.

## Id edizione

| Id | Territorio | Uso |
| --- | --- | --- |
| `viterbo` | IT-VT | Pilota attuale (default) |
| `terni` | IT-TR | Provincia di Terni (fondazione dati) |
| `italia` | IT | Vista nazionale (mappa Italia, tutti gli eventi) |

## Variabile d’ambiente (web)

In `apps/web/.env` o sul hosting:

```bash
VITE_ATLAS_EDITION_ID=viterbo   # oppure terni | italia
```

Senza valore → `viterbo`. La mappa, i testi hero, i link di utilità (farmacie, cinema) e il filtro eventi seguono l’edizione.

## Aggiungere una nuova provincia (sequenza sintetica)

1. **Core** — Nuova voce in `ATLAS_EDITION_CATALOG` (`packages/core/src/atlas-edition.ts`), geocode comuni (`*-geocode.ts`), resolver territorio (`territory/*-resolver.ts`), override servizi in `atlas-services.ts`.
2. **Database** — Seed `supabase/seed_territory_*.sql` (regione, provincia, capoluogo).
3. **Fonti** — Catalogo `sources` + collector/scoperta (Marco: ricerca fonti come in `FONTI_VITERBO.md`).
4. **Deploy** — Build con `VITE_ATLAS_EDITION_ID=<id>` o pipeline multi-edizione.
5. **Verifica** — `npm run build`, smoke mappa + elenco + segnalazione.

## Ricerca fonti (Marco)

Per ogni nuova provincia: calendari comunali capoluogo, portali sagre/eventi provinciali, testate locali, aggregatori affidabili. Documentare in `docs/operativo/FONTI_<PROVINCIA>.md` e registrare in Supabase come per Viterbo.