const assert = require('node:assert/strict');
const { bounds, calculate } = require('./dashboard-week.js');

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

console.log('OK v44 adapté: semaines passées complètes/date fixe, durée estimée et saisie réelle, données absentes.');
