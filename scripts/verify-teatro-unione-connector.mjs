import assert from "node:assert/strict";
import {
  extractTeatroUnionePostUrls,
  parseTeatroUnioneEventPage,
} from "../packages/collector/dist/connectors/teatro-unione.js";

const sampleHome = `
<a href="https://www.teatrounioneviterbo.it/concerto-di-capodanno-portraits/">Portraits</a>
<a href="https://www.teatrounioneviterbo.it/contatti/">Contatti</a>
`;

const urls = extractTeatroUnionePostUrls(sampleHome);
assert.ok(urls.some((u) => u.includes("concerto-di-capodanno-portraits")));
assert.ok(!urls.some((u) => u.includes("contatti")));

const sampleArticle = `
<h1 class="entry-title">Concerto di Capodanno "Portraits"</h1>
<div class="entry-content">
<p>Venerdì 1 gennaio 2027, ore 18:30</p>
<p>Fondazione Carivit presenta il concerto.</p>
</div>
`;

const ev = parseTeatroUnioneEventPage(
  sampleArticle,
  "https://www.teatrounioneviterbo.it/concerto-di-capodanno-portraits/",
  { referenceDate: new Date("2026-12-01T12:00:00+01:00") },
);
assert.ok(ev);
assert.equal(ev.title.toLowerCase().includes("portraits"), true);
assert.equal(ev.start_date.slice(0, 10), "2027-01-01");
const timeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}).formatToParts(new Date(ev.start_date));
const hh = timeParts.find((p) => p.type === "hour")?.value;
const mm = timeParts.find((p) => p.type === "minute")?.value;
assert.equal(`${hh}:${mm}`, "18:30");
assert.equal(ev.city, "Viterbo");

console.log("verify-teatro-unione-connector: OK");