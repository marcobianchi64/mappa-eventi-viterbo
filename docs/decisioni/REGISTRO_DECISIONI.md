# Registro delle Decisioni — Project Atlas

Decisioni consolidate. Formato: data | decisione | motivazione | conseguenze.

---

## 2026-07-13 — Criterio successo pilota Viterbo

**Decisione:** Il test Viterbo è superato quando l'offerta è **completa** (tutto ciò che realmente succede in provincia) e gli **automatismi** funzionano con intervento manuale minimo dopo le verifiche iniziali.

**Motivazione:** Priorità a qualità e copertura, non a metriche utenti o fatturato iniziale.

**Conseguenze:** Roadmap orientata a fonti + motore raccolta prima di marketing e monetizzazione seria.

---

## 2026-07-13 — Team e budget

**Decisione:** Sviluppo iniziale a cura di un solo operatore; in futuro supporto della figlia su fonti, revisione e verifica. Budget **minimo**, incrementabile solo a revenue da pubblicità/servizi.

**Conseguenze:** Stack serverless, hosting economico, automazione prioritaria rispetto a funzioni costose.

---

## 2026-07-13 — Fonti e aggregatori

**Decisione:** Ammessi siti che gi già aggregano eventi; importare solo eventi **non passati**; partire da 2–3 aggregatori + Comune per test automazione.

**Motivazione:** Copertura rapida e test del flusso automatico su fonti strutturate.

**Conseguenze:** Elenco in `docs/operativo/FONTI_VITERBO.md`.

---

## 2026-07-13 — Segnala evento

**Decisione:** Revisione manuale **solo** se l'evento non è già presente da fonti verificate. Contatto obbligatorio (email, WhatsApp o altro) per tracciabilità.

**Conseguenze:** Modello dati `segnalazioni` con campo contatto; deduplicazione prima della coda revisione.

---

## 2026-07-13 — Auto-pubblicazione

**Decisione:** Eventi da fonti affidabili che superano i controlli automatici possono essere pubblicati senza revisione; il resto va in coda.

**Conseguenze:** Campo `affidabilita` sulle fonti; regole nel motore qualità.

---

## 2026-07-13 — Categorie Alpha

**Decisione:** 6 macro-categorie: Musica, Cultura, Enogastronomia, Sport, Famiglie, Altri — **rivedibili** dopo esperienza a Viterbo.

**Conseguenze:** Non serve tassonomia fine al lancio; titolo/descrizione coprono il resto.

---

## 2026-07-13 — Monetizzazione test

**Decisione:** Preparare un solo prodotto test: **«Evento in evidenza»** (7 giorni), etichetta obbligatoria **«Promosso»**. Attivare quando contenuto e traffico lo consentono, non al day one.

**Motivazione:** Validare processo commerciale senza compromettere fiducia.

**Conseguenze:** Modulo campagne leggero in Fase 3 roadmap.

---

## 2026-07-13 — Lancio e forma giuridica

**Decisione:** Lancio indipendente (no partnership istituzionali obbligatorie). Gestione con **P.IVA personale**; società solo se fatturato sufficiente. Nome **Atlas provvisorio**.

**Conseguenze:** Architettura e dominio tecnico indipendenti dal brand finale.

---

## 2026-07-13 — Multilingua

**Decisione:** Italiano al lancio; inglese (almeno UI) in fase successiva se costi/complessità contenuti.

**Conseguenze:** Predisporre `locale` nei dati fin da subito.

---

## 2026-07-13 — Social come fonte

**Decisione:** Facebook/Pro Loco **non** in automazione Fase 1; gestione manuale o segnalazioni.

**Motivazione:** Scraping fragile e spesso non consentito.

**Conseguenze:** Priorità a siti web strutturati.

---

## 2026-07-17 — Scoperta manuale assistita (pilota Viterbo)

**Decisione:** Per massimizzare la copertura della mappa nel pilota, integrare gli eventi non raggiunti dalle 5 fonti automatiche tramite **ricerca AI manuale** ogni ~2 giorni (4 prompt tematici), verifica umana in Excel, import CSV. L'automazione schedulata della discovery AI è **rinviata** all'espansione multi-provincia.

**Motivazione:** Le fonti automatiche coprono ~10–15 eventi; decine di eventi restano su Pro Loco, teatri e pagine comunali non ancora connesse. Facebook resta escluso (fragile). Il flusso manuale è rapido da avviare e tracciabile (`url_evento` + `url_fonte`).

**Conseguenze:**
- Template e prompt in `docs/operativo/`
- CLI `npm run import:events` con fonte `src-manual-discovery`
- Tabella `source_candidates` per siti da validare come futuri connettori
- Filtro mappa esteso a 60 giorni per il pilota estivo

---

## 2026-07-18 — Chat vs interfacce operative

**Decisione:** La chat di sviluppo serve solo per **modifiche, integrazioni e decisioni di prodotto**. Le operazioni ricorrenti (scoperta, import, revisione, collect) vivono in **interfacce** e nella cartella Desktop `Atlas Operazioni`.

**Motivazione:** L'operatore non deve ricordare comandi o tornare in chat per il lavoro quotidiano.

**Conseguenze:** `ops/desktop/`, Control Center ampliato, documentazione in `ATLAS_OPERAZIONI.md`.

---

## 2026-07-18 — Automazione verifiche scoperta

**Decisione:** Scarto automatico di **date passate** e **duplicati** (già in mappa). Il titolo sui pin è **accorciato dal codice** (`formatDisplayTitle`); nessun intervento manuale sui titoli. Verifica link HTTP in pipeline import (CLI); in admin, controllo manuale solo per link dubbi.

**Conseguenze:** `cleanTitle()` in import; tooltip mappa con titolo breve automatico.

---

## 2026-07-18 — Mappa gestore con modifica eventi

**Decisione:** Il Control Center include una **mappa amministratore** con click su pin → scheda modifica → conferma «Salvare modifiche?» e **Annulla/Ripeti** (undo/redo) sul form.

**Conseguenze:** Tab Mappa in admin; `updateEventAdmin` via Supabase autenticato.

---

## 2026-07-18 — Scoperta con sessione e incolla

**Decisione:** Tab **Scoperta** con barra sessione (data + conteggio blocchi incollati), textarea per output AI, elaborazione automatica e pubblicazione diretta.

**Conseguenze:** `parseMarkdownTables`, `localStorage` sessione, migrazione policy admin insert.

---

## 2026-07-18 — Segnalazioni utenti: tracciabilità

**Decisione:** Ogni segnalazione riceve un **codice riferimento** (`ATL-YYYYMMDD-XXXX`). Dopo l'invio, l'utente può aprire WhatsApp con messaggio precompilato verso il numero operazioni (`VITE_ATLAS_OPS_WHATSAPP`) per conferma e tracciabilità.

**Motivazione:** Sicurezza e audit trail senza login utente.

**Conseguenze:** Migrazione `005_ops_submissions_audit.sql`; campo `reference_code` su `event_submissions`.

---

## 2026-07-18 — Registro eventi amministratore

**Decisione:** Il Control Center include un tab **Registro** consultabile con tutti gli eventi (in pubblicazione, passati, archiviati, in revisione), filtrabili per stato, provincia, comune, territorio, intervallo date, categoria, fonte e ricerca testuale. Esportazione CSV e azioni rapide (modifica su mappa, archivia).

**Motivazione:** L'amministratore deve avere uno storico completo e interrogabile senza passare dalla chat o da query manuali.

**Conseguenze:** Tab Registro in admin; `fetchAllEventsAdmin` fino a 2000 record; filtri client-side con badge stato evento.

---

## 2026-07-26 — Posizionamento: superare la concorrenza, non la perfezione

**Decisione:** L’obiettivo prodotto è **qualità e copertura territoriale migliori dei portali generalisti**, non l’indicizzazione totale del social. Crescita su **due binari**: raccolta automatica (fonti strutturate) + **Scoperta assistita** (AI + revisione) per mantenere il livello attuale. Servizi a pagamento solo incrementali (job immagini, geocoding, social API) quando il volume o il budget lo giustificano. Immagini: `image_url` + `npm run fix:images` senza obbligo di CDN.

**Motivazione:** Consolidare in documentazione ciò che guida roadmap e priorità di sviluppo, allineato al pilota Viterbo e all’espansione multi-provincia.

**Conseguenze:** Documento `docs/strategia/POSIZIONAMENTO_E_AUTOMAZIONE.md`; aggiornamento `ROADMAP.md`, `RACCOLTA.md`, `ARCHITECTURE.md`.

---

## 2026-12-19 — Motore ricerca ibrido (vs AI diffusa)

**Decisione:** Per competere con una ricerca AI diffusa sul territorio, il motore Atlas adotta **ricerca web API → URL → probe/collect** (`radar:search` + Radar v2 + collect). **Non** si automatizza l’import massivo di tabelle LLM senza verifica su pagina reale.

**Motivazione:** Le risposte LLM non sono affidabili abbastanza per pubblicazione automatica; la copertura di ChatGPT si replica meglio con **search** sullo stesso web, mantenendo qualità Atlas su fetch e geocoding.

**Conseguenze:** `docs/strategia/MOTORE_RICERCA_IBRIDO.md`; comando `npm run radar:search`; secret opzionale `PERPLEXITY_API_KEY` in GitHub Actions; benchmark recall/precision su gold set VT prima di scala.

---

## 2026-12-19 — Vetrina organizzatori (edizioni precedenti, foto/video)

**Decisione:** Inserire nel percorso di sviluppo la **vetrina per inserzionista** (eventi passati + attività del soggetto; poi foto e brevi video) **solo con vincoli di costo** (limiti su numero, peso e durata; fasi A→D). Outreach verso il modulo pubblico esistente; monetizzazione **dopo** diffusione, documentata in MONETIZZAZIONE.md.

**Motivazione:** Aiuta l’utente a capire l’offerta e differenzia Atlas; non deve compromettere budget pilota.

**Conseguenze:** `POSIZIONAMENTO_E_AUTOMAZIONE.md` §8; `ROADMAP.md` Fase 5.

---

## 2026-12-26 — Documento unico monetizzazione e vetrina

**Decisione:** Raggruppare offerta commerciale e vetrina in **`docs/strategia/MONETIZZAZIONE.md`**: Livello 0 gratis (pin, link, storico, 3 locandine); Livello 1 «Evento promosso» (allinea decisione 2026-07-13); Livelli 2–3 arricchimento scheda e slot territorio dopo traffico. **Solo documentazione** fino a metriche pilota VT; nessun modulo pagamenti in codice in questa fase.

**Motivazione:** Evitare roadmap duplicate e chiarire regole UI (no riduzione mappa su mobile).

**Conseguenze:** §8 POSIZIONAMENTO e Fase 5 ROADMAP puntano a MONETIZZAZIONE.md; Fase 3 in `docs/roadmap/ROADMAP.md` allineata al Livello 1; implementazione tecnica su decisione esplicita post-pilota.

---

## 2026-12-30 — Motore ricerca pilota (costo / beneficio)

**Decisione:** Pilota VT con **Perplexity Search Fast** on-demand (URL → Radar/collect), **collect + connettori** sulla spina dorsale; tabella eventi LLM **solo su buchi**; **ChatGPT nel browser** per benchmark manuale recall/spesa. **Niente** doppio motore API (OpenAI + Perplexity tabelle) in parallelo sul pilota. Territori futuri: accensione **per ambito operativo** (sotto-territori per metropoli; accorpamenti opzionali per province piccole).

**Motivazione:** Massimo risultato, minima spesa; qualità pin da pagine ufficiali, non da sole risposte chat.

**Conseguenze:** `CHECKLIST_MARCO.md`, `POLITICA_CONTENUTI_E_FONTI.md`; PR `discovery:auto` e secret `PERPLEXITY_API_KEY` secondo checklist.

---

## 2026-12-30 — Contenuti: intermediario → origine

**Decisione:** Da fonti **editoriali** (es. ViterboToday, TusciaUp) estrarre solo metadati e **risolvere `event_url` verso l’organizzatore** quando possibile; descrizione e immagine dalla **pagina ufficiale**. Se l’origine **non** si trova: **non** scartare l’evento — pin **minimale** (titolo, data, luogo, link segnalazione) **senza** copiare testo/foto del portale; arricchimento proprio (AI/illustrativo) solo in un secondo passo.

**Motivazione:** Ridurre rischio diritto d’autore / concorrenza con testate; allineamento al valore per organizzatori.

**Conseguenze:** `enrichCollectedEventCanonical` in collector; `packages/core/src/event-canonical.ts`; doc `POLITICA_CONTENUTI_E_FONTI.md`.

---

## 2026-12-31 — Nessun testo copiato da aggregatori (caso Eventi della Tuscia)

**Decisione:** In tutta l’app (scheda, Info, Migliora, DB) **non** mostrare link né corpo redazionale di aggregatori concorrenti. Se non c’è origine organizzatore: **scheda essenziale Atlas**; se c’è origine: link, foto e testo solo da lì. Locandine intermediarie mai ripubblicate.

**Motivazione:** Caso Vitorchiano (articolo Eventi della Tuscia in Info + descrizione clonata); rischio plagio/concorrenza.

**Conseguenze:** `eventidellatuscia.it` in lista intermediari; `buildMinimalEventDescription` / `isEditorialProseDescription`; RSS senza excerpt; `fix:editorial-public` esteso.

---

## 2026-12-31 — Cinema provincia: doppia fonte MYmovies + ComingSoon

**Decisione:** Il sync utilità (`sync:utilities`) unisce il palinsesto provinciale **MYmovies** con le pagine «trova cinema» **ComingSoon** (`?idf=…`), poi salva sale **censite** anche senza orari oggi (`mergeCinemaVenuesWithRegistry`).

**Motivazione:** La pagina provincia MYmovies spesso elenca una sola sala con orari; ComingSoon ripete o integra i palinsesti e resta raggiungibile anche da CI quando serve ridondanza.

**Conseguenze:** `fetchMergedCinemaListings`, `parse-comingsoon.ts`, servizio `cinema-listings-comingsoon-province`; etichetta fonte `MYmovies · ComingSoon` in mappa.
