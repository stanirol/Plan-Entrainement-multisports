const assert=require('node:assert/strict');
const fs=require('node:fs');
const H=require('./hiit.js');global.normalizeLegacyIds=H.normalizeLegacyIds;delete require.cache[require.resolve('./hiit.js')];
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
require('./hiit.js');const catalog=H.catalogue;
function selectIds(){return [...select.innerHTML.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);}
function assertPopulated(custom){const ids=selectIds();assert(select.innerHTML.startsWith('<option value="">Séance libre / autre</option>'),'free-session option stays first');for(const session of [...catalog,...custom])assert(ids.includes(session.id),`missing ${session.id}`);for(const sport of ['course','velo','rameur'])assert(select.innerHTML.includes(`<optgroup label="${({course:'Course à pied',velo:'Vélo d’appartement',rameur:'Rameur'})[sport]}">`),`missing sport group ${sport}`);}
window.HIITUI.openLog('2026-12-12');assertPopulated([customA]);assert.equal(showCount,1);
const selected=catalog[0].id;window.HIITUI.openLog('2026-12-12',selected);assertPopulated([customA]);assert.equal(select.value,selected,'preselected protocol kept');assert.equal(select.dispatches,1,'preselected protocol change dispatched');
storage.hiitV1=JSON.stringify({custom:[customA,customB]});window.HIITUI.openLog('2026-12-12');assertPopulated([customA,customB]);assert.equal(showCount,3,'each open shows modal');
const app=fs.readFileSync('app.js','utf8');assert(app.includes('window.HIITUI.openLog(date,protocole)'),'click-based entry passes its preselected protocol');
const sw=fs.readFileSync('sw.js','utf8');assert(sw.includes('plan-entrainement-v56'),'service worker cache version');
console.log('OK v55: openLog reloads catalog/custom sessions, groups by sport, keeps free option and selection; cache assertion current.');
