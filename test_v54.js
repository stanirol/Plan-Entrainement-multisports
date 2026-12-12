const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('hiit.js','utf8'),css=fs.readFileSync('style.css','utf8'),sw=fs.readFileSync('sw.js','utf8');
// Entry cards expose scoped protocol pickers, the renderer fills each with locally available sessions,
// and separate controls support guided launch and logging the chosen protocol.
for(const scope of ['aujourdhui','compte']){
 assert(html.includes(`id="hiit-entry-protocol-${scope}"`),`sélecteur ${scope}`);
 assert(html.includes(`data-hiit-entry-launch="${scope}"`)&&html.includes(`data-hiit-entry-log="${scope}"`),`lancer/journaliser ${scope}`);
 assert(source.includes(`hiit-entry-protocol-${scope}`) || source.includes('hiit-entry-protocol-${scope}'),`renderer selector ${scope}`);
}
assert(source.includes('HIIT.catalogue,...data.custom')&&source.includes('select.innerHTML=')&&!source.includes('data-hiit-entry-sport')&&source.includes('data-hiit-entry-level'),'population catalogue locale filtrée par niveau sans dépendance sport');
assert(source.includes('active=session;start()')&&source.includes('openLog(new Date().toISOString().slice(0,10),id)'),'actions session guidée et journalisée');
assert.equal(HIITcatalogueCount(),45);
function HIITcatalogueCount(){return require('./hiit.js').catalogue.length;}
// KPI average: only fully elapsed program weeks count; durations expressed by the dashboard in seconds.
global.window={};global.document={addEventListener(){}};require('./dashboard.js');const dashboard=global.window.DashboardAverage;
const plan=[{jours:[{date:'2026-12-01'},{date:'2026-12-07'}]},{jours:[{date:'2026-12-08'},{date:'2026-12-14'}]},{jours:[{date:'2026-12-15'}]}];
const average=dashboard.calculate([{realise:180*60},{realise:420*60},{realise:999*60}],plan,new Date('2026-12-12T12:00:00'));
assert.deepEqual(average,{count:1,minutes:180},'only completed elapsed weeks count');
const twoPast=dashboard.calculate([{realise:180*60},{realise:420*60}],plan.slice(0,2),new Date('2026-12-15T12:00:00'));
assert.deepEqual(twoPast,{count:2,minutes:300},'3h + 7h = 5h/semaine');
assert(fs.readFileSync('dashboard.js','utf8').includes('Moyenne par semaine')&&!fs.readFileSync('dashboard.js','utf8').includes('Semaine passée'));
assert(/\#vue-hiit\s*\{[^}]*color:\s*#18352d;[^}]*background:\s*#f8fbf8/.test(css)&&/\#hiit-panel>summary\s*\{[^}]*color:\s*#12392e;[^}]*background:\s*#e1ebe3/.test(css),'contraste HIIT clair explicite');
assert(css.includes('@media(prefers-color-scheme:dark)')&&/\#hiit-panel>summary\s*\{[^}]*color:\s*#f0f6f2;[^}]*background:\s*#23372f/.test(css)&&css.includes('color:#f0f6f2;background:#17231d'),'contraste thème sombre HIIT');
assert(sw.includes('plan-entrainement-v59'));
console.log('OK v54: sélecteur HIIT catalogue/actions, moyenne par semaines passées, contraste clair/sombre et cache.');
