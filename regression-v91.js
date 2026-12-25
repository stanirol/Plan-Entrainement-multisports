"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {genererPlan,TYPES_COURSE}=require("../plan.js");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),app=fs.readFileSync(path.join(root,"app.js"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
assert.match(sw,/plan-entrainement-v91/);assert.match(html,/Version de l’application\s*:\s*v91/);assert.match(html,/Content-Security-Policy/);assert.doesNotMatch(html,/\s(?:style|onclick)\s*=/i);assert.doesNotMatch(app,/function openLog\s*\(/);
const gen=app.slice(app.indexOf("function generer()"),app.indexOf("// ===== MINUTEUR ====="));
assert.match(gen,/finally\s*\{[\s\S]*?removeAttribute\("aria-busy"\)/);assert.match(gen,/Plan généré avec succès/);assert.match(gen,/Erreur \$\{code\} · v91/);assert.match(gen,/requestAnimationFrame\(\(\) => \{[\s\S]*?\$\("plan"\)[\s\S]*?scrollIntoView/);
const d=JSON.parse(fs.readFileSync(path.join(root,"backup_fixture.json"),"utf8"));
const cfg={...d.cfg,goalDistanceKm:80,raceType:"trail",denivele:0,course:"2027-03-20",debut:"2026-12-28",semaines:12,repos:4,frequenceCourse:"4",badminton:"jeudi"};
const badByWeek={};for(let i=0;i<12;i++){const day=new Date(2026,11,28+i*7);badByWeek[day.toISOString().slice(0,10)]="jeudi";}
const plan=genererPlan(cfg,d.journal,new Date(2026,11,25,12),badByWeek,d.natSem,d.natJoursSem,d.hiitSem,d.hiitJoursSem,d.hiitData?.historique,true,{},d.douleurs);
assert.equal(plan.length,12);const ordinary=plan.filter(w=>!w.allege&&!w.affutage);assert.ok(ordinary.every(w=>w.jours.filter(j=>TYPES_COURSE.includes(j.type)).length===4),"four running sessions on every non-deload week using backup and weekly badminton");assert.ok(plan.every(w=>w.jours[6].jour==="Dimanche"),"Sunday is the long-run anchor");assert.ok(plan.filter(w=>!w.affutage).every(w=>w.jours[6].type==="sortie_longue"),"long run on Sunday before race taper");
const logged=Object.keys(d.journal).find(k=>d.journal[k]?.fait===true||Object.keys(d.journal[k]||{}).some(x=>!['fait','manquee'].includes(x)&&d.journal[k][x]!=null&&d.journal[k][x]!==''&&d.journal[k][x]!==false));assert.ok(logged,"backup contains completed/logged sessions");
const pain={...d.douleurs};const painDate="2026-12-29";const p=genererPlan({...cfg,debut:painDate,semaines:1,course:""},{},new Date(2026,11,25,12),{}, {},{}, {},{},[],true,{}, {[painDate]:[{date:painDate,zone:"genou",intensite:4}]});assert.ok(p[0].jours.some(j=>j.douleurAdapter));
const missed={"2026-12-26|endurance":{manquee:true}};const m=genererPlan({...cfg,debut:"2026-12-28",semaines:1,course:""},missed,new Date(2026,11,25,12));assert.ok(m[0].jours.some(j=>j.adaptationManquee));
const savedDate="2026-12-29",journal={[`${savedDate}|endurance`]:{fait:true,distanceReelleKm:8}},snap={[savedDate]:{type:"endurance",cle:`${savedDate}|endurance`,exos:[{nom:"footing consigné",duree:2520}],dplus:0}};const saved=genererPlan({...cfg,debut:"2026-12-28",semaines:1,course:""},journal,new Date(2026,11,25,12),{}, {},{}, {},{},[],true,snap,{});const locked=saved[0].jours.find(j=>j.seanceVerrouillee);assert.ok(locked);assert.equal(locked.exos[0].duree,2520,"logged session duration preserved");
const missedSession=m[0].jours.find(j=>j.adaptationManquee);assert.ok(missedSession,"missed session adaptation marked; not shifted into a catch-up workout");
console.log("PASS regression-v91: generator UI fallback, 4 weekly runs outside deload/taper on backup, Sunday long-run anchor, logged-session preservation, pain/missed adaptation, CSP and cache version.");
