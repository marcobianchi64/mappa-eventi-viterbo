# Monetizzazione e vetrina — Project Atlas

Documento unico per **offerta commerciale**, **vetrina organizzatori** e **regole prodotto**. Integra:

- [REGISTRO_DECISIONI.md](../decisioni/REGISTRO_DECISIONI.md) — «Evento in evidenza» / «Promosso» (2026-07-13), vetrina A→D (2026-12-19)
- [POSIZIONAMENTO_E_AUTOMAZIONE.md](./POSIZIONAMENTO_E_AUTOMAZIONE.md) §8 — costi tecnici per fase
- [ROADMAP.md](../ROADMAP.md) Fase 5 — checklist implementazione

**Stato:** linee guida approvate a livello progetto; **nessun modulo pagamenti in codice** finché il pilota VT non ha metriche minime di uso (vedi §6). Prezzi pilota **indicativi**, da confermare prima della prima campagna.

---

## 1. Principi (non negoziabili nel pilota)

| Regola | Dettaglio |
|--------|-----------|
| Gratis per sempre | Pin sulla mappa, scheda evento, link **sito e social** (fino a ~5 URL), storico automatico dagli eventi già pubblicati su Atlas |
| Mai a pagamento | Essere sulla mappa, avere scheda minima, comparire nel calendario ordinario |
| Trasparenza | Ogni elemento a pagamento etichettato **«Promosso»** o **«Partner»** |
| Mobile | **Non** ridurre l’area mappa per pubblicità; visibilità extra via **elenco/calendario**, pin distinto, fascia sottile opzionale sopra la lista |
| Timing | Prima copertura e diffusione VT, poi moneta; coerente con criterio successo pilota (qualità prima del fatturato) |

---

## 2. Offerta per livelli

### Livello 0 — Base (gratuito)

- Profilo organizzatore minimo (nome, comune, link web e social).
- Eventi futuri + **archivio passati** (stesso inserzionista, solo dati verificati in DB).
- Fino a **3 locandine** in gallery (da raccolta o upload compresso).
- Nessun abbonamento obbligatorio.

**Implementazione:** Fase roadmap **A** (+ base **B** per upload).

### Livello 1 — Evento promosso (prima monetizzazione)

Prodotto test già deciso nel registro (7 giorni; estendibile a 14 in pilota).

| Aspetto | Scelta |
|---------|--------|
| Cosa si acquista | Visibilità su **un evento** per 7–14 giorni |
| Dove si vede | Pin/icona distinta in mappa; priorità in **elenco/calendario** territorio (cap slot contemporanei); opz. riga «In evidenza» sopra lista eventi |
| Prezzo indicativo pilota VT | **10–25 € / evento** (test A/B a **5 €** solo su inviti mirati) |
| Operatività iniziale | Attivazione **manuale** (P.IVA personale); in seguito link Stripe o equivalente |
| Tecnica (futura) | Flag su evento (es. `promoted`, scadenza campagna); colonna già prevista in schema `events` |

**Implementazione:** Fase roadmap **D**; prerequisito metriche §6.

### Livello 2 — Scheda arricchita (seconda monetizzazione)

| Aspetto | Scelta |
|---------|--------|
| Cosa si acquista | Gallery estesa (**10–15 foto**), ordinamento in evidenza, badge **Partner** |
| Prezzo indicativo | **5–15 € / stagione** o upgrade una tantum (preferibile a abbonamento mensile iniziale) |
| Gratis vs paid | Oltre **3 locandine** → Livello 2 o moderazione |

**Implementazione:** dopo **B** stabilizzata.

### Livello 3 — Slot territorio (solo con traffico)

- Banner **statico** in home/elenco territorio (1–2 rotazioni), no animazioni invasive.
- Prezzo a preventivo / pacchetti commercio locale.
- **Implementazione:** scala multi-provincia + analytics.

### Opzionale (molto dopo)

- Biglietti / prenotazioni — [ROADMAP.md](../ROADMAP.md) Fase 5, non nel primo ciclo moneta.

---

## 3. Vetrina organizzatori ↔ moneta (fasi A–D)

| Fase | Prodotto | Monetizzazione |
|------|----------|----------------|
| **A** | Pagina organizzatore, passati/futuri, link | Livello 0 |
| **B** | Upload foto (cap gratis 3) | Prep Livello 2 |
| **C** | Max 2 clip brevi (vincoli peso/durata) | Solo in pacchetto Partner |
| **D** | UI promossi + slot lista | Livello 1 (+ slot Livello 3 se previsto) |

Dettaglio costi infrastrutturali: [POSIZIONAMENTO_E_AUTOMAZIONE.md](./POSIZIONAMENTO_E_AUTOMAZIONE.md) §8.

---

## 4. Regole UI (promossi)

1. Etichetta **«Promosso»** visibile su scheda evento e in elenco.
2. Mappa: stessa area utile; pin promosso **distinto** (stile, non dimensione eccessiva).
3. Elenco: massimo **N** eventi promossi in cima (N da fissare in implementazione, es. 3–5).
4. Nessun contenuto promosso senza `verified` e date valide (stesse regole qualità Atlas).

---

## 5. Scenari ricavo (ordini di grandezza, non previsioni)

Solo per allineare obiettivi; aggiornare con dati VT reali.

| Scenario | Promozioni evento / anno (Italia, maturo) | ~15 € lordi / promozione |
|----------|-------------------------------------------|---------------------------|
| Conservativo | 500 | ~7,5 k€ |
| Base | 5.000 | ~75 k€ |
| Ottimistico | 30.000 | ~450 k€ |

La moneta realisticamente grava su una **frazione** degli eventi pubblicati (promozioni), non su tutti gli eventi in archivio.

---

## 6. Prerequisiti prima del codice moneta

- [ ] Pilota VT: organizzatori unici e eventi/mese stabili (motore + outreach).
- [ ] Metriche minime: visite mappa, aperture scheda evento (anche manuali all’inizio).
- [ ] Conferma prezzo pilota Livello 1 e cap locandine Livello 0.
- [ ] Checklist [roadmap/ROADMAP.md](../roadmap/ROADMAP.md) Fase 3 (campagne, etichetta, flusso P.IVA, metriche) completata **almeno una volta** in secco o con partner test.

**Nota tecnica:** il campo `events.promoted` e il concetto «promoted» in Radar (`source_candidates` → `sources`) sono **domini diversi**; la moneta riguarda solo gli **eventi** in mappa pubblica.

---

## 7. Implementazione futura (riferimento)

| Componente | Quando |
|------------|--------|
| Profilo organizzatore + storico | Fase A |
| Gallery e cap foto | Fase B |
| UI «Promosso» + ordinamento elenco | Fase D / Livello 1 |
| Pagamenti automatizzati | Dopo prima campagna manuale riuscita |

---

*Ultimo aggiornamento: dicembre 2026 — documento progetto; implementazione codice su decisione esplicita post-pilota.*