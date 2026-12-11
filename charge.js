(function (root) {
  "use strict";
  function dateISO(v) {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    return String(v || "").slice(0, 10);
  }
  function chargeSeance(seance, entree) {
    if (!entree || !entree.fait) return 0;
    const rpe = Number(entree.rpe);
    if (!Number.isFinite(rpe) || rpe < 1 || rpe > 10) return 0;
    const secondes = Array.isArray(seance && seance.exos) ? seance.exos.reduce((t, e) => t + Math.max(0, Number(e.duree) || 0), 0) : 0;
    const minutes = Number.isFinite(Number(entree.dureeReelleMinutes)) && entree.dureeReelleMinutes >= 0
      ? Number(entree.dureeReelleMinutes) : secondes / 60;
    return minutes * rpe;
  }
  function chargeSemaine(plan, journal, dateRef) {
    const semaines = Array.isArray(plan) ? plan : [];
    const entries = journal || {};
    const map = new Map();
    semaines.forEach(s => (s.jours || []).forEach(j => {
      const key = dateISO(j.cle || j.date);
      const candidats = Object.entries(entries).filter(([k]) => k.startsWith(key + "|"));
      const entree = entries[j.cle] || (candidats.find(([,v]) => v && v.fait) || [null, {}])[1];
      const d=new Date(key+"T12:00:00"); d.setDate(d.getDate()-((d.getDay()+6)%7)); const semaine=d.toISOString().slice(0,10);
      map.set(semaine, (map.get(semaine) || 0) + chargeSeance(j, entree));
    }));
    Object.entries(entries).forEach(([k,v])=>{if(v?.sportLibre!=="hiit"||!v.fait)return;const d=String(v.date||k.split("|")[1]).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return;const dt=new Date(d+"T12:00:00");dt.setDate(dt.getDate()-((dt.getDay()+6)%7));const w=dt.toISOString().slice(0,10);map.set(w,(map.get(w)||0)+chargeSeance({exos:[{duree:(Number(v.dureeMinutes)||0)*60}]},v));});
    if (!dateRef) return Array.from(map, ([date, charge]) => ({ date, charge }));
    const ref = dateISO(dateRef);
    const lundi = new Date(ref + "T12:00:00"); lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
    const debut = lundi.toISOString().slice(0,10), finD = new Date(lundi); finD.setDate(finD.getDate()+6); const fin=finD.toISOString().slice(0,10);
    return Array.from(map).filter(([d]) => d >= debut && d <= fin).reduce((t, [,v]) => t+v, 0);
  }
  function chargeSurPeriode(plan, journal, debut, fin) {
    let total = 0;
    (plan || []).forEach(s => (s.jours || []).forEach(j => {
      const d = dateISO(j.cle || j.date);
      if (d < debut || d > fin) return;
      const candidates = Object.entries(journal || {}).filter(([k]) => k.startsWith(d + "|"));
      total += chargeSeance(j, (journal || {})[j.cle] || (candidates.find(([,v]) => v && v.fait) || [null, {}])[1]);
    }));
    Object.entries(journal||{}).forEach(([k,v])=>{if(v?.sportLibre==="hiit"&&v.fait){const d=String(v.date||k.split("|")[1]).slice(0,10);if(d>=debut&&d<=fin)total+=chargeSeance({exos:[{duree:(Number(v.dureeMinutes)||0)*60}]},v);}});
    return total;
  }
  function chargeAigue(plan, journal, dateRef) {
    const fin = dateISO(dateRef || new Date()); const d = new Date(fin + "T12:00:00"); d.setDate(d.getDate()-6);
    return chargeSurPeriode(plan, journal, d.toISOString().slice(0,10), fin);
  }
  function chargeChronique(plan, journal, dateRef) {
    const fin = dateISO(dateRef || new Date()); const dFin = new Date(fin + "T12:00:00"); dFin.setDate(dFin.getDate()-7);
    const dDebut = new Date(fin + "T12:00:00"); dDebut.setDate(dDebut.getDate()-34);
    return chargeSurPeriode(plan, journal, dDebut.toISOString().slice(0,10), dFin.toISOString().slice(0,10)) / 4;
  }
  function acwr(aigue, chronique) {
    const a = Number(aigue), c = Number(chronique);
    return Number.isFinite(a) && Number.isFinite(c) && c > 0 ? Math.round((a / c) * 100) / 100 : null;
  }
  function niveauAcwr(ratio) {
    if (!Number.isFinite(Number(ratio))) return "indisponible";
    const n = Number(ratio);
    if (n < 0.8) return "faible";
    if (n < 1.3) return "modéré";
    if (n <= 1.5) return "élevé";
    return "très élevé";
  }
  function libelleRPE(rpe) {
    const n=Number(rpe); if(!Number.isInteger(n)||n<1||n>10)return "RPE non renseigné";
    return `RPE ${n}/10 · ${n<=2?"très facile":n<=4?"facile":n<=6?"modéré":n<=8?"difficile":"maximal"}`;
  }
  const api = { chargeSeance, chargeSemaine, chargeAigue, chargeChronique, acwr, niveauAcwr, libelleRPE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.chargeEntrainement = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
