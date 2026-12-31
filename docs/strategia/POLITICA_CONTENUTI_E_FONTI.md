# Politica contenuti e fonti (legale e prodotto)

Linee guida per il pilota e la scala nazionale. **Non è parere legale:** per casi dubbi (portali nazionali, ToS restrittivi) serve un avvocato.

## Principio

Atlas è un’**agenda con pin affidabili**, non un clone di testate o portali.

| Ruolo | Cosa facciamo |
|-------|----------------|
| **Organizzatore** | Pin, dati essenziali, link alla **pagina ufficiale**; contenuto ricco (testo/locandina) dalla **origine** quando possibile. |
| **Intermediario / editore** (es. sezione eventi di un giornale locale) | Solo **segnalazione**: metadati minimi + link verso l’**organizzatore**; **non** riusiamo articolo, foto del portale come contenuto principale. |
| **Mancanza origine** | **Non scartiamo** l’evento: pin con titolo, data, luogo e **scheda essenziale Atlas** (`buildMinimalEventDescription`, formulazione propria). **Niente** link alla testata/aggregatore (es. Eventi della Tuscia, Tuscia Eventi), **niente** testo lungo copiato dal feed, **niente** locandine dagli intermediari. Pulsante **Info** solo se esiste URL **organizzatore**. |
| **Locandina** | **Sì** solo dalla **pagina ufficiale**. Locandina su aggregatore: **non** mostriamo né salviamo il file; estrazione dati da grafica (OCR) solo su immagine organizzatore — roadmap; nel frattempo **cover di categoria** Atlas. |

## Automatismi in codice

1. **Collect** da fonti editoriali (`html-viterbotoday`, `html-tusciaup`, …): se `event_url` è sul dominio editoriale, `enrichCollectedEventCanonical` cerca un **link esterno ufficiale** nell’articolo:
   - **Se trovato:** `event_url` organizzatore; descrizione/immagine dalla **pagina ufficiale**.
   - **Se non trovato:** **niente** link intermediario, **niente** foto intermediaria, descrizione = **scheda essenziale Atlas** (mai il corpo dell’articolo RSS).
2. **Scoperta / import** con `url_evento` su dominio editoriale: stessa risoluzione prima di salvare.
3. **Perplexity Search** (Radar): solo **URL candidati** in archivio; eventi strutturati dopo **probe/collect**, non tabelle LLM in auto-pubblicazione.
4. **App pubblica:** domini intermediari includono anche `eventidellatuscia.it`; `isEditorialProseDescription` sostituisce testi lunghi copiati; form «Migliora evento» usa la stessa vista. Senza immagine approvata → **cover di categoria** Atlas. Ripulitura eventi già in DB: `npm run fix:editorial-public`.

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