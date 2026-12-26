"use strict";
const assert=require("node:assert/strict"),HIIT=require("../hiit.js"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const cat=HIIT.catalogue;
assert.equal(cat.length,45);assert.equal(new Set(cat.map(x=>x.id)).size,45);
for(const n of HIIT.NIVEAUX)assert.equal(cat.filter(x=>x.niveau===n).length,15);
for(const sport of HIIT.SPORTS)assert.equal(cat.filter(x=>x.sport==='universel').length,45,`${sport} choice cannot hide the catalogue`);
for(const s of cat){assert.ok(s.blocs.some(b=>b.type==='echauffement'));assert.ok(s.blocs.some(b=>b.type==='effort'));assert.ok(s.blocs.some(b=>b.type==='retour_calme'));assert.ok(s.precautions&&s.source_url&&s.niveau_preuve);assert.equal(s.duree_totale,s.blocs.reduce((a,b)=>a+b.duree_s,0));}
assert.equal(HIIT.resolveSession('velo-velo-tabata-0-debutant').id,'universel-tabata-debutant');
assert.equal(HIIT.autoriserNouvelle([{date:new Date().toISOString().slice(0,10)},{date:new Date().toISOString().slice(0,10)}]).ok,false);
const src=fs.readFileSync(path.join(__dirname,'..','hiit.js'),'utf8');assert.match(src,/hiit-lancer.*Choisis course à pied, vélo ou rameur avant de lancer/);assert.match(src,/active=\{\.\.\.active,sport:choice/);
const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
assert.match(sw,/plan-entrainement-v96/);assert.match(app,/reg\.update\(\)/);assert.match(app,/controllerchange/);assert.match(html,/Version de l’application : v96/);assert.match(html,/connect-src 'self'/);
console.log('PASS regression-v96: 45 séances, ids uniques, 15/niveau, structure/durées/sources/précautions, compatibilité anciens ids, limite 2/7 j, équipement, lancement, mise à jour SW et CSP.');
