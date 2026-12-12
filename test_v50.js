const assert=require('node:assert/strict'),fs=require('node:fs');
const H=require('./hiit.js');
assert.equal(H.catalogue.length,45,'15 protocoles × 3 niveaux');
assert.equal(new Set(H.catalogue.map(s=>s.protocol_id)).size,15);
assert.deepEqual(H.bySport(H.protocolGroups(H.catalogue)).map(([sport])=>sport).sort(),['course','rameur','velo']);
const structures=new Set();for(const s of H.catalogue){assert.doesNotThrow(()=>H.validSession(s),s.id);assert(s.blocs[0].type==='echauffement'&&s.blocs[0].duree_s===600);assert(s.blocs[s.blocs.length-1]?.type==='retour_calme'&&s.blocs[s.blocs.length-1]?.duree_s===300);const sig=s.blocs.map(b=>`${b.type}:${b.duree_s}`).join('|');assert(!structures.has(sig),`structure unique ${s.id}`);structures.add(sig);}
for(const s of H.catalogue.filter(s=>/SIT|REHIT/i.test(s.nom)))assert(s.blocs.filter(b=>b.type==='recup').every(b=>b.duree_s>=240),`${s.id} récup >=240s`);
assert.equal(Object.keys(H.aliasMap).length,78);for(const old of Object.keys(H.aliasMap)){const resolved=H.resolveSession(old);assert(resolved,`alias résolu ${old}`);assert.equal(resolved.id,H.aliasMap[old]);}
for(const tag of ['course-4x4','course-1515','course-3030','course-cote3030','course-200m','course-800m','course-1000m','course-cotes100','course-lignes','course-fartlek','course-pyramide','velo-tabata','velo-4x4','velo-1515','velo-sit','velo-rehit','velo-vo2','velo-pyramide','rameur-4x4','rameur-11','rameur-sit','rameur-tabata','rameur-250m','rameur-power10','rameur-pyramide','rameur-5x3'])for(let i=0;i<3;i++){const level=H.NIVEAUX[i];assert(H.aliasMap[`${tag.split('-')[0]}-${tag}-${i}-${level}`]);}
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('hiit.js','utf8'),sw=fs.readFileSync('sw.js','utf8'),css=fs.readFileSync('style.css','utf8'),app=fs.readFileSync('app.js','utf8');
assert(source.includes('hiit-sport-group')&&source.includes('data-hiit-level')&&source.includes('data-hiit-detail')&&source.includes('data-hiit-start'),'rendu liste groupée avec détails et lancer');
assert(source.includes('function renderEntryCards()')&&source.includes('function render()'),'Aujourd’hui/Compte et catalogue principal');
assert(source.includes('<optgroup label=')&&html.includes('id="hiit-log-protocole"'),'sélecteur journal groupé par sport');
assert(css.includes('.hiit-level-chips')&&css.includes('@media(max-width:540px)'),'styles mobiles externes');
assert(app.includes('resolveId?.(e.target.value)'),'compatibilité journal');assert(sw.includes('plan-entrainement-v52')||sw.includes('plan-entrainement-v57'));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'IDs HTML uniques');
const scripts=[...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]);for(const f of scripts){assert(fs.existsSync(f),`script présent ${f}`);assert(sw.includes(`"./${f}"`),`script précaché ${f}`);}assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)&&!/<style\b/i.test(html)&&!/[\s]style\s*=/.test(html+source+app),'CSP sans inline');
for(const f of ['style.css','manifest.json','netlify/functions/calendrier.js'])assert(fs.existsSync(f),f);
console.log('OK v50 : 15 protocoles distincts, 45 séances valides, 78 alias, profils/journal historiques, liste grouped, CSP et précache.');
// Simulate historical profile/journal objects: normalization must be recursive and safe.
const legacyProfile={historique:[{sessionId:'course-course-1515-0-debutant'}],custom:[],nested:{selected:'rameur-rameur-pyramide-2-avance'}};
const legacyJournal={'2026-12-01|legacy':{sportLibre:'hiit',protocoleId:'velo-velo-vo2-1-intermediaire'}};
assert.doesNotThrow(()=>H.normalizeLegacyIds(legacyProfile));
assert.doesNotThrow(()=>H.normalizeLegacyIds(legacyJournal));
assert.equal(legacyProfile.historique[0].sessionId,'course-intervalles-courts-debutant');
assert.equal(legacyProfile.nested.selected,'rameur-11-avance');
assert.equal(legacyJournal['2026-12-01|legacy'].protocoleId,'velo-1515-intermediaire');
for(const id of [legacyProfile.historique[0].sessionId,legacyProfile.nested.selected,legacyJournal['2026-12-01|legacy'].protocoleId])assert(H.resolveSession(id),`profile/journal ref resolves: ${id}`);
assert.equal(H.normalizeLegacyIds(null),null);
console.log('OK v50 : 15 protocoles distincts, 45 séances valides, 78 alias, profils/journal historiques, liste grouped, CSP et précache.');
