"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."), dashboard=fs.readFileSync(path.join(root,"dashboard.js"),"utf8"), app=fs.readFileSync(path.join(root,"app.js"),"utf8"), html=fs.readFileSync(path.join(root,"index.html"),"utf8"), css=fs.readFileSync(path.join(root,"style.css"),"utf8"), sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const listeners={};const window={addEventListener:(n,f)=>listeners[n]=f,dispatchEvent:()=>{},planApp:null};
const document={getElementById:()=>null,addEventListener:()=>{},visibilityState:"visible",hidden:false};
vm.runInNewContext(dashboard,{window,document,Date,Math,Number,String,Object,Array,Set,clearTimeout, setTimeout:()=>0});
const km=window.DashboardKm;
const previous=35.4,current=5.7,target=previous*1.10;
assert.equal(km.formatKm(target),"38,9");assert.equal(km.formatKm(Math.max(0,target-current)),"33,2");
assert.equal(km.targetProgression(current,previous).status,"reste");
assert.equal(km.targetProgression(5.7,0).status,"reference-absente");
assert.equal(km.targetProgression(5.7,undefined).status,"reference-absente");
const needHtml=km.htmlTarget({current:5.7,previous:35.4});assert.match(needHtml,/Reste 33,2 km/);assert.doesNotMatch(needHtml,/Objectif \+10 %/);assert.doesNotMatch(needHtml,/<small/);assert.match(needHtml,/aria-label="[^"]*Objectif de hausse de 10 pour cent/);assert.match(needHtml,/aria-label=/);
assert.match(km.htmlTarget({current:38.94,previous:35.4}),/✓ Atteint/);
assert.match(km.htmlTarget({current:40,previous:35.4}),/✓ Atteint/);assert.doesNotMatch(km.htmlTarget({current:40,previous:35.4}),/<small/);assert.match(km.htmlTarget({current:40,previous:35.4}),/dépassement 1,1 kilomètres/i);assert.match(km.htmlTarget({current:40,previous:35.4}),/ne pas augmenter davantage/);
assert.match(km.htmlTarget({current:0,previous:0}),/<strong>—<\/strong>/);assert.match(km.htmlTarget({current:0,previous:0}),/aria-label="[^"]*aucun kilométrage saisi la semaine précédente/i);assert.doesNotMatch(km.htmlTarget({current:0,previous:0}),/<small/);
assert.equal(km.targetProgression(35.4*1.10,35.4).status,"atteint");
assert.equal(km.targetProgression(40,35.4).status,"depasse");assert.equal(km.formatKm(km.targetProgression(40,35.4).excess),"1,1");
function journalFor(today, previousDistance, currentDistance) {
 const d=new Date(`${today}T12:00:00`), mon=new Date(d);mon.setDate(mon.getDate()-(mon.getDay()+6)%7);
 const prevMon=new Date(mon);prevMon.setDate(prevMon.getDate()-7);
 const iso=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
 return {journal:{[`extra|${iso(prevMon)}|course|p`]:{distanceReelleKm:previousDistance},[`extra|${iso(mon)}|course|c`]:{distanceReelleKm:currentDistance}},mon:iso(mon),prevMon:iso(prevMon)};
}
let dates=journalFor("2026-06-17",35.4,5.7),stats=km.distanceStats(dates.journal,new Date("2026-06-17T12:00:00"));
assert.equal(stats.previous,35.4);assert.equal(stats.current,5.7);assert.equal(km.formatKm(stats.previous*1.10),"38,9");assert.equal(km.formatKm(Math.max(0,stats.previous*1.10-stats.current)),"33,2");
// Édition puis effacement (suppression de la distance): mêmes agrégats que le cadran.
dates.journal[`extra|${dates.mon}|course|c`].distanceReelleKm=10.4;assert.equal(km.distanceStats(dates.journal,new Date("2026-06-17T12:00:00")).current,10.4);
delete dates.journal[`extra|${dates.mon}|course|c`].distanceReelleKm;assert.equal(km.distanceStats(dates.journal,new Date("2026-06-17T12:00:00")).current,0);
// Lundi et changement d'année: les bornes restent des semaines lundi-dimanche locales.
dates=journalFor("2026-12-27",35.4,5.7);stats=km.distanceStats(dates.journal,new Date("2026-12-27T23:59:00"));assert.equal(stats.current,5.7,"Sunday belongs to the current Monday-Sunday week");assert.equal(stats.previous,35.4);
assert.equal(km.distanceStats(dates.journal,new Date("2026-12-28T00:01:00")).current,0,"Monday rolls the weekly window forward");assert.equal(km.distanceStats(dates.journal,new Date("2026-12-28T00:01:00")).previous,5.7,"the just-ended week becomes previous");
dates=journalFor("2026-12-28",35.4,5.7);assert.equal(dates.mon,"2026-12-28");assert.equal(dates.prevMon,"2026-12-21");
dates=journalFor("2027-01-04",35.4,5.7);assert.equal(dates.mon,"2027-01-04");assert.equal(dates.prevMon,"2026-12-28");stats=km.distanceStats(dates.journal,new Date("2027-01-04T12:00:00"));assert.equal(stats.previous,35.4);assert.equal(stats.current,5.7);
assert.match(app,/const sauverJournal = \(\) => \{ ecrire\(CLE_JOURNAL, journal\); window\.dispatchEvent\(new Event\("dashboard-data-changed"\)\); \};/);
assert.match(app,/data\.fait = e\.target\.checked[\s\S]*?sauverJournal\(\)/);assert.match(app,/enregistrerDistanceManuelle[\s\S]*?sauverJournal\(\)/);assert.match(app,/delete data\.distanceReelleKm[\s\S]*?sauverJournal\(\)/);
assert.match(app,/journal = lireJournalDepuis\(d\.journal\);[\s\S]*?window\.dispatchEvent\(new Event\("dashboard-data-changed"\)\)/);
assert.match(app,/document\.addEventListener\("visibilitychange"/);assert.match(dashboard,/window\.addEventListener\("pageshow", actualiserAuRetour\)/);assert.match(dashboard,/window\.addEventListener\("focus", actualiserAuRetour\)/);assert.match(dashboard,/programmerRollover\(\)/);
assert.match(html,/Version de l’application\s*:\s*v94/);assert.match(sw,/plan-entrainement-v94/);assert.match(html,/Content-Security-Policy/);assert.doesNotMatch(html,/\s(?:style|onclick)\s*=/i);
assert.match(dashboard,/Reste \$\{fmtKm\(t\.remaining\)\} km/);assert.match(dashboard,/aria-label="Objectif \+10 pour cent atteint/);assert.doesNotMatch(dashboard,/<small>Objectif \+10 %/);assert.match(dashboard,/✓ Atteint/);assert.match(dashboard,/Pas de référence : aucun kilométrage saisi/);assert.match(dashboard,/dépassement \$\{fmtKm\(t\.excess\)\} kilomètres/);
assert.match(css,/\.km-gauge-bottom/);assert.match(css,/grid-template-columns:minmax\(0,1fr\) auto/);assert.match(css,/@media\(max-width:360px\)/);assert.match(css,/\.km-gauge-bottom \{ display:grid; grid-template-columns:minmax\(0,1fr\) auto; align-items:end;/);assert.match(css,/\.km-target \{[^}]*max-width:min\(100%,210px\)[^}]*box-sizing:border-box/);assert.match(css,/\.km-target strong \{ display:block; white-space:nowrap; \}/);assert.match(css,/\.km-target[^\n]*border:2px solid #b63832/);assert.match(css,/@media\(max-width:520px\)/);assert.match(css,/@media\(prefers-color-scheme:dark\)/);
console.log("PASS regression-v94: calculs, rendu +10 %, sans référence, atteint/dépassé, édition/effacement, semaines lundi, rollover annuel, événements de rafraîchissement et styles responsives.");
