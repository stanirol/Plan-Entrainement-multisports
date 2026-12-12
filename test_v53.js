const assert=require('node:assert/strict'),fs=require('node:fs');
const H=require('./hiit.js'),C=require('./charge.js'),P=require('./plan.js');
// Imported protocol validation: nonempty blocks, IDs, and total duration are mandatory.
const valid={...H.catalogue[0],blocs:[...H.catalogue[0].blocs]};
assert.doesNotThrow(()=>H.validSession(valid));
for(const patch of [{blocs:[]},{id:''},{protocol_id:''},{duree_totale:0}])assert.throws(()=>H.validSession({...valid,...patch}),/Protocole invalide/);
assert.throws(()=>H.safeJSON(JSON.stringify([{...valid,blocs:[]}])));
// Seven normalized calendar dates (today and the six preceding dates); future sessions do not count.
const now=new Date('2026-12-12T07:50:00');
assert.equal(H.autoriserNouvelle([{date:'2026-12-06T23:59:59'}],now).count,1,'boundary start day counts through calendar date');
assert.equal(H.autoriserNouvelle([{date:'2026-12-05T23:59:59'}],now).count,0,'date before the seven-day window is excluded');
assert.equal(H.autoriserNouvelle([{date:'2026-12-13T00:00:00'}],now).count,0,'future sessions are excluded');
assert.equal(H.autoriserNouvelle([{date:'2026-12-06T00:00:01'},{date:'2026-12-12T23:59:59'}],now).ok,false,'two sessions within normalized rolling week block another');
// Load includes free HIIT sessions and preserves duration × RPE arithmetic.
assert.equal(C.chargeSurPeriode([],{a:{fait:true,sportLibre:'hiit',date:'2026-12-12',dureeMinutes:30,rpe:8}},'2026-12-12','2026-12-12'),240);
assert.equal(C.chargeSurPeriode([],{a:{fait:true,sportLibre:'',date:'2026-12-12',dureeMinutes:10,rpe:5}},'2026-12-12','2026-12-12'),50);
// Both immediately adjacent days around badminton are ineligible for HIIT.
const week={jours:Array.from({length:7},(_,i)=>({type:i===2?'badminton':'repos',date:new Date(2026,11,14+i,12)}))};
week.jours[1].type='renfo';week.jours[3].type='renfo';
const elig=P.hiitJoursEligibles([week])[0];
assert.equal(elig[1],false,'day before badminton disallowed');assert.equal(elig[3],false,'day after badminton disallowed');
// Persisted plan record initially captures all HIIT profile/weekly fields.
const app=fs.readFileSync('app.js','utf8'),accounts=fs.readFileSync('comptes.js','utf8'),source=fs.readFileSync('hiit.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
assert(/record=\{[\s\S]*?hiitData:snap\.hiitData\|\|\{\},hiitSem:snap\.hiitSem\|\|\{\},hiitJoursSem:snap\.hiitJoursSem\|\|\{\}/.test(accounts),'initial saved plan record includes HIIT data and both weekly settings');
assert(app.includes('ecrire(CLE_HIIT_JOURS,hiitJoursSem);window.dispatchEvent(new Event("plan-data-changed"));'),'accepted HIIT proposal dispatches immediate persistence event');
const loadStart=app.indexOf('  load(data) {'),loadEnd=app.indexOf('\n  }\n};',loadStart),loadBody=app.slice(loadStart,loadEnd);
assert(loadBody.indexOf('natJoursSem=objetSain')<loadBody.indexOf('hiit-profile-loaded'),'HIIT-loaded event occurs after journal/weekly settings restoration');
assert.equal((source.match(/function allure\(/g)||[]).length,1,'single allure declaration');
assert.equal((source.match(/\$\('hiit-editor-close'\)\.addEventListener/g)||[]).length,1,'one editor close listener');
assert(source.includes("setTimeout(()=>URL.revokeObjectURL(url),1000)"),'download URL revocation deferred');
assert(source.includes('audioContext=audioContext||new Ctx()'),'AudioContext reused');
assert(source.includes('thisRun!==runToken')&&source.includes('if(timer!==null){clearInterval(timer);timer=null;}'),'timer replacement and stale async wake lock guard');
assert(sw.includes('plan-entrainement-v56'),'service worker cache version bumped');
console.log('OK v53: protocol validation, calendar boundary, load, badminton spacing, initial profile save, lifecycle, and cache assertions.');
