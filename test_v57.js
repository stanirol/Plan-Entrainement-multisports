const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const H=require('./hiit.js');
const html=fs.readFileSync('index.html','utf8');
const source=fs.readFileSync('hiit.js','utf8');
const app=fs.readFileSync('app.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const scripts=[...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m=>m[1]);
assert(scripts.indexOf('hiit.js')>=0&&scripts.indexOf('hiit.js')<scripts.indexOf('app.js')&&scripts.indexOf('app.js')<scripts.indexOf('comptes.js'));
assert(!/\.at\s*\(/.test(source),'production HIIT script avoids unsupported Array.prototype.at');
const productionJs=fs.readdirSync(__dirname).filter(f=>f.endsWith('.js')&&!f.startsWith('test_'));
for(const f of productionJs)assert(!/\.at\s*\(/.test(fs.readFileSync(f,'utf8')),`${f} avoids unsupported Array.prototype.at`);
for(const scope of ['aujourdhui','compte']){
 assert.equal((html.match(new RegExp(`id="hiit-entry-protocol-${scope}"`,'g'))||[]).length,1);
 assert(html.includes(`id="hiit-entry-list-${scope}"`));
}
assert(app.includes('if(b.dataset.tab==="hiit") window.HIITUI?.renderEntryCards?.();'),'HIIT tab switch triggers refresh');
assert.equal((html.match(/id="hiit-entry-protocol-(?:aujourdhui|compte)"/g)||[]).length,2,'course-view selectors remain separate and unique');
assert.equal((html.match(/id="hiit-log-protocole"/g)||[]).length,1,'logging selector retains its unique distinct id');
assert(/Content-Security-Policy[^>]*script-src 'self'/.test(html),'strict local-script CSP remains present');
assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(html),'no inline script added');
assert(!/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/i.test(html),'no inline style block added');
assert(!/\sstyle\s*=/i.test(html),'no inline style attributes');

function makeNode(id=''){
 const listeners={};const n={id,value:'',innerHTML:'',dataset:{},open:false,hidden:false,listeners,
  addEventListener(t,f){(listeners[t]||(listeners[t]=[])).push(f);},
  dispatch(t){for(const f of listeners[t]||[])f({target:this});},setAttribute(){},
  classList:{add(){},remove(){},toggle(){}},querySelector(){return null;},showModal(){},close(){}};
 return n;
}
const storage={hiitV1:JSON.stringify({reglages:{},historique:[],custom:[]})},nodes={},cards=[];
for(const scope of ['aujourdhui','compte']){
 const card=makeNode(`hiit-catalogue-${scope}`);card.dataset.hiitEntry=scope;
 const sport=makeNode(),level=makeNode(),select=makeNode(`hiit-entry-protocol-${scope}`),list=makeNode(`hiit-entry-list-${scope}`);
 // Parse actual initial filter values from the real HTML, then model SELECT innerHTML/value.
 const cardHtml=html.match(new RegExp(`<details id="hiit-catalogue-${scope}"[\\s\\S]*?<\\/details>`))[0];
 const sportTag=cardHtml.match(new RegExp(`<select data-hiit-entry-sport="${scope}">(.*?)<\\/select>`))[1];
 const levelTag=cardHtml.match(new RegExp(`<select data-hiit-entry-level="${scope}">(.*?)<\\/select>`))[1];
 sport.value=(sportTag.match(/<option value="([^"]*)" selected/)||[])[1]||'';
 level.value=(levelTag.match(/<option value="([^"]*)" selected/)||[])[1]||'';
 let markup='';Object.defineProperty(select,'innerHTML',{get(){return markup;},set(v){markup=v;const opts=[...v.matchAll(/<option\b[^>]*value="([^"]*)"/g)].map(m=>m[1]);if(!opts.includes(select.value))select.value=opts[0]||'';select.optionIds=opts;}});
 card.querySelector=q=>q===`[data-hiit-entry-sport="${scope}"]`?sport:q===`[data-hiit-entry-level="${scope}"]`?level:q===`#hiit-entry-protocol-${scope}`?select:q===`#hiit-entry-list-${scope}`?list:null;
 card.controls={sport,level,select,list};cards.push(card);nodes[card.id]=card;
}
const docListeners={},winListeners={};
const document={getElementById:id=>nodes[id]||null,
 querySelectorAll(q){if(q==='.hiit-entry-card')return cards;if(q==='[data-hiit-entry-sport],[data-hiit-entry-level]')return cards.flatMap(c=>[c.controls.sport,c.controls.level]);return[];},
 addEventListener(t,f){(docListeners[t]||(docListeners[t]=[])).push(f);}};
const window={addEventListener(t,f){(winListeners[t]||(winListeners[t]=[])).push(f);},dispatchEvent(e){for(const f of winListeners[e.type]||[])f(e);}};window.window=window;
const context={document,window,globalThis:null,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v;}},normalizeLegacyIds:H.normalizeLegacyIds,console,Event:class{constructor(type){this.type=type;}},setInterval,clearInterval,Date};context.globalThis=context;
let profileData={reglages:{},historique:[],custom:[]};window.planApp={snapshot:()=>({hiitData:profileData})};
vm.createContext(context);
// Reproduce affected legacy browser capability: Array.at is unavailable during real script evaluation.
vm.runInContext('Array.prototype.at=undefined',context);
for(const src of scripts)if(src==='hiit.js')vm.runInContext(source,context,{filename:src});
function ids(scope){return cards.find(c=>c.dataset.hiitEntry===scope).controls.select.optionIds;}
function verify(scope,filter){const card=cards.find(c=>c.dataset.hiitEntry===scope);const select=card.controls.select;
 assert(select.optionIds.length>1,`${scope}: picker has real options`);
 assert(!select.innerHTML.includes('Chargement du catalogue'),'loading placeholder removed');
 const expected=H.catalogue.filter(filter);assert(expected.length>0,'test filter has real protocols');
 for(const s of expected)assert(ids(scope).includes(s.id),`${scope} missing ${s.id}`);
 for(const s of H.catalogue.filter(s=>!filter(s)))assert(!ids(scope).includes(s.id),`${scope} unexpectedly includes ${s.id}`);
}
// Immediate render during script evaluation (before DOMContentLoaded): this was the stuck-placeholder condition.
for(const scope of ['aujourdhui','compte']){assert(ids(scope).length>H.catalogue.length);assert(!cards.find(c=>c.dataset.hiitEntry===scope).controls.select.innerHTML.includes('Chargement du catalogue'));}
// DOM-ready is the real user interaction point; bind the filter listeners before changing controls.
for(const fn of docListeners.DOMContentLoaded||[])fn();
// Main requested case and controls changing to/from filtered options.
const today=cards[0].controls;today.sport.value='course';today.level.value='intermediaire';today.sport.dispatch('change');today.level.dispatch('change');verify('aujourdhui',s=>s.sport==='course'&&s.niveau==='intermediaire');
today.level.value='avance';today.level.dispatch('change');verify('aujourdhui',s=>s.sport==='course'&&s.niveau==='avance');
today.sport.value='velo';today.level.value='debutant';today.sport.dispatch('change');today.level.dispatch('change');verify('aujourdhui',s=>s.sport==='velo'&&s.niveau==='debutant');
// Explicit tab entry refresh remains synchronous too.
window.HIITUI.renderEntryCards();verify('aujourdhui',s=>s.sport==='velo'&&s.niveau==='debutant');
const custom={id:'profile-course-intermediate',sport:'course',nom:'Séance personnalisée profil',niveau:'intermediaire',duree_totale:1200,protocol_id:'profile-course-intermediate'};
profileData={reglages:{},historique:[],custom:[custom]};window.dispatchEvent({type:'hiit-profile-loaded',detail:profileData});assert(ids('compte').includes(custom.id),'profile load refreshes custom protocols');
profileData={reglages:{},historique:[],custom:[{...custom,id:'profile-rower-updated',sport:'rameur',protocol_id:'profile-rower-updated'}]};window.dispatchEvent({type:'hiit-profile-updated'});assert(ids('compte').includes('profile-rower-updated'),'profile update refreshes custom protocols');assert(!ids('compte').includes(custom.id),'profile update removes stale options');
assert(sw.includes('plan-entrainement-v57'),'service worker cache version bumped');
assert(!sw.includes('plan-entrainement-v56'),'old active SW cache name removed');
console.log('OK v57: real HTML/script order, immediate picker population without Array.at, course/intermediate filters, filter changes, DOM-ready and profile refresh; strict CSP/local selectors/cache checked.');
