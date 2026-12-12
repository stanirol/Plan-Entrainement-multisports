const assert=require('node:assert/strict');
const fs=require('node:fs');
const H=require('./hiit.js');
const hiitSource=fs.readFileSync('hiit.js','utf8');
const app=fs.readFileSync('app.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const sw=fs.readFileSync('sw.js','utf8');

// Catalog rendering must work on first bind and after either profile signal,
// including when only entry cards exist without #hiit-liste.
assert(hiitSource.includes("function bind(){const pd=profileData();if(pd)data=normalizeIds(pd);bindEntryCards();if(!$('hiit-liste'))return;"),'entry cards initialize before optional HIIT panel guard');
assert(hiitSource.includes("window.addEventListener('hiit-profile-loaded'")&&hiitSource.includes('}renderEntryCards();});'),'profile-loaded refreshes entry cards even without catalogue list');
assert(hiitSource.includes("window.addEventListener('hiit-profile-updated'")&&hiitSource.includes('}renderEntryCards();});'),'profile-updated refreshes entry cards');
assert(hiitSource.includes('list.innerHTML=HIIT.bySport(groups)')&&hiitSource.includes('select.innerHTML='),'catalog list and picker are rendered from local catalogue');
assert(html.includes('id="hiit-liste"')&&html.includes('id="hiit-panel"')&&html.includes('id="hiit-log-protocole"'),'main catalog, module and log select exist');
assert(html.includes('data-tab="hiit"')&&!/id="vue-hiit"[^>]*\shidden(?:\s|>)/.test(html),'dedicated HIIT tab with always-visible module markup');
assert(app.includes('if(module)module.hidden=false')&&app.includes('if(hiitModule) hiitModule.hidden=false'),'plan HIIT activation does not hide independent catalog');
assert(app.includes('if(b.dataset.tab==="hiit") window.HIITUI?.renderEntryCards?.();'),'tab switch refreshes entries');
assert(html.includes('id="hiit-catalogue-aujourdhui"')&&html.includes('id="hiit-catalogue-compte"'),'both entry cards exist');
assert(!/<script\b[^>]*>(?=\s*[^<\s])/.test(html),'no inline JavaScript payload');
assert(/script-src 'self'/.test(html)&&/style.css/.test(html),'strict self-only scripts and local stylesheet');
assert(sw.includes('plan-entrainement-v56'),'service worker cache version v56');

// Verify the modal entry point always rebuilds local catalog options and retains a chosen protocol.
const customA={id:'custom-test-course',sport:'course',nom:'Protocole personnalisé A',niveau:'intermediaire',duree_totale:1200};
const customB={id:'custom-test-rameur',sport:'rameur',nom:'Protocole personnalisé B',niveau:'avance',duree_totale:1800};
const storage={hiitV1:JSON.stringify({custom:[customA]})};
const select={innerHTML:'',value:'',dispatches:0,dispatchEvent(){this.dispatches++;}};
const dateInput={value:''};let showCount=0;
const dialog={showModal(){showCount++;}};
global.localStorage={getItem(k){return storage[k]??null;},setItem(k,v){storage[k]=v;}};
global.Event=class {constructor(type,options){this.type=type;Object.assign(this,options);}};
global.document={getElementById(id){return ({'dialog-hiit-log':dialog,'hiit-log-date':dateInput,'hiit-log-protocole':select})[id]||null;},addEventListener(){}};
global.window=globalThis;window.addEventListener=()=>{};
global.normalizeLegacyIds=H.normalizeLegacyIds;delete require.cache[require.resolve('./hiit.js')];require('./hiit.js');
function selectIds(){return [...select.innerHTML.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);}
function assertPopulated(custom){const ids=selectIds();assert(select.innerHTML.startsWith('<option value="">Séance libre / autre</option>'),'free-session option first');for(const session of [...H.catalogue,...custom])assert(ids.includes(session.id),`missing ${session.id}`);for(const sport of ['course','velo','rameur'])assert(select.innerHTML.includes(`<optgroup label="${({course:'Course à pied',velo:'Vélo d’appartement',rameur:'Rameur'})[sport]}">`),`missing ${sport} group`);}
window.HIITUI.openLog('2026-12-12');assertPopulated([customA]);
const selected=H.catalogue[0].id;window.HIITUI.openLog('2026-12-12',selected);assertPopulated([customA]);assert.equal(select.value,selected);assert.equal(select.dispatches,1);
storage.hiitV1=JSON.stringify({custom:[customA,customB]});window.HIITUI.openLog('2026-12-12');assertPopulated([customA,customB]);assert.equal(showCount,3);
console.log('OK v56: independent catalog rendering, profile/tab refresh paths, log modal catalog and v56 cache.');
