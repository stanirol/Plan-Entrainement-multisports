/* Suggestions météo locales et manuelles : estimations indicatives, jamais une équivalence physiologique. */
(function(root) {
  "use strict";
  const TOLERANCE = 0.20;
  const TYPES_COURSE = new Set(["endurance", "sortie_longue", "enchainement", "fractionne", "seuil", "cotes"]);
  const RPE_SOURCE = { endurance: 3.5, sortie_longue: 3.5, enchainement: 3, fractionne: 7, seuil: 7, cotes: 7.5 };
  const OPTIONS = [
    { type: "velo", nom: "Vélo d’appartement", rpe: 5, materiel: "velo", min: 8, max: 75, exo: "Pédalage adapté" },
    { type: "rameur", nom: "Rameur", rpe: 5.5, materiel: "rameur", min: 8, max: 60, exo: "Rameur adapté" },
    { type: "gainage", nom: "Gainage et stabilité", rpe: 4, min: 8, max: 25, exo: "Circuit de gainage et stabilité" },
    { type: "renfo", nom: "Renforcement contrôlé", rpe: 6, min: 10, max: 40, exo: "Circuit de renforcement adapté" },
    { type: "hiit", nom: "HIIT avec récupération", rpe: 7, min: 8, max: 30, exo: "Intervalles adaptés avec récupération" },
    { type: "etirements", nom: "Étirements et mobilité", rpe: 1.5, min: 8, max: 20, exo: "Mobilité douce (récupération, pas un équivalent)" }
  ];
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
    return exos.map((e, i) => {
      const duree = i === exos.length - 1 ? restant : Math.max(0, Math.round((Number(e.duree) || 0) * dureeCibleSecondes / origin));
      restant -= duree;
      return { ...e, duree };
    });
  }
  function peutProposer(typeSource, meteo) { return meteo === "mauvais" && TYPES_COURSE.has(typeSource); }
  function candidats({ seance, typeSource, types, cfg, catalogue }) {
    if (!seance || !TYPES_COURSE.has(typeSource) || !cfg || !Array.isArray(cfg.materiel)) return [];
    const totalMinutes = (Array.isArray(seance.exos) ? seance.exos : []).reduce((s, e) => s + Math.max(0, Number(e?.duree) || 0), 0) / 60;
    const rpeSource = RPE_SOURCE[typeSource];
    if (!(totalMinutes > 0) || !rpeSource) return [];
    const out = [];
    for (const option of OPTIONS) {
      if (option.materiel && !cfg.materiel.includes(option.materiel)) continue;
      if (option.type === "rameur" && Array.isArray(catalogue) && !catalogue.some(x => x?.id === "rameur_leger")) continue;
      const dureeCalculee = totalMinutes * rpeSource / option.rpe;
      const dureeMinutes = Math.max(option.min, Math.min(option.max, Math.round(dureeCalculee)));
      const plafonnee = dureeCalculee > option.max;
      const estimation = {
        type: option.type, nom: option.nom, effort: `${option.rpe}/10`, rpe: option.rpe,
        dureeMinutes, dureeCalculee: Math.round(dureeCalculee), plafonnee,
        chargeCible: Math.round(totalMinutes * rpeSource),
        chargeEstimee: Math.round(dureeMinutes * option.rpe),
        tolerance: TOLERANCE,
        ecart: Math.abs(dureeMinutes * option.rpe - totalMinutes * rpeSource) / (totalMinutes * rpeSource),
        note: option.type === "etirements"
          ? "Option de récupération uniquement; ne remplace pas la séance prévue."
          : `Durée estimée selon un effort indicatif de ${option.rpe}/10; adaptez selon les sensations. Ce n’est pas une équivalence physiologique.`
      };
      if (plafonnee) estimation.note += ` Estimation plafonnée à ${option.max} min pour cette alternative.`;
      estimation.exos = [{ nom: `${option.exo} · effort indicatif ${option.rpe}/10`, id: option.type, base: option.type, tour: 1, objectif: `${dureeMinutes} min`, duree: dureeMinutes * 60, manuel: false }];
      out.push(estimation);
    }
    return out.sort((a, b) => (a.type === "etirements" ? 1 : 0) - (b.type === "etirements" ? 1 : 0) || Math.abs(a.dureeMinutes - totalMinutes) - Math.abs(b.dureeMinutes - totalMinutes) || a.nom.localeCompare(b.nom));
  }
  function confirmer(etat, date, typeSource, candidate, confirmationExplicite) {
    const typesValides = new Set(OPTIONS.map(option => option.type));
    if (confirmationExplicite !== true || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !TYPES_COURSE.has(typeSource) || !typesValides.has(candidate?.type) || !Array.isArray(candidate?.exos) || !candidate.exos.length) return etat;
    const copie = etat && typeof etat === "object" && !Array.isArray(etat) ? { ...etat } : {};
    copie[date] = { date, typeSource, type: candidate.type, nom: String(candidate.nom || "").slice(0, 100), chargeCible: Number(candidate.chargeCible), chargeEstimee: Number(candidate.chargeEstimee), exos: candidate.exos.map(e => ({ nom: String(e.nom || "").slice(0, 200), duree: Math.max(0, Math.min(7200, Math.round(Number(e.duree) || 0))), ...(e.id ? { id: String(e.id).slice(0, 80) } : {}) })) };
    return copie;
  }
  function annuler(etat, date, confirmationExplicite) {
    if (confirmationExplicite !== true || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !etat || typeof etat !== "object") return etat;
    const copie = { ...etat }; delete copie[date]; return copie;
  }
  const api = { TOLERANCE, TYPES_COURSE, plageRPE, chargeEstimee, ajusterDuree, peutProposer, candidats, confirmer, annuler };
  if (root) root.RemplacementMeteo = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
