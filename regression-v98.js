"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const P=require("../plan.js"),root=path.resolve(__dirname,"..");
const mon=new Date(2026,0,5,12),date=n=>P.ajouterJours(mon,n),key=P.ecrireDate(mon);
const week={date:mon,jours:Array.from({length:7},(_,i)=>({date:date(i),jour:["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"][i],type:i===6?"sortie_longue":i===1||i===3?"fractionne":"repos",exos:[{nom:"planned",duree:3600}]}))};
const chosen={[key]:{samedi:"simple",dimanche:"double",durees:{samedi:135,dimanche:165}}};
P.appliquerTournois([week],chosen);
assert.equal(week.jours[5].type,"tournoi_simple");assert.equal(week.jours[6].type,"tournoi_double");assert.equal(week.jours[6].exos[0].duree,165*60);assert.equal(week.jours[5].exos[0].duree,135*60);
const validFormats={date:mon,jours:Array.from({length:7},(_,i)=>({date:date(i),type:"repos",exos:[]}))};
P.appliquerTournois([validFormats],{[key]:{samedi:"simple",dimanche:"double"}});
assert.equal(validFormats.jours[5].type,"tournoi_simple");assert.equal(validFormats.jours[6].type,"tournoi_double");
const staleFormats={date:mon,jours:Array.from({length:7},(_,i)=>({date:date(i),type:"repos",exos:[]}))};
P.appliquerTournois([staleFormats],{[key]:{samedi:"double",dimanche:"simple"}});
assert.equal(staleFormats.jours[5].type,"repos","incompatible legacy Saturday choice is ignored");
assert.equal(staleFormats.jours[6].type,"repos","incompatible legacy Sunday choice is ignored");
const noSun={date:mon,jours:Array.from({length:7},(_,i)=>({date:date(i),type:i===6?"sortie_longue":"repos",exos:[{duree:600}]}))};
P.appliquerTournois([noSun],{[key]:{samedi:"simple",durees:{samedi:60}}});assert.equal(noSun.jours[5].type,"tournoi_simple");assert.equal(noSun.jours[6].type,"sortie_longue");
assert.equal(P.dureeTournoiMinutes(undefined),90);assert.equal(P.dureeTournoiMinutes(155),155);assert.equal(P.dureeTournoiMinutes(14),90);
const mkWeek=()=>({date:mon,jours:Array.from({length:7},(_,i)=>({date:date(i),type:i===1||i===3?"fractionne":i===6?"sortie_longue":"repos"}))});
let countPlan=[mkWeek()];assert.equal(P.compterIntensesSur7Jours(countPlan,P.ecrireDate(date(5)),{[key]:{samedi:"simple"}}),3); // mardi+jeudi+samedi
assert.equal(P.tournoiDepasseLimite(countPlan,P.ecrireDate(date(5)),{[key]:{samedi:"simple"}}),true);
let confirms=0;assert.equal(P.autoriserTournoi(countPlan,P.ecrireDate(date(5)),{[key]:{samedi:"simple"}},()=>{confirms++;return false;}),false);assert.equal(confirms,1);
assert.equal(P.autoriserTournoi(countPlan,P.ecrireDate(date(5)),{[key]:{samedi:"simple"}},()=>true),true);
assert.equal(P.compterIntensesSur7Jours(countPlan,P.ecrireDate(date(6)),{[key]:{dimanche:"double"}}),3); // dimanche tournament replaces long run, no extra duplicate count
const html=fs.readFileSync(path.join(root,"index.html"),"utf8"),app=fs.readFileSync(path.join(root,"app.js"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
assert.match(app,/Durée du tournoi \(min\)/);assert.match(app,/jour\("samedi","Samedi",o\.samedi\|\|"aucun","simple"\)/);assert.match(app,/jour\("dimanche","Dimanche",o\.dimanche\|\|"aucun","double"\)/);assert.match(app,/if\(!\["aucun",formatAttendu\]\.includes\(e\.target\.value\)\)/);assert.match(app,/jour\("samedi","Samedi",o\.samedi\|\|"aucun","simple"\)/);assert.match(app,/jour\("dimanche","Dimanche",o\.dimanche\|\|"aucun","double"\)/);assert.match(app,/tournoi-duree/);assert.match(app,/autoriserTournoi\(/);assert.match(app,/CLE_TOURNOIS/);assert.doesNotMatch(app,/console\.(?:log|warn|error)\([^)]*(?:journal|douleur|query|event\.error|event\.message|event\.reason)/i);assert.match(html,/Version de l’application : v99/);assert.match(sw,/plan-entrainement-v99/);assert.match(html,/connect-src 'self'/);assert.match(html,/connect-src 'self'/);assert.doesNotMatch(html,/zones d’effort/);assert.match(html,/Adapte l’effort à ton état/);assert.match(html,/professionnel qualifié/);assert.doesNotMatch(html,/Arrête immédiatement l’exercice et demande une aide médicale urgente/);
assert.match(sw,/plan-entrainement-v99/);assert.match(html,/Version de l’application : v99/);
console.log("PASS regression-v98: choix simple/double/aucun indépendant samedi et dimanche, remplacement de séance (longue incluse), édition durée, fenêtre glissante de 7 jours et confirmation explicite.");
