const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const HIIT=require('./hiit.js');
const html=fs.readFileSync('index.html','utf8');
const source=fs.readFileSync('hiit.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const app=fs.readFileSync('app.js','utf8');
const css=fs.readFileSync('style.css','utf8');
assert(!html.includes('data-hiit-entry-sport='),'retired sport filter cannot exclude catalog sessions');
for(const scope of ['aujourdhui','compte']){
 assert.equal((html.match(new RegExp(`id="hiit-entry-protocol-${scope}"`,'g'))||[]).length,1);
 assert(html.includes(`id="hiit-entry-list-${scope}"`));
}
assert.equal((html.match(/id="hiit-log-protocole"/g)||[]).length,1);
assert(/function bindEntryCards\(\)[\s\S]*?\[data-hiit-entry-level\][\s\S]*?renderEntryCards\(\);/.test(source));
assert(/hiit-panel[\s\S]*?renderEntryCards\(\)/.test(source),'panel-open handler refreshes catalog');
assert(app.includes('if(b.dataset.tab==="hiit") window.HIITUI?.renderEntryCards?.();'),'tab opening refreshes catalog');
assert(sw.includes('plan-entrainement-v58')&&!sw.includes('plan-entrainement-v57'));
assert(/Content-Security-Policy[^>]*script-src 'self'/.test(html));
assert(!/<script(?:\s[^>]*)?>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(html));
assert(!/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/i.test(html));
assert(!/\sstyle\s*=/i.test(html));
assert(css.includes('#plan .semaine > .bad-semaine-wrap')&&css.includes('#plan .semaine > .hiit-proposition')&&css.includes('#plan .semaine > .bilan'));
assert(css.includes('display:block; position:relative; width:100%'));
assert(css.includes('@media(prefers-color-scheme:dark)')&&css.includes('#plan .semaine > .bilan, #plan .semaine > .bilan strong'));
// Guardrail: the openLog implementation and the 45 all-sport catalog choices stay unchanged.
const old=fs.readFileSync('/home/user/v57/hiit.js','utf8');
function openLogChunk(s){const a=s.indexOf('openLog(date,protocol=\'\')'),b=s.indexOf('};window.addEventListener(\'hiit-profile-loaded\'',a);return s.slice(a,b);}
assert.equal(openLogChunk(source),openLogChunk(old),'openLog behavior is unchanged');
assert.equal(HIIT.catalogue.length,45,'logging catalog still includes the 45 cross-sport sessions');

function node(id=''){
 const listeners={};return {id,value:'',innerHTML:'',dataset:{},open:false,hidden:false,listeners,
  addEventListener(t,f){(listeners[t]||(listeners[t]=[])).push(f);},dispatch(t){for(const f of listeners[t]||[])f({target:this});},
  setAttribute(){},classList:{add(){},remove(){},toggle(){}},querySelector(){return null;},showModal(){},close(){}};
}
const nodes={},cards=[],docListeners={},winListeners={},storage={hiitV1:JSON.stringify({reglages:{},historique:[],custom:[]})};
for(const scope of ['aujourdhui','compte']){
 const card=node(`hiit-catalogue-${scope}`);card.dataset.hiitEntry=scope;
 const level=node(),select=node(`hiit-entry-protocol-${scope}`),list=node(`hiit-entry-list-${scope}`);
 let markup='';Object.defineProperty(select,'innerHTML',{get(){return markup;},set(v){markup=v;const opts=[...v.matchAll(/<option\b[^>]*value="([^"]*)"/g)].map(m=>m[1]);if(!opts.includes(select.value))select.value=opts[0]||'';select.optionIds=opts;}});
 card.querySelector=q=>q===`[data-hiit-entry-level="${scope}"]`?level:q===`#hiit-entry-protocol-${scope}`?select:q===`#hiit-entry-list-${scope}`?list:null;
 card.controls={level,select,list};cards.push(card);nodes[card.id]=card;
}
const document={getElementById:id=>nodes[id]||null,querySelectorAll(q){if(q==='.hiit-entry-card')return cards;if(q==='[data-hiit-entry-level]')return cards.map(c=>c.controls.level);return[];},addEventListener(t,f){(docListeners[t]||(docListeners[t]=[])).push(f);}};
const window={addEventListener(t,f){(winListeners[t]||(winListeners[t]=[])).push(f);},dispatchEvent(e){for(const f of winListeners[e.type]||[])f(e);}};window.window=window;
const context={document,window,globalThis:null,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v;}},console,Event:class{constructor(type){this.type=type;}},setInterval,clearInterval,Date};context.globalThis=context;window.planApp={snapshot:()=>({hiitData:{reglages:{},historique:[],custom:[]}})};
vm.createContext(context);vm.runInContext('Array.prototype.at=undefined',context);
// Do not inject normalizeLegacyIds globally: v57's real initialization bug was this out-of-scope reference.
vm.runInContext(source,context,{filename:'hiit.js'});
function verify(scope,level){const card=cards.find(c=>c.dataset.hiitEntry===scope),ids=card.controls.select.optionIds,expected=HIIT.catalogue.filter(s=>!level||s.niveau===level);assert(ids.length>1,`${scope} has real options`);assert(!card.controls.select.innerHTML.includes('Chargement du catalogue'),'placeholder replaced');for(const s of expected)assert(ids.includes(s.id),`missing ${s.id}`);for(const s of HIIT.catalogue.filter(s=>level&&s.niveau!==level))assert(!ids.includes(s.id),`wrong level: ${s.id}`);assert(card.controls.list.innerHTML.length>0,'session list rendered');}
for(const scope of ['aujourdhui','compte'])verify(scope,'');
for(const f of docListeners.DOMContentLoaded||[])f();
const c=cards[0].controls;c.level.value='debutant';c.level.dispatch('change');verify('aujourdhui','debutant');
c.level.value='intermediaire';c.level.dispatch('change');verify('aujourdhui','intermediaire');
c.level.value='avance';c.level.dispatch('change');verify('aujourdhui','avance');
const custom={id:'profile-custom-hiit',protocol_id:'profile-custom-hiit',sport:'course',nom:'Protocole personnalisé profil',objectif:'vo2max',niveau:'avance',duree_totale:600,blocs:[{type:'effort',duree_s:300}]};
const loaded={reglages:{},historique:[],custom:[custom]};window.planApp={snapshot:()=>({hiitData:loaded})};window.dispatchEvent({type:'hiit-profile-loaded',detail:loaded});assert(cards[1].controls.select.optionIds.includes(custom.id),'profile custom protocol included');
window.HIITUI.renderEntryCards();verify('aujourdhui','avance');
console.log('OK v58: sync catalog load without leaked globals, level filtering and refresh, profile protocols, CSP/selectors/openLog guard, week layout contrast, cache version.');
