import assert from "node:assert/strict";
import {
  isIntermediaryEventUrl,
  isEditorialProseDescription,
  pickOfficialOutboundUrl,
  extractEventDescriptionFromHtml,
  sanitizeEventForPublicDisplay,
  buildMinimalEventDescription,
  inferCategoryFromTitle,
} from "@atlas/core";

const ARTICLE = "https://www.viterbotoday.it/eventi/eventi-viterbo-2026-programma.html";

const FIXTURE = `
<a href="https://citynews.it/privacy">privacy</a>
<a href="https://comune.viterbo.it/vivi-viterbo-2026/">Programma ufficiale</a>
<a href="https://www.viterbotoday.it/eventi/altro.html">Altro</a>
`;

assert.equal(isIntermediaryEventUrl(ARTICLE), true);
assert.equal(isIntermediaryEventUrl("https://comune.viterbo.it/eventi/1"), false);

const official = pickOfficialOutboundUrl(FIXTURE, ARTICLE);
assert.equal(official, "https://comune.viterbo.it/vivi-viterbo-2026/");

const descHtml = `<meta property="og:description" content="Calendario eventi 2026 nel centro storico." />`;
assert.equal(
  extractEventDescriptionFromHtml(descHtml),
  "Calendario eventi 2026 nel centro storico.",
);

const raw = {
  title: "Sagra",
  event_url: "https://www.tusciaeventi.it/it/foo",
  image_url: "https://www.tusciaeventi.it/it/wp-content/uploads/x.jpg",
  description: "Segnalazione editoriale: https://www.viterbotoday.it/x",
};
const pub = sanitizeEventForPublicDisplay(raw);
assert.equal(pub.event_url, null);
assert.equal(pub.image_url, null);
assert.equal(isEditorialProseDescription(pub.description), false);

assert.equal(isIntermediaryEventUrl("https://www.eventidellatuscia.it/natale-vitorchiano/"), true);

const vitorchianoProse =
  "2026-2027, promosso dall'amministrazione comunale di Vitorchiano in stretta collaborazione con associazioni [...]";
assert.equal(isEditorialProseDescription(vitorchianoProse), true);

const minimal = buildMinimalEventDescription({
  title: "Natale Vitorchianese",
  start_date: "2026-12-06T00:00:00.000Z",
  end_date: "2027-01-06T00:00:00.000Z",
  venue: "Vitorchiano",
  city: "Vitorchiano",
});
assert.match(minimal, /Vitorchiano/);
assert.doesNotMatch(minimal, /promosso dall/i);

const competitor = {
  title: "Natale Vitorchianese",
  start_date: "2026-12-06T00:00:00.000Z",
  end_date: "2027-01-06T00:00:00.000Z",
  venue: "Vitorchiano",
  city: "Vitorchiano",
  event_url: "https://www.eventidellatuscia.it/foo",
  image_url: null,
  description: vitorchianoProse,
};
const cleaned = sanitizeEventForPublicDisplay(competitor);
assert.equal(cleaned.event_url, null);
assert.equal(isEditorialProseDescription(cleaned.description), false);

assert.equal(
  inferCategoryFromTitle("8ª Manifestazione Tradizioni Popolari Centrostoriche di Calvi"),
  "culture",
);

console.log("verify-canonical-event: ok");