# Roadmap Project Atlas

**Strategia prodotto (automazione, concorrenza, immagini):** [strategia/POSIZIONAMENTO_E_AUTOMAZIONE.md](./strategia/POSIZIONAMENTO_E_AUTOMAZIONE.md)

## Fase 1 — Fondamenta (completata in questa riprogettazione)

- [x] Monorepo modulare con TypeScript
- [x] Package condiviso tipi e logica dominio
- [x] Client Supabase centralizzato
- [x] Migrazione funzionalità mappa e admin
- [x] Documentazione architettura e schema DB
- [x] CI build e deploy GitHub Pages

## Fase 2 — Sicurezza e qualità dati

- [ ] Applicare policy RLS su Supabase (vedi `supabase/schema.sql`)
- [ ] Validazione lato server (Edge Functions o trigger DB)
- [ ] Rate limiting su inserimento eventi
- [ ] Audit log modifiche admin
- [ ] Test unitari su `@atlas/core` e test E2E mappa

## Fase 3 — Esperienza utente

- [ ] PWA con service worker e cache eventi
- [ ] Notifiche promemoria reali (Web Push / email)
- [x] Filtri per categoria e vista Calendario (mappa + elenco a pagina)
- [ ] Itinerari tematici e percorsi multi-evento
- [ ] Internazionalizzazione (IT/EN)

## Fase 4 — Scalabilità territoriale

- [ ] Configurazione multi-territorio (non solo Viterbo) — vedi [POSIZIONAMENTO_E_AUTOMAZIONE.md](./strategia/POSIZIONAMENTO_E_AUTOMAZIONE.md) §7
- [ ] Import automatico da RSS e API/HTML comunali (social solo con policy e costi dedicati)
- [ ] Arricchimento immagini in pipeline server (alternativa a `fix:images` manuale)
- [ ] Dashboard analytics per organizzatori
- [ ] API pubblica read-only per partner

## Fase 5 — Organizzatori, vetrina e monetizzazione

**Riferimento unico:** [strategia/MONETIZZAZIONE.md](./strategia/MONETIZZAZIONE.md). Costi infra: [POSIZIONAMENTO_E_AUTOMAZIONE.md](./strategia/POSIZIONAMENTO_E_AUTOMAZIONE.md) §8.

- [ ] **A** — Profilo organizzatore + eventi passati/futuri (Livello 0)
- [ ] **B** — Upload foto; 3 locandine gratis, oltre → Livello 2
- [ ] **C** — Video brevi opzionali (cap rigido; pacchetto Partner)
- [ ] Outreach (Pro Loco, associazioni, attività) verso modulo pubblico esistente
- [ ] **D** — UI «Promosso» + evento in evidenza (Livello 1; dopo metriche pilota VT)
- [ ] Slot territorio statici (Livello 3)
- [ ] Modulo biglietti / prenotazioni (opzionale, più tardi)

**Codice pagamenti:** solo dopo [roadmap/ROADMAP.md](./roadmap/ROADMAP.md) Fase 3 e prima campagna manuale.
