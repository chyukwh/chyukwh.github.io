// Run with node check.mjs. No dependencies or browser are required.
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const load = (path, name) => runInNewContext(read(path) + "\n" + name);
const places = load("places.js", "PLACES"),
  trips = load("trips.js", "TRIPS");
const rubric = load("rubric.js", "RUBRIC"),
  credits = load("assets/credits.js", "CREDITS");
const ids = new Set(places.map((p) => p.id));
assert.equal(ids.size, places.length);
assert.equal(new Set(trips.map((r) => r.id)).size, trips.length);
for (const p of places) {
  assert.ok(p.en && p.zh && /^[EWSN]$/.test(p.region));
  assert.ok(Number.isInteger(p.type) && p.type >= 0 && p.type < 8);
  const [lat, lng] = p.point;
  assert.ok(lat > 49 && lat < 61 && lng > -9 && lng < 2.5);
  assert.ok(trips.some((r) => r.places.includes(p.id)));
}
for (const r of trips) {
  assert.ok(
    r.start <= r.end && r.places.length && r.places.every((i) => ids.has(i)),
  );
  if (process.argv.includes("--public"))
    assert.ok([r.start, r.end].every((d) => /^\d{4}-\d{2}$/.test(d)));
}
if (process.argv.includes("--public")) assert.ok(places.every((p) => !p.note));
// Confirm every route annotation still belongs to its original trip.
const tripIds = new Map(trips.map((r) => [String(r.id), r.places]));
for (const [id, order] of Object.entries(
  load("journal-order.js", "JOURNAL_ORDER"),
)) {
  assert.deepEqual([...order].sort(), [...tripIds.get(id)].sort());
}
const hasDays = existsSync(new URL("journal-days.js", import.meta.url));
assert.equal(read("index.html").includes('src="journal-days.js"'), hasDays);
if (process.argv.includes("--public")) assert.equal(hasDays, false);
if (hasDays)
  for (const [id, days] of Object.entries(
    load("journal-days.js", "JOURNAL_DAYS"),
  )) {
    const points = new Set(days.flatMap(([, members]) => members));
    assert.deepEqual([...points].sort(), [...tripIds.get(id)].sort());
  }
for (const [id, [src, author, license, url]] of Object.entries(credits)) {
  assert.ok(
    src.startsWith("https://commons.wikimedia.org/") &&
      author &&
      license &&
      url.startsWith("https://"),
  );
  for (const prefix of ["", "full-"])
    assert.ok(
      existsSync(new URL("assets/" + prefix + id + ".webp", import.meta.url)),
    );
}
assert.equal(rubric.length, 9);
for (const group of rubric)
  assert.equal(
    group.reduce((n, d) => n + d[2], 0),
    100,
  );
const source = read("app.js");
const evaluate = runInNewContext(
  "(" +
    source
      .slice(
        source.indexOf("function evaluate("),
        source.indexOf("function badge("),
      )
      .trim() +
    ")",
  {
    RUBRIC: rubric,
    db: {
      scores: {
        zero: [0, 0, 0],
        partial: [90, 90],
        provisional: [90, 90, null, 80],
        round: [0, 85, 95],
        max: [100, 100, 100, 100, 100],
      },
    },
  },
);
assert.equal(evaluate("partial", 0).score, null);
assert.equal(evaluate("zero", 0).score, 0);
assert.equal(evaluate("provisional", 0).weight, 65);
assert.equal(evaluate("round", 0).score, 56.3);
assert.equal(evaluate("max", 0).grade, "S+");
const seen = new Set();
for (const year of new Set(trips.map((r) => r.start.slice(0, 4)).sort())) {
  const group = trips.filter((r) => r.start.startsWith(year));
  const here = new Set(group.flatMap((r) => r.places));
  const before = seen.size;
  here.forEach((i) => seen.add(i));
  console.log(
    year,
    group.length,
    "trips,",
    here.size,
    "places,",
    seen.size - before,
    "new",
  );
}
console.log(
  "OK",
  ids.size,
  "places,",
  trips.length,
  "trips,",
  Object.keys(credits).length,
  "illustrations",
);
