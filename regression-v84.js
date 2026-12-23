"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ajusterFrequenceCourse, hiitJoursEligibles, genererPlan, lireDate, ajouterJours, ecrireDate, TYPES_COURSE } = require("../plan.js");
const root = path.resolve(__dirname, "..");
const week = (types, monday="2026-01-05") => ({jours:types.map((type,i)=>({type,date:ajouterJours(lireDate(monday),i)}))});
const countRuns = a => a.filter(x=>TYPES_COURSE.includes(x)).length;
const base = ["repos","fractionne","endurance","renfo","repos","gainage","sortie_longue"];
assert.equal(countRuns(ajusterFrequenceCourse(base,"auto",4)),3,"auto preserves legacy structure");
assert.equal(countRuns(ajusterFrequenceCourse(base,"2",4)),2,"explicit 2 reduces to two running sessions");
assert.equal(countRuns(ajusterFrequenceCourse(base,"3",4)),3,"explicit 3 uses three runs");
assert.equal(countRuns(ajusterFrequenceCourse(base,"4",4)),3,"explicit 4 falls back rather than adding adjacent runs when no safe slot exists");
const invalid = ajusterFrequenceCourse(base,"auto",4); assert.deepEqual(invalid,base,"invalid/unset choice does not mutate structure");
const plans = ["auto","2","3","4"].map(frequenceCourse=>genererPlan({niveau:"intermediaire",distance:"5",semaines:1,debut:"2026-01-05",frequenceCourse,materiel:[],repos:4}, {}, new Date(2026,0,5,12)));
const totalRunningMinutes = plan => plan[0].jours.filter(j=>TYPES_COURSE.includes(j.type)).reduce((sum,j)=>sum+j.exos.reduce((n,e)=>n+e.duree,0),0)/60;
assert.ok(totalRunningMinutes(plans[1]) <= totalRunningMinutes(plans[0]), "lower frequency does not inflate volume");
assert.ok(totalRunningMinutes(plans[2]) <= totalRunningMinutes(plans[0]), "same frequency preserves or lowers volume");
assert.ok(totalRunningMinutes(plans[3]) <= totalRunningMinutes(plans[0]), "higher frequency redistributes minutes without inflating volume");
for (const [f,n] of [["2",2],["3",3],["4",4]]) {
  const result=plans.find((_,i)=>["2","3","4"][i-1]===f)[0];
  assert.ok(result.frequenceCourseObtenue<=n,`generated frequency ${f} never exceeds request`);
  if (f!=="4") assert.equal(result.frequenceCourseObtenue,n,`generated frequency ${f} is achieved when feasible`);
  assert.equal(result.frequenceCourseDemandee,f);
}
assert.equal(plans[3][0].frequenceCourseObtenue,3,"conservative 4-run request falls back when no non-adjacent run slot exists");
assert.ok(plans[3][0].frequenceCourseObtenue < 4,"result documents actual fallback rather than silently claiming four runs");
const fourRequested=plans[3][0].jours;
for (let i=0;i<fourRequested.length;i++) if(!TYPES_COURSE.includes(["repos","fractionne","endurance","renfo","repos","gainage","sortie_longue"][i]) && TYPES_COURSE.includes(fourRequested[i].type)) {
  for (const k of [i-1,i+1]) if(k>=0&&k<7) assert.ok(!TYPES_COURSE.includes(fourRequested[k].type),"new run must not create adjacent running sessions");
}
const intensityTypes=["badminton","natation","hiit","fractionne","seuil","cotes","course","sortie_longue","pliometrie","corde","enchainement"];
for (const type of intensityTypes) {
  const w=week(["endurance",type,"repos","endurance","repos","endurance","endurance"]);
  const eligibility=hiitJoursEligibles([w])[0];
  assert.equal(eligibility[1],false,`HIIT blocked on same day as ${type}`);
  assert.equal(eligibility[0],false,`HIIT blocked day before ${type}`);
  assert.equal(eligibility[2],false,`HIIT blocked day after ${type}`);
}
const longWeek=[week(["repos","endurance","repos","endurance","repos","repos","endurance"]),week(["hiit","repos","repos","repos","repos","repos","repos"],"2026-01-12")];
assert.equal(hiitJoursEligibles(longWeek)[1][0],false,"adjacency evaluated across supplied week boundary");
const crossBoundary=genererPlan({niveau:"intermediaire",distance:"5",semaines:2,debut:"2026-01-05",frequenceCourse:"3",materiel:[],repos:4,hiitActive:true,hiit:1},{},new Date(2026,0,5,12),{"2026-01-05":"aucun","2026-01-12":"aucun"},{},{},{"2026-01-05":1,"2026-01-12":1},{"2026-01-05":[0],"2026-01-12":[0]},[],false);
for (const w of crossBoundary) for (let i=0;i<w.jours.length;i++) if(w.jours[i].type==="hiit") {
  for (const d of [-1,1]) { const neighbor=crossBoundary.flatMap(x=>x.jours).find(x=>+((x.date-lireDate(ecrireDate(w.jours[i].date)))/86400000)===d); if(neighbor) assert.ok(!intensityTypes.includes(neighbor.type),"generated HIIT not adjacent across plan weeks"); }
}
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const alertFn=app.slice(app.indexOf("function alerteIntensite(s)"),app.indexOf("function htmlSemaine(s, i)"));
assert.match(alertFn,/>= 2/);
assert.match(alertFn,/Deux jours intenses consécutifs/);
const vm=require("node:vm"); const sandbox={INTENSES:["badminton","hiit","fractionne","seuil","cotes","course","natation"]};
vm.createContext(sandbox); vm.runInContext(alertFn+";globalThis.check=alerteIntensite;",sandbox);
for(const type of ["hiit","fractionne","seuil","cotes","badminton","natation","course","sortie_longue","enchainement","pliometrie","corde"]) assert.match(sandbox.check({jours:[{type},{type:"hiit"}]}),/Deux jours intenses consécutifs/); 
assert.equal(sandbox.check({jours:[{type:"hiit"},{type:"repos"},{type:"fractionne"}]}),"");
assert.match(app,/erreurStockageAffichee = false/);
assert.match(app,/abonnement distant indisponible actuellement/i);
assert.match(app,/Fréquence demandée :.*sorties;.*générée\(s\)/,"unattainable frequency is visibly reported");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
assert.match(html,/id="frequenceCourse"/);
assert.doesNotMatch(html,/id="(age|poids|weight)"/i,"no new age or weight fields added");
console.log("PASS regression-v84: fréquence 2/3/4 avec repli conservateur et avertissement, minutes non croissantes, HIIT même jour/veille/lendemain de tous types concernés et jonction de semaines, alerte 2 jours, rétablissement stockage/calendrier, aucun champ âge/poids.");
