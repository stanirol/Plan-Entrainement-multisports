/* Calcul des indicateurs de la dernière semaine complète (lundi à dimanche). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DashboardWeek = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  function bounds(today = new Date()) {
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    const daysSinceMonday = (end.getDay() + 6) % 7;
    end.setDate(end.getDate() - daysSinceMonday - 1);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return { start: isoLocal(start), end: isoLocal(end) };
  }
  function calculate(plan, journal, today = new Date()) {
    const range = bounds(today);
    let seconds = 0, done = 0;
    for (const week of Array.isArray(plan) ? plan : []) {
      for (const day of (week?.jours || [])) {
        const date = typeof day.date === "string" ? day.date.slice(0,10) : isoLocal(day.date);
        if (date < range.start || date > range.end || day.type === "repos" || day.type === "course") continue;
        const entries = Object.entries(journal || {}).filter(([key, value]) => key.startsWith(`${date}|`) && value && typeof value === "object");
        const data = entries.find(([key]) => key === day.cle)?.[1] || entries.find(([, value]) => value.fait || value.manquee)?.[1] || {};
        if (!data.fait) continue;
        done++;
        const actual = Number(data.dureeReelleMinutes);
        seconds += data.dureeReelleMinutes != null && Number.isFinite(actual) && actual >= 0 && actual <= 600
          ? actual * 60
          : (day.exos || []).reduce((sum, exercise) => sum + (Number(exercise.duree) || 0), 0);
      }
    }
    return { ...range, sessions: done, minutes: Math.round(seconds / 60) };
  }
  return { bounds, calculate };
});
