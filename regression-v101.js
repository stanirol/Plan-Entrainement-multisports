"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const P = require("../plan.js");
const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const headers = fs.readFileSync(path.join(root, "_headers"), "utf8");

const monday = "2026-01-05";
for (const [date, day] of [["2026-01-10", "samedi"], ["2026-01-11", "dimanche"]])
  assert.equal(P.validerDateTournoi(date, day, monday), true);
for (const [date, day] of [["2026-01-11", "samedi"], ["2026-01-10", "dimanche"], ["2026-01-17", "samedi"], ["2026-02-30", "dimanche"]])
  assert.equal(P.validerDateTournoi(date, day, monday), false);

assert.match(app, /class="petit enregistrer-tournois"[^>]*>Enregistrer/);
assert.match(app, /role="status" aria-live="polite"/);
assert.match(app, /Modifications non enregistrées\./);
assert.match(app, /Dates des tournois enregistrées\./);
assert.match(app, /datesTournoisBrouillon/);
assert.match(app, /if\(e\.target\.matches\("\.tournoi-date"\)\).*?return;/s);
assert.match(app, /datesTournoisBrouillon\[cle\]\?\.[^)]*\?\?/);
assert.doesNotMatch(app.match(/if\(e\.target\.matches\("\.tournoi-date"\)\)[^\n]*/)?.[0] || "", /ecrire\(CLE_TOURNOIS/);
assert.match(app, /if\(choix!=="aucun"&&!validerDateTournoi\(date,jour,cle\)\)/);
assert.match(app, /ecrire\(CLE_TOURNOIS,tournoisSem\);retoursDatesTournois\.add\(cle\);afficher\(\)/);
assert.match(app, /htmlDureeReelle\(jour,data,"auj-",jour\.type === "tournoi_simple" \|\| jour\.type === "tournoi_double"\)/);
assert.match(app, /distanceDesactivee \? "disabled" : ""/);
assert.match(app, /distance == null \|\| distanceDesactivee \? "disabled" : ""/);
assert.match(app, /Le kilométrage n’est pas suivi pour un tournoi\./);
assert.match(app, /duree-reelle-input/); // La durée réelle reste éditable.
assert.match(html, /Version de l’application : v102/);
assert.match(sw, /plan-entrainement-v102/);
assert.match(headers, /connect-src 'self'/);
assert.match(html, /connect-src 'self'/);
assert.doesNotMatch(app, /console\.(?:log|warn|error)\([^)]*(?:journal|douleur|query|event\.error|event\.message|event\.reason)/i);
console.log("PASS regression-v101: dates samedi/dimanche validées explicitement avant application, confirmation accessible, kilométrage et effacement désactivés dans Aujourd’hui pour un tournoi, durée conservée, version/cache/CSP.");
