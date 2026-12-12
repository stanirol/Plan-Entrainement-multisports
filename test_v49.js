const assert=require('node:assert/strict'),fs=require('node:fs');
const H=require('./hiit.js');
assert.equal(H.catalogue.length,45,'15 protocoles × 3 niveaux');
assert.equal(new Set(H.catalogue.map(s=>s.protocol_id)).size,15,'15 protocoles distincts');
const ids=new Set(H.catalogue.map(s=>s.id));assert.equal(ids.size,45,'identifiants de séances distincts');
for(const s of H.catalogue){
 const html=H.detailMarkup(s);
 assert(html.includes('Durée totale :')&&html.includes('Blocs de séance')&&html.includes('Cumul :'),`${s.id}: détail complet`);
 assert(html.includes('hiit-detail-row')&&html.includes('Cible :'),`${s.id}: blocs et intensité`);
}
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8'),source=fs.readFileSync('hiit.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
const all=[html,app,source].join('\n');
for(const id of ['hiit-catalogue-aujourdhui','hiit-catalogue-compte','hiit-entry-list-aujourdhui','hiit-entry-list-compte','dialog-hiit-log','hiit-detail','hiit-mode-dialog'])assert(html.includes(`id="${id}"`),`point d’entrée/détail ${id}`);
assert.equal([...html.matchAll(/\bid="([^"]+)"/g)].length,new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1])).size,'IDs HTML uniques');
assert(source.includes('data-hiit-detail="${esc(sel.id)}"')&&source.includes('data-hiit-start="${esc(sel.id)}"'),'actions Détails et séance guidée par session');
assert(source.includes("function detail(s){active=s;")&&source.includes("$('hiit-lancer').addEventListener('click'"),'dialogue détail et action guidée');
assert(source.includes('function renderEntryCards()')&&source.includes('data-hiit-entry-sport')&&source.includes('data-hiit-entry-level'),'catalogue visible et filtrable par sport/niveau');
assert(app.includes('id="auj-hiit"')&&app.includes('data-hiit-log')&&app.includes('data-hiit-enable'),'journal HIIT permanent et activation rapide');
assert(app.includes('dialog-hiit-log')&&app.includes('dureeMinutes:dur'),'journal libre avec durée');
assert(source.includes('Cible d’intensité :')&&source.includes('hiit-mode-next'),'minuteur phase/cible/prochain bloc');
assert(source.includes('hiitEntryCardOpenV1:')&&source.includes('localStorage.setItem(key()+\':\'+card.dataset.hiitEntry'),'repli mémorisé par profil');
assert(sw.includes('plan-entrainement-v52')||sw.includes('plan-entrainement-v57'),'version cache acceptée');
assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)&&!/<style\b/i.test(html)&&!/[\s]style\s*=/.test(all),'aucun script/style inline');
for(const src of [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(x=>x[1])){assert(fs.existsSync(src),`script ${src}`);assert(sw.includes(`"./${src}"`),`précache ${src}`);}
for(const f of ['style.css','manifest.json','netlify/functions/calendrier.js'])assert(fs.existsSync(f),`ressource requise ${f}`);
console.log('OK v50 : catalogue 45 séances, détails structurés, entrées Aujourd’hui/Compte, filtres/actions/journal, minuteur, CSP, IDs et cache.');
