# Motore ricerca ibrido (benchmark vs AI diffusa)

## Obiettivo mercato

L’utente confronta Atlas con una **ricerca AI diffusa** sul territorio. Il prodotto è accettabile solo se, a parità di periodo e provincia, la **copertura utile** (eventi futuri pertinenti) è **comparabile**, con **affidabilità** superiore (pin, dedupe, link ufficiale).

## Principio: AI trova, Atlas prova

| Fase | Chi | Output |
|------|-----|--------|
| 1. Ricerca | Search API (es. Perplexity Search) | **URL** + snippet, non tabella eventi |
| 2. Candidati | Radar `source_candidates` | Pagine / feed da analizzare |
| 3. Probe | `radar:activate` | RSS/ICS/HTML, punteggio eventi futuri |
| 4. Raccolta | `collect` | Eventi strutturati in DB |
| 5. Qualità | Policy fonte + geocoding | Solo `verified` in mappa |

**Non** importiamo in automatico tabelle generate da LLM senza fetch dell’`url_evento`: troppe allucinazioni e citazioni non verificabili (letteratura 2025–2026 su AI search).

## Comandi

```bash
npm run radar:search      # 4 query tematiche → candidati (richiede PERPLEXITY_API_KEY)
npm run radar:discover    # crawl seed territorio
npm run radar:activate    # probe + promozione fonti
npm run collect
npm run report:funnel
```

In CI (workflow Radar): `radar:search` → `radar:discover` → `radar:activate`.

## Benchmark pilota VT (da eseguire)

1. **Gold set** una tantum: ~40 eventi futuri verificati a mano (anche partendo da una sessione ChatGPT, ma ogni riga controllata su URL reale).
2. **Recall**: % gold presenti in mappa Atlas dopo un ciclo search+discover+activate+collect.
3. **Precision**: % eventi auto-pubblicati con data/comune corretti (campione).

Soglia proposta per dichiarare parity: recall ≥ 80%, precision ≥ 95% su verdi auto-pubblicati.

## Costo stimato pilota

Perplexity Search (fast): ordine **1–3 €/mese** per 4 query × 2 run/settimana; scala lineare con province.

## Integrazioni affiancate (non sostitutive)

- **Radar seed + RSS/ICS** — affidabile, lento sulla long tail.
- **Xceed** — nightlife; canali limitati fuori club.
- **Meta Ad Library (IT)** — segnale promo; spike dedicato.