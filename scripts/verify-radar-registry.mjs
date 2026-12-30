import { readdirSync, readFileSync } from "node:fs";
import { AUTO_SOURCES } from "@atlas/collector";

const migrationSql = readdirSync("supabase/migrations")
  .filter((f) => f.endsWith(".sql"))
  .map((f) => readFileSync(`supabase/migrations/${f}`, "utf8"))
  .join("\n");

const ids = AUTO_SOURCES.map((s) => s.id);
for (const id of ids) {
  if (!migrationSql.includes(`'${id}'`)) {
    console.error(`verify-radar-registry: ${id} mancante nelle migration SQL`);
    process.exit(1);
  }
}

const connectors = new Set(AUTO_SOURCES.map((s) => s.connector));
for (const c of connectors) {
  if (!migrationSql.includes(`'${c}'`)) {
    console.warn(`verify-radar-registry: connettore ${c} non citato in migration (ok se backfill)`);
  }
}

console.log(`verify-radar-registry OK — ${ids.length} fonti statiche, migration SQL presenti`);
