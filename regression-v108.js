"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),P=require("../plan.js");
const root=path.resolve(__dirname,".."),app=fs.readFileSync(path.join(root,"app.js"),"utf8"),planSrc=fs.readFileSync(path.join(root,"plan.js"),"utf8"),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8"),headers=fs.readFileSync(path.join(root,"_headers"),"utf8");
const start=app.indexOf('if (e.target.matches(".echanger") && e.target.value) {'),end=app.indexOf('if (e.target.matches(".tournoi-type")',start);
assert.ok(start>=0&&end>start,"actual delegated swap handler located");
const actualSwapHandler=app.slice(start,end);
const today=new Date(2026,11,29,12),date="2026-12-29",cfgBase={niveau:"intermediaire",semaines:4,debut:"2026-12-28",repos:4,distance:"",badminton:"aucun",echanges:[]};
const generated=(cfg,journal)=>P.genererPlan(cfg,journal,today,{},{},{},{},{},[],true,{}, {},{});
const findWeek=p=>p.find(s=>s.jours.some(j=>P.ecrireDate(j.date)===date));
function exerciseSwap({targetIndex=0,journalSetup=true,doneSource=false,loggedTarget=false}={}){
 const cfg=JSON.parse(JSON.stringify(cfgBase)),journal={};let initial=generated(cfg,journal),source=findWeek(initial).jours.find(j=>P.ecrireDate(j.date)===date);
 if(journalSetup)journal[source.cle]={manquee:true,raison:"Manque de temps"};
 if(doneSource)journal[source.cle]={fait:true};
 const week=findWeek(generated(cfg,journal)),src=week.jours.find(j=>P.ecrireDate(j.date)===date);
 const opts=week.jours.filter(j=>j!==src&&j.type!=="course"&&j.type!=="natation"&&!journal[j.cle]?.fait);
 const target=opts[targetIndex];assert.ok(target,"target option available");
 if(loggedTarget)journal[target.cle]={dureeReelleMinutes:21};
 const before=generated(cfg,journal),beforeWeek=findWeek(before),beforeTypes=Object.fromEntries(beforeWeek.jours.map(j=>[P.ecrireDate(j.date),j.type]));
 let persisted=null;const messages=[];const context={cfg,journal,plan:before,semaineVue:0,ecrireDate:P.ecrireDate,CLE_REGLAGES:"planEntrainement",ecrire:(k,v)=>{if(k==="planEntrainement")persisted=JSON.parse(JSON.stringify(v));},contexte:()=>({j:src}),afficher(){},toast:(m,t)=>messages.push([m,t])};
 vm.createContext(context);vm.runInContext(`function realHandler(e){${actualSwapHandler}\n}`,context);
 const e={target:{value:P.ecrireDate(target.date),matches:q=>q===".echanger"}};context.realHandler(e);
 if(doneSource||loggedTarget){assert.ok(messages.length&&messages[0][0].includes("Échange refusé")&&messages[0][0].includes("verrouillée"),"refused swap announces lock reason");assert.equal(persisted,null,"refused swap is not persisted");assert.equal(e.target.value,"","refused select reset");return {refused:true};}
 assert.ok(persisted,"explicit swap persists settings");
 assert.deepEqual(persisted.echanges.at(-1),[date,P.ecrireDate(target.date)],"the user's selection is saved in the existing config format");
 // Simulate app reload: parse the persisted settings and regenerate with unchanged journal.
 const reloaded=JSON.parse(JSON.stringify(persisted)),after=findWeek(generated(reloaded,journal));
 const afterTypes=Object.fromEntries(after.jours.map(j=>[P.ecrireDate(j.date),j.type]));
 assert.equal(afterTypes[date],beforeTypes[P.ecrireDate(target.date)],"source receives target day session after regenerate/reload");
 assert.equal(afterTypes[P.ecrireDate(target.date)],beforeTypes[date],"target receives source session after regenerate/reload");
 if(journalSetup)assert.equal(journal[src.cle].raison,"Manque de temps","the missed-session reason remains in the unchanged journal entry");
 assert.equal(after.jours.find(j=>P.ecrireDate(j.date)===date).seanceVerrouillee,false,"reason-only non-realization is not locked after recalculation");
 return {target:P.ecrireDate(target.date),sourceType:beforeTypes[date],targetType:beforeTypes[P.ecrireDate(target.date)],afterTypes,reason:journalSetup?journal[src.cle].raison:null};
}
// Verify every other eligible date can be explicitly swapped with Tuesday.
const first=exerciseSwap({});for(let i=1;i<6;i++)exerciseSwap({targetIndex:i});
// No reason and bare non-realized status also allow the swap.
exerciseSwap({journalSetup:false});
// Completed or actually journaled sessions are refused visibly.
assert.deepEqual(exerciseSwap({doneSource:true}),{refused:true});assert.deepEqual(exerciseSwap({loggedTarget:true}),{refused:true});
// Render origin: week cards contain the selector; Aujourd'hui panel template does not.
const weekly=app.slice(app.indexOf("function htmlJour("),app.indexOf("function htmlSemaine("));
const todayPanel=app.slice(app.indexOf("function afficherAujourdhui()"),app.indexOf("function annulerTournoi("));
assert.match(weekly,/class="echanger"/);assert.doesNotMatch(todayPanel,/class="echanger"/);
assert.match(html,/Version de l’application : v108/);assert.match(sw,/plan-entrainement-v108/);
assert.match(app,/GEN-108/);assert.match(app,/APP-108/);assert.match(app,/ASYNC-108/);
assert.match(html,/connect-src 'self'/);assert.match(headers,/connect-src 'self'/);
assert.match(planSrc,/\["fait", "manquee", "raison"\]/);
assert.doesNotMatch(app,/console\.(?:log|warn|error)\([^)]*(?:journal|douleur|event\.error|event\.message|event\.reason)/i);
console.log("PASS regression-v108: échange réel raisonné sans verrou, toutes les dates éligibles, raison préservée, persistance après rechargement/recalcul, refus visibles des données faites/journalisées, rendu semaine vs Aujourd'hui, version/cache/CSP.");
