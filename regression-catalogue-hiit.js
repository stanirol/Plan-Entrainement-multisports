"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),HIIT=require("../hiit.js");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8"),hiit=fs.readFileSync(path.join(root,"hiit.js"),"utf8");
// Exécute la même fonction de filtre/rendu que le module navigateur sur son vrai catalogue.
for(const sport of ["","rameur"]){const filtered=HIIT.filterCatalog(sport,"",90,[]),markup=HIIT.renderCatalogList(filtered,"",{});assert.equal(filtered.length,45,`${sport||"Tous"}: total universel respecté`);assert.ok((markup.match(/<article\b/g)||[]).length>0,`${sport||"Tous"}: le résultat non vide produit des lignes`);assert.doesNotMatch(markup,/Aucune séance correspondante\./,`${sport||"Tous"}: pas d’état vide mensonger`);}
const none=HIIT.filterCatalog("","vo2max",1,[]);assert.equal(none.length,0);assert.equal(HIIT.renderCatalogList(none,"",{}),"<p>Aucune séance correspondante.</p>");
assert.equal(HIIT.filterCatalog("","",90,[]).length,45);assert.equal(HIIT.filterCatalog("rameur","",90,[]).length,45);
assert.match(hiit,/const all=HIIT\.filterCatalog\(sport,obj,dur,data\.custom\);wrap\.innerHTML=HIIT\.renderCatalogList\(all,niveau,data\.reglages\)/);
assert.match(html,/Version de l’application : v99/);assert.match(sw,/plan-entrainement-v99/);assert.match(html,/connect-src 'self'/);
assert.match(html,/href="style\.css"/);assert.match(html,/src="vault\.js"/);
const vault=fs.readFileSync(path.join(root,"vault.js"),"utf8"),runtimeBlock=vault.match(/const scripts = \[([^\]]+)\]/)?.[1]||"",runtime=[...runtimeBlock.matchAll(/"([^"]+\.js)"/g)].map(x=>x[1]),cached=[...sw.matchAll(/"\.\/([^"/]+\.js)"/g)].map(x=>x[1]);
assert.ok(runtime.includes("hiit.js"));assert.deepEqual(runtime.filter(x=>!fs.existsSync(path.join(root,x))),[]);assert.deepEqual(runtime.filter(x=>!cached.includes(x)),[]);assert.deepEqual(cached.filter(x=>!fs.existsSync(path.join(root,x))),[]);
console.log("PASS regression-catalogue-hiit: rendu réel Tous/Rameur (45 séances), état vide uniquement si zéro résultat, intégration et cohérence version/ressources.");
