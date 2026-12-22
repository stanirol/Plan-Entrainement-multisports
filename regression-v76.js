// Regression smoke tests for Node without npm. plan.js exposes CommonJS directly.
// comptes.js is an IIFE/browser script; run it in vm with minimal window/document/localStorage
// stubs, then call its narrowly scoped validation hooks (no UI bootstrap is fired).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { genererPlan } = require('../plan.js');
const cfg = { semaines: 2, niveau: 'intermediaire', badminton: 'aucun', badmintonAbsent: true,
  natationActive: false, repos: 4, distance: '', course: '', debut: '2026-12-14', materiel: [] };
const plan = genererPlan(cfg, {}, new Date('2026-12-10T12:00:00'));
assert.equal(plan.length, 2); assert.equal(plan[0].jours.length, 7); assert.equal(plan[0].jours[4].type, 'repos');
const listeners = {};
const sandbox = { module: { exports: {} }, console,
  window: { addEventListener: (name, fn) => { (listeners[name] ||= []).push(fn); } },
  document: { addEventListener() {}, getElementById() { return null; } },
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {}, get length() { return 0; }, key() { return null; } },
  Date, Math, JSON, Object, Array, String, Number, RegExp, Error, Promise, Map, Set, TextEncoder, TextDecoder,
  Blob: global.Blob, URL: global.URL, navigator: {}, btoa: global.btoa, atob: global.atob };
vm.runInNewContext(fs.readFileSync(require.resolve('../comptes.js'), 'utf8'), sandbox, { filename: 'comptes.js' });
const api = sandbox.window.__comptesTest;
const valid = {format:'multisport-plan-partage',version:1,exporte_le:'2026-12-22T00:00:00.000Z',profil:{nom:'Test',data:{cfg:null,journal:{},plan:[]},plans:[]}};
assert.equal(api.validatePayload(valid).name, 'Test');
for (const payload of [JSON.parse('{"__proto__":{"polluted":true}}'), JSON.parse('{"constructor":{"prototype":{"polluted":true}}}'), { ...valid, profil:{...valid.profil, data:{...valid.profil.data, note:'<img src=x onerror=alert(1)>'}} }]) assert.throws(() => api.validatePayload(payload));
for (const text of ['<script>alert(1)</script>', 'javascript:alert(1)']) assert.throws(() => api.verifierClesImport(text));
assert.equal({}.polluted, undefined);
console.log('OK plan generation, profile payload validation, XSS and prototype-pollution rejection.');
