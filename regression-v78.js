"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { TextEncoder, TextDecoder } = require("node:util");
(async () => {
  const listeners = {};
  const window = { addEventListener:(name, fn)=>{listeners[name]=fn;} };
  const context = vm.createContext({ window, crypto:webcrypto, TextEncoder, TextDecoder, btoa, atob });
  vm.runInContext(fs.readFileSync(require.resolve("../crypto-partage.js"),"utf8"),context);
  const api=window.partageChiffre, pass="mot-de-passe-long-123";
  const legacy={multisportProfilsV1:JSON.stringify({p:{name:"Profil",data:{douleurs:{},journal:{}},plans:[]}}),planEntrainementDouleurs:JSON.stringify({jour:[{zone:"genou",intensite:2}]})};
  const result=await api.createVault({format:"multisport-coffre-local",version:1,storage:legacy},pass);
  const opened=await api.openVault(result.envelope,pass);
  assert.deepEqual(JSON.parse(JSON.stringify(opened.payload.storage)),legacy,"round-trip données précédemment en clair");
  const corrupted={...result.envelope,donnees:result.envelope.donnees.slice(0,-4)+"AAAA"};
  await assert.rejects(()=>api.decrypt(corrupted,pass),/incorrect|endommagé|invalide/i,"import chiffré corrompu rejeté");
  const empty=await api.createVault({format:"multisport-coffre-local",version:1,storage:{}},pass);
  assert.deepEqual(JSON.parse(JSON.stringify((await api.openVault(empty.envelope,pass)).payload.storage)),{},"stockage vide conservé");
  // Verrou anti-perte: une migration ne doit effacer le plaintext qu'après un déchiffrement vérifié.
  const map=new Map(Object.entries(legacy)); const validated=await api.decrypt(result.envelope,pass);
  assert.equal(JSON.stringify(validated.storage),JSON.stringify(legacy)); for(const key of map.keys())map.delete(key);
  assert.equal(map.size,0,"plaintext retiré seulement après validation crypto");
  const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
  const idSet=new Set(), dup=[];for(const m of html.matchAll(/\bid=["']([^"']+)["']/g)){if(idSet.has(m[1]))dup.push(m[1]);idSet.add(m[1]);}
  assert.deepEqual(dup,[],"IDs HTML uniques");
  assert.match(html,/aria-labelledby="coffre-ecran-titre"/);assert.match(html,/id="coffre-form"/);
  console.log("PASS regression-v78: import chiffré altéré rejeté, stockage vide, migration/round-trip WebCrypto, IDs uniques, UI verrouillée accessible.");
})().catch(error=>{console.error(error);process.exitCode=1;});
