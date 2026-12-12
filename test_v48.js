const assert=require('node:assert/strict'),fs=require('node:fs');
const H=require('./hiit.js');
assert.equal(H.catalogue.length,45);
for(const s of H.catalogue){
 const html=H.detailMarkup(s);
 const rows=[...html.matchAll(/<li class="hiit-detail-row[^\"]*" data-block-index="(\d+)"><strong>(.*?)<\/strong><span>Durée : (\d+:\d{2})<\/span><span>Cible : (.*?)<\/span><span class="hiit-detail-cumulative">Cumul : (\d+:\d{2})<\/span><\/li>/g)];
 assert.equal(rows.length,s.blocs.length,`${s.id}: chaque bloc rendu une fois`);
 assert.deepEqual(rows.map(x=>Number(x[1])),s.blocs.map((_,i)=>i),`${s.id}: ordre/indices continus`);
 assert.deepEqual(rows.map(x=>x[3]),s.blocs.map(b=>H.formatDuration(b.duree_s)),`${s.id}: durée de chaque bloc`);
 assert.equal(rows[rows.length-1][5],H.formatDuration(s.duree_totale),`${s.id}: cumul total exact`);
 assert(html.includes(`Durée totale : <strong>${H.formatDuration(s.duree_totale)}</strong>`),`${s.id}: durée totale formatée`);
 for(const b of s.blocs)assert(html.includes(b.unite),`${s.id}: unité cible de ${b.type}`);
 assert(html.includes('Références scientifiques')&&html.includes('Variantes')&&html.includes('Profil d’intensité'));
}
for(const s of H.catalogue.filter(x=>{const e=x.blocs.filter(b=>b.type==='effort'),r=x.blocs.filter(b=>b.type==='recup');return e.length>=3&&e.every(b=>b.duree_s===e[0].duree_s)&&r.length>=2&&r.every(b=>b.duree_s===r[0].duree_s);}))assert(new RegExp(`${s.blocs.filter(b=>b.type==='effort').length} × ${s.blocs.find(b=>b.type==='effort').duree_s} s effort \/ ${s.blocs.find(b=>b.type==='recup').duree_s} s récup`).test(H.detailMarkup(s)),`${s.id}: efforts répétés compacts`);
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),source=fs.readFileSync('hiit.js','utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'IDs HTML uniques');
for(const src of [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]))assert(fs.existsSync(src),`script ${src}`);
for(const f of [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]))assert(sw.includes(`"./${f}"`),`précache ${f}`);
assert(sw.includes('plan-entrainement-v48')||sw.includes('plan-entrainement-v52')||sw.includes('plan-entrainement-v57'));
assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)&&!/<style\b/i.test(html),'pas de scripts/styles inline');
assert(!/\sstyle\s*=/.test(source+html),'pas d’attribut style inline');
assert(html.includes('id="hiit-detail-close"')&&html.includes('Lancer la séance guidée')&&source.includes("e.target===$('hiit-detail')"),'fermetures, backdrop et lancement');
assert(source.includes('data-hiit-detail="${esc(s.id)}">Détails'),'catalogue ouvert par Détails');
const css=fs.readFileSync('style.css','utf8');assert(css.includes('@media(max-width:540px)')&&css.includes('.hiit-detail-row'));
console.log('OK v48 adapté v50: détail de tous les blocs/durées et cumul sur 45 séances, intensité/unité, sections, groupes, HTML/CSP/précache et interaction.');
