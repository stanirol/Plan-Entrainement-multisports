const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const HIIT = require('./hiit.js');

const fichiersJS = fs.readdirSync('.').filter(f => f.endsWith('.js'));
for (const fichier of fichiersJS) {
  assert(!fs.readFileSync(fichier, 'utf8').includes(['.', 'at('].join('')), `${fichier}: méthode Array.prototype.at absente`);
}
const serviceWorker = fs.readFileSync('sw.js', 'utf8');
assert(serviceWorker.includes('const CACHE_NAME = "plan-entrainement-v57";'));
assert.equal((serviceWorker.match(/plan-entrainement-v\d+/g) || []).filter(n => n === 'plan-entrainement-v57').length, 1);
assert.equal(HIIT.filtrerDuree(HIIT.catalogue, 90).length, 45, '90 minutes inclut les 45 sessions');

const noeuds = Object.create(null);
function noeud(id) {
  if (!noeuds[id]) noeuds[id] = {
    id, value: id === 'hiit-duree' ? '90' : '', innerHTML: '', textContent: '', open: false,
    dataset: {}, classList: { add() {}, remove() {}, toggle() { return false; } },
    addEventListener() {}, setAttribute() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    showModal() { this.open = true; }, close() { this.open = false; },
    insertAdjacentHTML() {}, replaceChildren() {}, hasAttribute() { return false; }
  };
  return noeuds[id];
}
const ecouteursDocument = {};
const documentFaux = {
  readyState: 'complete',
  getElementById: noeud,
  querySelectorAll() { return []; },
  addEventListener(type, fn) { ecouteursDocument[type] = fn; },
  createElement() { return noeud('element-cree'); },
  createElementNS() { return noeud('element-svg'); }
};
const evenementsFenetre = {};
const fenetreFausse = {
  addEventListener(type, fn) { evenementsFenetre[type] = fn; },
  dispatchEvent() {}, planApp: null
};
const stockageLocal = { getItem() { return null; }, setItem() {} };
const contexte = {
  document: documentFaux, window: fenetreFausse, localStorage: stockageLocal,
  module: { exports: {} }, normalizeLegacyIds: HIIT.normalizeLegacyIds, console, Event: function Event() {}, CustomEvent: function CustomEvent() {},
  setInterval() { return 1; }, clearInterval() {}, navigator: {}, Date, JSON, Math, Number, String, Array, Object, Map, Set, Promise, URL, Blob,
  alert() {}
};
contexte.globalThis = contexte;
vm.runInNewContext(fs.readFileSync('hiit-collapse.js', 'utf8'), contexte, { filename: 'hiit-collapse.js' });
contexte.HIIT = HIIT;
vm.runInNewContext(fs.readFileSync('hiit.js', 'utf8'), contexte, { filename: 'hiit.js' });
assert(fenetreFausse.HIITUI, 'module UI HIIT exposé');
assert(noeud('hiit-liste').innerHTML.includes('data-hiit-detail'), 'initialisation immédiate en readyState complete rend le catalogue');
assert.equal((noeud('hiit-liste').innerHTML.match(/data-hiit-level=/g) || []).length, 45, '45 choix de niveau affichés pour les protocoles');
fenetreFausse.HIITUI.openLog('2026-12-12');
assert.equal((noeud('hiit-log-protocole').innerHTML.match(/<option\b/g) || []).length, 46, 'select journal contient 45 options + libre');
assert.equal((noeud('hiit-log-protocole').innerHTML.match(/<optgroup\b/g) || []).length, 3);
console.log('OK v57 : usage interdit absent, cache versionné, filtre 90 min = 45 sessions, init complète et journal à 46 choix.');
