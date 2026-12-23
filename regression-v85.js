"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { genererPlan, TYPES_COURSE } = require("../plan.js");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const source = fs.readFileSync(path.join(root, "plan.js"), "utf8");
assert.match(html, /<select id="badminton">\s*<option value="aucun" selected>Aucun<\/option>/);
assert.match(app, /badminton: \["aucun", "mardi", "jeudi", "deux"\]\.indexOf\(source\.badminton\) >= 0 \? source\.badminton : "aucun"/);
assert.match(app, /function lirePreferenceLocale\(cle\) \{ try \{ return localStorage\.getItem\(cle\); \} catch \{ return null; \} \}/);
assert.match(app, /function ecrirePreferenceLocale\(cle, valeur\) \{ try \{ localStorage\.setItem\(cle, valeur\); return true; \} catch \{ return false; \} \}/);
assert.doesNotMatch(app, /function remplirProtocolesHiitLog\s*\(/);
assert.match(html, /Arrête immédiatement l’exercice et demande une aide médicale urgente/);
assert.match(html, /douleur thoracique.*malaise.*palpitations.*essoufflement anormal/i);
const start = new Date(2026, 0, 5, 12);
function plan(distance, semaines) {
  const course = new Date(start); course.setDate(course.getDate() + semaines * 7 - 2);
  const yyyy = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  return genererPlan({ niveau:"intermediaire", distance, semaines, debut:yyyy(start), course:yyyy(course), materiel:[], repos:4, badminton:"aucun" }, {}, start);
}
for (const [distance, weeks] of [["21.1", 10], ["42.195", 16]]) {
  const result = plan(distance, weeks);
  const expected = distance === "21.1" ? 2 : 3;
  assert.equal(result.length, weeks);
  assert.deepEqual(result.filter(w=>w.affutage).map(w=>weeks-w.numero), Array.from({length:expected},(_,i)=>expected-1-i), `${distance} taper duration`);
  const taperVolumes = result.filter(w=>w.affutage).map(w=>w.jours.filter(d=>TYPES_COURSE.includes(d.type)).reduce((sum,d)=>sum+d.exos.reduce((part,e)=>part+(Number(e.duree)||0),0),0));
  for (let i=1;i<taperVolumes.length;i++) assert.ok(taperVolumes[i] < taperVolumes[i-1], `${distance} taper running volume progressively reduces`);
}
const trail = plan("trail60", 16);
assert.deepEqual(trail.filter(w=>w.affutage).map(w=>16-w.numero), [2,1,0], "trail keeps its prior three final taper weeks");
const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(htmlIds.length, new Set(htmlIds).size, "HTML ids are unique");
assert.match(html, /id="course-view-protocole"/);
assert.match(html, /id="hiit-log-protocole"/);
assert.doesNotMatch(html, /\s(?:style|onclick)\s*=/i);
console.log("PASS regression-v85: badminton default, safe preference helpers, unused HIIT helper removed, medical notice, road taper weeks/progressive running-volume reductions, trail taper retained, CSP/IDs/protocol controls.");
