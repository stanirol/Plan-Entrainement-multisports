const assert = require('node:assert/strict');
const { bounds, calculate } = require('./dashboard-week.js');
const C = require('./hiit-collapse.js');

// Fixed Friday: previous complete Monday-Sunday week, not current week.
const today = new Date(2026, 11, 11, 15, 55);
assert.deepEqual(bounds(today), { start: '2026-11-30', end: '2026-12-06' });
const plan = [{ jours: [
  { date: '2026-11-30', cle: 'a', type: 'course', exos: [{ duree: 1800 }] },
  { date: '2026-12-01', cle: '2026-12-01|b', type: 'fractionne', exos: [{ duree: 1200 }] },
  { date: '2026-12-06', cle: '2026-12-06|c', type: 'sortie_longue', exos: [{ duree: 2400 }] },
  { date: '2026-12-07', cle: 'd', type: 'endurance', exos: [{ duree: 3600 }] }
] }];
const journal = {
  '2026-12-01|b': { fait: true, dureeReelleMinutes: 25 },
  '2026-12-06|c': { fait: true }
};
assert.deepEqual(calculate(plan, journal, today), { start: '2026-11-30', end: '2026-12-06', sessions: 2, minutes: 65 });
assert.deepEqual(calculate([], {}, today), { start: '2026-11-30', end: '2026-12-06', sessions: 0, minutes: 0 });
assert.deepEqual(bounds(new Date(2026,11,14,12)), { start: '2026-12-07', end: '2026-12-13' });

// Toggle labels/intent and isolated per-profile persistence read/write.
assert.equal(C.allOpen([true,true,true,true]), true);
assert.equal(C.label([true,true,true,true]), 'Tout replier');
assert.equal(C.nextOpen([true,false,true,true]), true);
assert.equal(C.label([true,false,true,true]), 'Tout déplier');
assert.equal(C.nextOpen([false,false,false,false]), true);
assert.equal(C.nextOpen([true,true,true,true]), false);
const storage = { value: {}, getItem(k) { return this.value[k] ?? null; }, setItem(k,v) { this.value[k]=v; } };
assert.deepEqual(C.read(storage,'profile-a',['filtres','progression']), {filtres:false,progression:false});
C.write(storage,'profile-a',{filtres:false,reperes:true,protocoles:false,progression:true});
assert.deepEqual(C.read(storage,'profile-a',['filtres','reperes','protocoles','progression']), {filtres:false,reperes:true,protocoles:false,progression:true});
assert.deepEqual(C.read(storage,'profile-b',['filtres','progression']), {filtres:false,progression:false});
console.log('OK v44: semaines passées complètes/date fixe, durée estimée et saisie réelle, données absentes, état bascule et persistance distincte par profil.');
