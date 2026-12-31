# Politica contenuti e fonti (legale e prodotto)

Linee guida per il pilota e la scala nazionale. **Non è parere legale:** per casi dubbi (portali nazionali, ToS restrittivi) serve un avvocato.

## Principio

Atlas è un’**agenda con pin affidabili**, non un clone di testate o portali.

| Ruolo | Cosa facciamo |
|-------|----------------|
| **Organizzatore** | Pin, dati essenziali, link alla **pagina ufficiale**; contenuto ricco (testo/locandina) dalla **origine** quando possibile. |
| **Intermediario / editore** (es. sezione eventi di un giornale locale) | Solo **segnalazione**: metadati minimi + link verso l’**organizzatore**; **non** riusiamo articolo, foto del portale come contenuto principale. |
| **Mancanza origine** | **Non scartiamo** l’evento: pin **minimale** (titolo, data, luogo, link alla segnalazione editoriale), **senza** descrizione/foto copiate dal giornale. In seguito: testo breve **nostro** (AI se serve) e immagine **illustrativa** opzionale. |
| **Locandina** | **Sì** se è sulla **pagina ufficiale** (Open Graph / immagine organizzatore): la usiamo. **No** al riuso del file sul CDN del giornale. **Leggere** la locandina (OCR/vision) per estrarre orario e dettagli è ammesso **solo** su immagine dell’organizzatore, non per clonare la grafica della testata — roadmap tecnica opzionale. |

## Automatismi in codice

1. **Collect** da fonti editoriali (`html-viterbotoday`, `html-tusciaup`, …): se `event_url` è sul dominio editoriale, `enrichCollectedEventCanonical` cerca un **link esterno ufficiale** nell’articolo:
   - **Se trovato:** `event_url` organizzatore; descrizione/immagine dalla **pagina ufficiale** + nota segnalazione editoriale.
   - **Se non trovato:** evento **minimale** in mappa (titolo, data, luogo): **niente** link alla testata, **niente** foto, **niente** citazione in descrizione (né nel form «Migliora»).
2. **Scoperta / import** con `url_evento` su dominio editoriale: stessa risoluzione prima di salvare.
3. **Perplexity Search** (Radar): solo **URL candidati** in archivio; eventi strutturati dopo **probe/collect**, non tabelle LLM in auto-pubblicazione.
4. **App pubblica:** niente link citazione né locandine da domini intermediari (ViterboToday, TusciaUp, TusciaEventi, …); form «Migliora evento» usa la stessa vista. Senza immagine approvata → **cover di categoria** Atlas. Ripulitura eventi già in DB: `npm run fix:editorial-public`.

## Ricerca ibrida (costo / beneficio — dic 2026)

- **Pilota VT:** Perplexity Search Fast on-demand + collect + Radar; tabella LLM (Sonar) **solo su buchi**; ChatGPT browser **a campione** per validare recall/spesa.
- **Territori:** unità operativa = territorio **attivo** in Atlas (non necessariamente una provincia ISTAT); grandi città in **sotto-territori**; province piccole eventualmente **accorpate** in un ciclo prompt, con filtro comune in mappa.
- **Scala Italia:** costo API contenuto se non si automatizzano tabelle LLM su tutte le province in parallelo (vedi `CHECKLIST_MARCO.md`).

## Fonti ad alto rischio

Prima di un connettore automatico su portali tipo «RomaToday»:

- [ ] C’è feed/API/calendario **ufficiale** dell’organizzatore?
- [ ] Termini del sito consentono uso aggregato?
- [ ] Procedura **takedown**: disattivare fonte in registry entro pochi giorni su richiesta.

## Riferimenti

- `docs/strategia/MOTORE_RICERCA_IBRIDO.md`
- `docs/operativo/FONTI_VITERBO.md`
- `docs/operativo/CHECKLIST_MARCO.md`