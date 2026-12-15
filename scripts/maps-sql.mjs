// The maps and the countries of each, as the database needs them to check
// that a round asks what its map has (supabase/migrations). lib/countries.ts
// is where they are defined; this writes them out as SQL.
//
//   node scripts/maps-sql.mjs           prints the SQL
//   node scripts/maps-sql.mjs --check   fails when the migrations say otherwise
//
// When the maps change, put the printed block into a new migration.

import { readFileSync, readdirSync } from "node:fs";
import { AREAS, countriesOf } from "../lib/countries.ts";

const BEGIN = "-- maps:begin (written by scripts/maps-sql.mjs)";
const END = "-- maps:end";

const rows = AREAS.map(
  (area) =>
    `  ('${area.slug}', '{${countriesOf(area)
      .map((country) => country.id)
      .join(",")}}')`,
);
const sql = [
  BEGIN,
  "insert into public.maps (slug, ids) values",
  rows.join(",\n"),
  "on conflict (slug) do update set ids = excluded.ids;",
  END,
].join("\n");

if (!process.argv.includes("--check")) {
  console.log(sql);
} else {
  const dir = new URL("../supabase/migrations/", import.meta.url);
  // The block of the newest migration that has one is what the database ends up with.
  let latest = null;
  for (const name of readdirSync(dir).sort()) {
    const text = readFileSync(new URL(name, dir), "utf8");
    const from = text.lastIndexOf(BEGIN);
    const to = text.indexOf(END, from);
    if (from !== -1 && to !== -1) latest = { name, block: text.slice(from, to + END.length) };
  }
  if (!latest) {
    console.error("No migration states the maps.");
    process.exit(1);
  }
  if (latest.block !== sql) {
    console.error(
      `The maps in ${latest.name} differ from lib/countries.ts. ` +
        "Put the output of `node scripts/maps-sql.mjs` into a new migration.",
    );
    process.exit(1);
  }
  console.log(`The maps in ${latest.name} match lib/countries.ts.`);
}
