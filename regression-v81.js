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

// Before an explicit weekly choice, the global setting is used. Later unset weeks
// inherit the latest preceding explicit choice; a subsequent explicit value resets it.
const inherited = genererPlan(cfg, {}, now, {
  "2027-01-04": "aucun", "2027-01-18": "jeudi"
});
assert.equal(at(inherited, "2026-12-28").badminton, "deux", "first unset week starts from global setting");
assert.equal(at(inherited, "2027-01-04").badminton, "aucun");
assert.equal(at(inherited, "2027-01-11").badminton, "aucun", "unset week inherits previous explicit choice");
assert.equal(at(inherited, "2027-01-18").badminton, "jeudi", "explicit choice overrides inherited value");
assert.equal(at(inherited, "2027-01-25").badminton, "jeudi", "later unset week inherits latest explicit choice");
const priorChoice = genererPlan(cfg, {}, now, { "2026-12-21": "aucun" });
assert.equal(at(priorChoice, "2026-12-28").badminton, "aucun", "latest prior explicit choice seeds first displayed week");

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

console.log("PASS regression-v81: aucun mardi, héritage déterministe, valeur du select alignée sur le plan, séance faite/loggée conservée.");
