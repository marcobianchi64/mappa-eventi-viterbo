# Canali organizzatori — priorità e strumenti Atlas

Criteri oggettivi per Pro Loco, Comuni e associazioni nel pilota VT. Allineato a `POLITICA_CONTENUTI_E_FONTI.md` (materiale **da loro**, non copiato da intermediari).

## Cosa usano di più (ordine pratico)

| Priorità | Canale | Perché | Cosa chiediamo |
|----------|--------|--------|----------------|
| **1** | **Link pagina ufficiale** (Comune, teatro, sito evento) | Zero doppio inserimento; testo e locandina dalla **origine**; conforme legale | Un URL per evento (o calendario) |
| **2** | **WhatsApp** | Molto usato tra operatori locali; bassa frizione | Link + eventuale foto locandina in chat |
| **3** | **Email / comunicata** | Abitudine verso redazioni; spesso PDF/locandina allegata | Inoltro comunicati a casella operazioni (stesso contenuto che mandano a testate) |
| **4** | **Form mappa «Inserisci»** | Utile se già conoscono Atlas | Titolo, date, link, contatto email/WhatsApp |
| **5** | **Facebook evento** | Diffuso ma non automatizziamo scraping in Fase 1 | Solo se inviano link pubblico o segnalazione manuale |

**Non** aspettarsi che compilino form su decine di portali: molti vi **aggiungono alla mailing list** o inoltrano la stessa mail alla redazione.

## Cosa fa già Atlas

| Strumento | Dove | Note |
|-----------|------|------|
| **Inserisci / Migliora** | Mappa pubblica | Link ufficiale in evidenza; contatto **email o WhatsApp**; revisione prima di pubblicare |
| **CTA WhatsApp organizzatori** | Modulo inserimento | Se `VITE_ATLAS_OPS_WHATSAPP` è in `apps/web/.env` — messaggio precompilato per invio link/locandina |
| **Conferma WhatsApp post-invio** | Dopo segnalazione | Codice `ATL-…` + possibilità di allegare materiale in chat |
| **Collect** | Backend | Se il link è su dominio organizzatore, descrizione/locandina da pagina ufficiale |
| **Anagrafica Organizzatori** | Control Center | Outreach email (PEC); stato `outreach_status` |
| **Scoperta / import** | Control Center | Per comunicate incollate o tabelle con `url_evento` |

## Workflow operativo consigliato (Marco)

1. **Outreach** (tab Organizzatori): email breve con **due opzioni** — *(A)* link pagina evento *(B)* rispondere/inoltrare comunicate a email ops.
2. **WhatsApp ops** configurato su mappa → stesso invito nel footer del modulo inserimento.
3. **Arrivo mail/WhatsApp:** estrarre titolo, date, comune, luogo, **url_evento**; locandina solo se **loro** allegato o da pagina ufficiale; pubblicare via Scoperta, import o approvazione segnalazione.
4. **Non** ripubblicare corpi redazionali di aggregatori; vedi `fix:editorial-public` e PR policy intermediari.

## Bozza invito email (da personalizzare)

Oggetto: *Project Atlas — mappa eventi gratuita per [Comune / Pro Loco]*

> Buongiorno,  
> siamo **Project Atlas**, mappa gratuita degli eventi in provincia di Viterbo.  
> Per inserire un evento vi chiediamo il modo più semplice per voi:  
> **1)** il **link della pagina ufficiale** dell’evento (Comune, associazione, vostro sito), oppure  
> **2)** inoltrateci la **stessa comunicata** che inviate alle testate (testo + locandina), oppure  
> **3)** dalla mappa **[URL mappa]** → **Inserisci evento** (o WhatsApp se indicato sul sito).  
> Non chiediamo abbonamenti per comparire sulla mappa.  
> Cordiali saluti, …

## Evoluzione (dopo pilota)

- Casella email dedicata + etichettatura (senza parsing automatico finché non ci sono volumi).
- Portale organizzatore con upload locandina e licenza d’uso (Fase 5 B).
- Template risposta automatica con istruzioni link-first.

## Riferimenti

- [ANAGRAFICA_ORGANIZZATORI.md](./ANAGRAFICA_ORGANIZZATORI.md)
- [ATLAS_OPERAZIONI.md](./ATLAS_OPERAZIONI.md) — segnalazioni e `VITE_ATLAS_OPS_WHATSAPP`
- [CHECKLIST_MARCO.md](./CHECKLIST_MARCO.md) — outreach passo 6