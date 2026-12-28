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

// Les deux options hebdomadaires gardent « Aucun »; aucun tournoi double le samedi.
assert.match(app, /jour\("samedi","Samedi · simple",o\.samedi\|\|"aucun"\)/);
assert.match(app, /jour\("dimanche","Dimanche · double",o\.dimanche\|\|"aucun"\)/);
assert.match(app, /opt\("aucun","Aucun — séance planifiée",choix\)/);
assert.match(app, /nom==="samedi"\?opt\("simple","Tournoi simple",choix\):opt\("double","Tournoi double",choix\)/);
assert.doesNotMatch(app, /nom==="samedi"\?opt\("double"/);

// Le bouton Aujourd’hui est un vrai bouton natif accessible, présent uniquement pour tournoi.
assert.match(app, /jour\.type === "tournoi_simple" \|\| jour\.type === "tournoi_double" \? `<button type="button" class="petit" id="auj-annuler-tournoi">Annuler ce tournoi<\/button>`/);
assert.match(app, /\$\("auj-annuler-tournoi"\)\?\.addEventListener\("click"/);
assert.match(app, /annulerTournoi\(cleSemaine,jourTournoi\)/);
assert.match(app, /if\(e\.target\.value==="aucun"\)\{annulerTournoi\(cle,jour\);\}/);
assert.match(app, /function annulerTournoi\(cle, jour\)[\s\S]*?sansTournoi\(tournoisSem\[cle\] \|\| \{\}, jour\)[\s\S]*?ecrire\(CLE_TOURNOIS, tournoisSem\)/);

// La même fonction pure efface la date du tournoi sélectionné sans toucher au jour voisin.
for (const jour of ["samedi", "dimanche"]) {
  const input = { [jour]: jour === "samedi" ? "simple" : "double", dates: { samedi: "2027-01-16", dimanche: "2027-01-17" }, durees: { [jour]: 90 } };
  const output = P.sansTournoi(input, jour);
  assert.equal(output[jour], "aucun");
  assert.equal(Object.hasOwn(output.dates, jour), false);
  assert.deepEqual(output.durees, input.durees);
  assert.equal(input[jour], jour === "samedi" ? "simple" : "double", "la transformation ne mute pas l’objet source");
  const autre = jour === "samedi" ? "dimanche" : "samedi";
  assert.equal(output[autre], undefined);
  assert.equal(output.dates[autre], input.dates[autre]);
}

const monday = "2027-01-11";
const cfg = { niveau: "debutant", semaines: 1, debut: monday, repos: 3, materiel: [], badminton: "aucun" };
const choixAnnule = P.sansTournoi({ dimanche: "double", dates: { dimanche: "2027-01-17" } }, "dimanche");
const normal = P.genererPlan(cfg, {}, new Date(2026, 11, 27, 12), {}, {}, {}, {}, {}, [], true, {}, {}, { [monday]: choixAnnule });
assert.notEqual(normal[0].jours[6].type, "tournoi_double", "l’annulation régénère le jour ordinaire");
const journal = { "2027-01-17|tournoi_double": { fait: true, dureeReelleMinutes: 90 } };
const conserve = P.genererPlan(cfg, journal, new Date(2026, 11, 27, 12), {}, {}, {}, {}, {}, [], true, {}, {}, { [monday]: choixAnnule });
assert.equal(conserve[0].jours[6].type, "tournoi_double", "une séance déjà journalisée reste conservée au recalcul");

assert.match(html, /Version de l’application : v103/);
assert.match(sw, /plan-entrainement-v103/);
assert.match(app, /Erreur \$\{code\} · v103/);
assert.match(app, /Erreur APP-99 · v103/);
assert.match(app, /Erreur ASYNC-99 · v103/);
assert.match(html, /connect-src 'self'/);
assert.match(headers, /connect-src 'self'/);
assert.doesNotMatch(app, /console\.(?:log|warn|error)\([^)]*(?:journal|douleur|event\.error|event\.message|event\.reason)/i);
console.log("PASS regression-v103: annulation depuis Aujourd’hui, options Aucun samedi/dimanche, suppression de date, restauration au recalcul, conservation des séances journalisées, marqueurs version/cache/CSP.");
