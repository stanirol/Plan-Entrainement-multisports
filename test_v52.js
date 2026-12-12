const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const H=require('./hiit.js');
// Mini DOM harness: execute the actual HIIT UI script and call the same openLog method
// used by the app. The select setter models HTML option insertion for option counts.
const nodes={};
function node(id){return nodes[id]||(nodes[id]={id,value:'',options:[],innerHTML:'',open:false,showModal(){this.open=true;},addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},setAttribute(){},classList:{add(){},remove(){},toggle(){}}});}
Object.defineProperty(node('hiit-log-protocole'),'innerHTML',{get(){return this._html||'';},set(html){this._html=html;this.options=[...html.matchAll(/<option\b[^>]*>/g)].map(m=>m[0]);}});
const document={readyState:'loading',getElementById:id=>node(id),addEventListener(){},querySelectorAll(){return [];},createElement(){return node('created');}};
const localStorage={getItem(){return null;},setItem(){}};
const window={addEventListener(){},dispatchEvent(){},planApp:null};
const context={window,document,localStorage,globalThis:null,module:{exports:{}},HIIT:H,normalizeLegacyIds:H.normalizeLegacyIds,console,Event:function(){},setInterval,clearInterval,navigator:{},Date,JSON,Math,Number,String,Array,Object,Map,Set,Promise,URL,Blob};context.globalThis=context;
vm.runInNewContext(fs.readFileSync('hiit.js','utf8'),context,{filename:'hiit.js'});
assert(window.HIITUI,'HIIT UI loaded');
window.HIITUI.openLog('2026-12-12');
const select=node('hiit-log-protocole'),html=select.innerHTML;
const catalogValues=[...html.matchAll(/<option value="([^"]*)">/g)].map(m=>m[1]);
assert.equal(catalogValues.length,46,'45 protocol options plus the libre choice');
assert.equal(catalogValues.filter(Boolean).length,45,'all 45 catalogue sessions rendered');
assert.equal(catalogValues[0],'','libre remains first');
assert.equal((html.match(/<optgroup\b/g)||[]).length,3,'one option group per sport');
assert(html.includes('4 × 4 min — VO₂max'),'catalogue entries include the 4x4 session');
assert.equal(node('dialog-hiit-log').open,true,'log modal opened');
assert.equal(H.catalogue.length,45);
const app=fs.readFileSync('app.js','utf8'),source=fs.readFileSync('hiit.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
assert(app.includes('remplirProtocolesHiitLog()'),'app fallback can repopulate a missing/empty select');
assert(app.includes('options?.length||0)<=1'),'fallback checks for a libre-only select at modal open');
assert(sw.includes('plan-entrainement-v52')||sw.includes('plan-entrainement-v57'));
console.log('OK v52 : openLog DOM flow rendered 45 catalogue options + 1 libre, grouped into 3 sports.');
