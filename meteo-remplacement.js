/* Remplacements météo prudents : estimation du score de charge, jamais une équivalence physiologique. */
(function(root) {
  "use strict";
  const TOLERANCE = 0.20;
  const TYPES_FACILES = new Set(["endurance", "sortie_longue", "enchainement"]);
  const TYPES_CANDIDATS = new Set(["velo", "rameur", "corde", "gainage"]);

  function plageRPE(typeInfo) {
    const text = typeof typeInfo?.effort === "string" ? typeInfo.effort : "";
    const m = text.match(/\b(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\/10\b/);
    if (!m) return null;
    const bas = Number(m[1]), haut = Number(m[2] || m[1]);
    return bas >= 1 && haut <= 10 && haut >= bas ? [bas, haut] : null;
  }
  function chargeEstimee(seance, plage) {
    if (!seance || !Array.isArray(seance.exos) || !Array.isArray(plage)) return null;
    const secondes = seance.exos.reduce((sum, e) => sum + Math.max(0, Number(e?.duree) || 0), 0);
    const minutes = secondes / 60;
    if (!Number.isFinite(minutes) || minutes <= 0) return null;
    return minutes * ((plage[0] + plage[1]) / 2);
  }
  function ajusterDuree(exos, dureeCibleSecondes) {
    if (!Array.isArray(exos) || !exos.length || !Number.isFinite(dureeCibleSecondes) || dureeCibleSecondes <= 0) return null;
    const origin = exos.reduce((s, e) => s + Math.max(0, Number(e?.duree) || 0), 0);
    if (!origin) return null;
    let restant = Math.round(dureeCibleSecondes);
    const resultat = exos.map((e, i) => {
      const duree = i === exos.length - 1 ? restant : Math.max(0, Math.round((Number(e.duree) || 0) * dureeCibleSecondes / origin));
      restant -= duree;
      return { ...e, duree };
    });
    return resultat;
  }
  function candidats({ seance, typeSource, types, cfg, catalogue }) {
    if (!seance || !TYPES_FACILES.has(typeSource) || !cfg || !Array.isArray(cfg.materiel) || !Array.isArray(catalogue)) return [];
    const cibleRPE = plageRPE(types?.[typeSource]);
    const cibleCharge = chargeEstimee(seance, cibleRPE);
    if (!cibleRPE || cibleCharge == null) return [];
    const associations = { rameur_leger: "rameur", corde: "corde" };
    return catalogue.filter(item => item && associations[item.id] && TYPES_CANDIDATS.has(associations[item.id])).map(item => {
      const type = associations[item.id], info = types?.[type], plage = plageRPE(info);
      if (!plage || Math.abs((plage[0] + plage[1]) / 2 - (cibleRPE[0] + cibleRPE[1]) / 2) > 1.5) return null;
      if (!Array.isArray(item.materiel) || !item.materiel.every(m => cfg.materiel.includes(m))) return null;
      const chargeParMinute = (plage[0] + plage[1]) / 2;
      const dureeCibleSecondes = cibleCharge / chargeParMinute * 60;
      const exos = [{ nom: item.nom, id: item.id, base: item.id, tour: 1, objectif: `${Math.max(1, Math.round(dureeCibleSecondes / 60))} min`, duree: Math.max(1, Math.round(dureeCibleSecondes)), manuel: false }];
      const charge = chargeEstimee({ exos }, plage);
      if (charge == null) return null;
      const ecart = Math.abs(charge - cibleCharge) / cibleCharge;
      if (ecart > TOLERANCE) return null;
      return { type, nom: item.nom, plageRPE: plage, chargeCible: Math.round(cibleCharge), chargeEstimee: Math.round(charge), tolerance: TOLERANCE, ecart, exos };
    }).filter(Boolean).sort((a, b) => a.ecart - b.ecart || a.nom.localeCompare(b.nom)).slice(0, 3);
  }
  function confirmer(etat, date, typeSource, candidate, confirmationExplicite) {
    if (confirmationExplicite !== true || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !TYPES_CANDIDATS.has(candidate?.type) || !Array.isArray(candidate?.exos) || !candidate.exos.length) return etat;
    const copie = etat && typeof etat === "object" && !Array.isArray(etat) ? { ...etat } : {};
    copie[date] = { date, typeSource, type: candidate.type, nom: String(candidate.nom || "").slice(0, 100), chargeCible: Number(candidate.chargeCible), chargeEstimee: Number(candidate.chargeEstimee), exos: candidate.exos.map(e => ({ nom: String(e.nom || "").slice(0, 200), duree: Math.max(0, Math.min(7200, Math.round(Number(e.duree) || 0))), ...(e.id ? { id: String(e.id).slice(0, 80) } : {}) })) };
    return copie;
  }
  function annuler(etat, date, confirmationExplicite) {
    if (confirmationExplicite !== true || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !etat || typeof etat !== "object") return etat;
    const copie = { ...etat }; delete copie[date]; return copie;
  }
  const api = { TOLERANCE, plageRPE, chargeEstimee, ajusterDuree, candidats, confirmer, annuler };
  if (root) root.RemplacementMeteo = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
