"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { genererPlan } = require("../plan.js");

const cfg = { semaines: 5, niveau: "intermediaire", badminton: "deux", natationActive: false,
  repos: 4, distance: "", course: "", debut: "2026-12-28", materiel: [] };
const now = new Date("2026-12-22T12:00:00Z");
const at = (plan, monday) => plan.find(w => w.date.toISOString().slice(0, 10) === monday);

// A weekly explicit "aucun" must remove badminton from that week's Tuesday.
const explicitNone = genererPlan(cfg, {}, now, { "2026-12-28": "aucun" });
assert.equal(at(explicitNone, "2026-12-28").badminton, "aucun");
assert.notEqual(at(explicitNone, "2026-12-28").jours[1].type, "badminton");

// Each week reads only its own explicit selection; unset weeks display the default "aucun".
const inherited = genererPlan(cfg, {}, now, {
  "2027-01-04": "aucun", "2027-01-18": "jeudi"
});
assert.equal(at(inherited, "2026-12-28").badminton, "aucun", "unset week displays explicit default");
assert.equal(at(inherited, "2027-01-04").badminton, "aucun");
assert.equal(at(inherited, "2027-01-11").badminton, "aucun", "unset week does not inherit previous explicit choice");
assert.equal(at(inherited, "2027-01-18").badminton, "jeudi", "explicit choice overrides inherited value");
assert.equal(at(inherited, "2027-01-25").badminton, "aucun", "later unset week also defaults explicitly to none");
const priorChoice = genererPlan(cfg, {}, now, { "2026-12-21": "aucun" });
assert.equal(at(priorChoice, "2026-12-28").badminton, "aucun", "prior choice is not carried into a new week");

// The select is populated from the same resolved s.badminton used to generate the plan.
const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
const renderMatch = app.match(/function htmlBadminton\(s\)\s*\{[\s\S]*?\n\}/);
assert.ok(renderMatch, "weekly badminton select renderer exists");
const renderBadminton = new Function("cfg", "ecrireDate", `return (${renderMatch[0]});`)({ badmintonAbsent: false }, d => d.toISOString().slice(0, 10));
for (const week of inherited) {
  const html = renderBadminton(week);
  const selected = [...html.matchAll(/<option value="(aucun|mardi|jeudi|deux)" selected>/g)].map(match => match[1]);
  assert.deepEqual(selected, [week.badminton], "displayed select equals the generated plan value");
}

// Switching settings cannot convert an already completed/logged badminton session.
const savedDate = "2026-12-29";
const logged = { [`${savedDate}|badminton`]: { fait: true, dureeMinutes: 75 } };
const generatedBefore = genererPlan(cfg, logged, now);
assert.equal(at(generatedBefore, "2026-12-28").jours[1].type, "badminton");
const preserve = { [savedDate]: { ...at(generatedBefore, "2026-12-28").jours[1], exos: at(generatedBefore, "2026-12-28").jours[1].exos } };
const switched = genererPlan(cfg, logged, now, { "2026-12-28": "aucun" }, {}, {}, {}, {}, [], false, preserve);
assert.equal(at(switched, "2026-12-28").jours[1].type, "badminton");
assert.equal(at(switched, "2026-12-28").jours[1].cle, `${savedDate}|badminton`);
assert.equal(logged[`${savedDate}|badminton`].fait, true);

console.log("PASS regression-v81 adapted for v82: default aucun, no carry-over, displayed selection aligned with plan, completed/logged session preserved.");
