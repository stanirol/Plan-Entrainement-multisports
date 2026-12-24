"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {genererPlan,objectifPour,TYPES_COURSE,ecrireDate}=require("../plan.js");
const root=path.resolve(__dirname,".."); const html=fs.readFileSync(path.join(root,"index.html"),"utf8"),app=fs.readFileSync(path.join(root,"app.js"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
assert.match(html,/id="goalDistanceKm" min="1" max="180" step="0\.1"/);assert.match(html,/id="raceType"/);assert.match(sw,/plan-entrainement-v88/);assert.match(html,/Content-Security-Policy/);assert.doesNotMatch(html,/\s(?:style|onclick)\s*=/i);assert.doesNotMatch(app,/function openLog\s*\(/);assert.match(app,/goalDistanceKm/);
const distances=[1,5,10,21.1,42.2,80,100,180], rows=[]; const today=new Date(2026,11,24,12), start=new Date(2026,11,28,12);
function ds(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
for(const km of distances){for(const trail of [false,true]){for(const dplus of [0,12000]){const weeks=(km===1?6:km>=100?32:Math.min(36,Math.max(12,Math.ceil(6+km*.18))));const race=new Date(start);race.setDate(race.getDate()+weeks*7-2);const cfg={niveau:"intermediaire",distance:String(km),goalDistanceKm:km,raceType:trail?"trail":"route",denivele:dplus,course:ds(race),debut:ds(start),semaines:weeks,materiel:[],repos:4,badminton:"aucun",frequenceCourse:"3",weeklyKm:35,ultraExperience:km>90,experienceKm:100};const plan=genererPlan(cfg,{},today);assert.equal(plan.length,weeks);assert.ok(plan.every(w=>w.jours.length===7));assert.ok(plan.flatMap(w=>w.jours).every(j=>Number.isFinite(j.exos.reduce((a,e)=>a+(Number(e.duree)||0),0))));assert.ok(plan.every(w=>w.jours.some(j=>j.type==="repos")));assert.ok(plan.some(w=>w.affutage));assert.equal(plan.at(-1).affutage,true);const volume=plan.map(w=>w.jours.filter(j=>TYPES_COURSE.includes(j.type)).reduce((a,j)=>a+j.exos.reduce((b,e)=>b+(Number(e.duree)||0),0),0)/60);assert.ok(volume.every(Number.isFinite));const longs=plan.flatMap(w=>w.jours).filter(j=>j.type==="sortie_longue").map(j=>j.exos.reduce((a,e)=>a+e.duree,0)/60);assert.ok(longs.length);if(trail&&!dplus)assert.ok(plan.flatMap(w=>w.jours).every(j=>j.dplus===0));if(trail&&dplus)assert.ok(plan.flatMap(w=>w.jours).filter(j=>j.type==="sortie_longue").some(j=>j.dplus>0));if(!trail&&km>=5)assert.ok(plan.flatMap(w=>w.jours).some(j=>j.type==="fractionne"||j.type==="seuil"));if(trail&&km>=5)assert.ok(plan.flatMap(w=>w.jours).some(j=>j.type==="cotes"||j.type==="enchainement"));if(km>90)assert.ok(Math.max(...longs)<=300);rows.push({km,trail,dplus,peak:+Math.max(...volume).toFixed(0),long:+Math.max(...longs).toFixed(0)});}}}
for(let i=1;i<distances.length;i++){assert.ok(objectifPour({goalDistanceKm:distances[i]}).longue.intermediaire[0]>=objectifPour({goalDistanceKm:distances[i-1]}).longue.intermediaire[0]);}
const old=objectifPour({distance:"trail80",raceType:"trail"});assert.equal(old.km,80);assert.equal(old.trail,true);
const short=genererPlan({niveau:"debutant",distance:"1",goalDistanceKm:1,raceType:"route",debut:"2026-12-28",semaines:6,materiel:[]},{},today);assert.equal(short.length,6);
// Un ratio supérieur à 150 m/km est rejeté dans l’UI et n’est pas enregistré.
assert.match(app,/D\+ ne peut dépasser .*limite de 150 m\/km/);
for (const km of [1,5,10]) {
  const cfg={niveau:"intermediaire",goalDistanceKm:km,raceType:"trail",denivele:30000};
  const o=objectifPour(cfg);
  assert.equal(o.denivele,km*150,"D+ computation is capped relative to distance");
  assert.equal(cfg.denivele,30000,"generator input/saved source is not mutated");
  assert.ok(o.longue.intermediaire[1]<=Math.ceil(Math.max(30,km*7.5)),"short-goal peak long run is capped");
}
const tooMuch=objectifPour({goalDistanceKm:1,raceType:"trail",denivele:30000});
const same=objectifPour({goalDistanceKm:1,raceType:"trail",denivele:150});
assert.equal(tooMuch.effortKm,same.effortKm,"excess D+ only affects the computed cap");
console.log("PASS regression-v87");console.table(rows);
