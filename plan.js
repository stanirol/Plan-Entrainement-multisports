// ===== LOGIQUE D'ENTRAÎNEMENT (sans interface) =====
if (typeof require !== "undefined") Object.assign(globalThis, require("./exercices.js"));

const TYPES = {
  endurance:     { nom: "🏃 Endurance",          desc: "Effort facile, conversation possible. Alterne avec de la marche si besoin.", effort: "3-4/10" },
  fractionne:    { nom: "⚡ Fractionné",          desc: "Alternance rapide / récupération", effort: "8/10 sur les parties rapides" },
  seuil:         { nom: "🔥 Seuil",              desc: "Effort soutenu mais contrôlé", effort: "7/10" },
  sortie_longue: { nom: "🌲 Sortie longue",      desc: "Long effort à intensité facile", effort: "3-4/10" },
  renfo:         { nom: "💪 Renforcement",       desc: "Circuit complet, mouvements contrôlés", effort: "6-7/10" },
  pliometrie:    { nom: "📦 Renfo + pliométrie", desc: "Quelques sauts sur boîte, puis le circuit", effort: "7/10" },
  gainage:       { nom: "🧘 Gainage",            desc: "Gainage et stabilité", effort: "4-5/10" },
  rameur:        { nom: "🚣 Rameur",             desc: "Cardio souple", effort: "4-5/10" },
  velo:          { nom: "🚴 Vélo d'appartement", desc: "Cardio à faible impact", effort: "3-4/10" },
  corde:         { nom: "🪢 Corde à sauter",     desc: "Intervalles courts", effort: "5-6/10" },
  cotes:         { nom: "⛰️ Côtes",             desc: "Montées répétées sur une pente régulière, retour en descente souple", effort: "7-8/10 en montée" },
  enchainement:  { nom: "🥾 Enchaînement trail", desc: "Veille de la sortie longue : habituer les jambes à courir fatiguées. Reste très facile.", effort: "3/10" },
  badminton:     { nom: "🏸 Badminton",          desc: "Match ou entraînement, échauffement inclus", effort: "compte comme une séance intense" },
  tournoi_simple: { nom: "🏸 Tournoi de badminton — simple", desc: "Tournoi de badminton en simple. Adapte l’effort à ton état.", effort: "compte comme une séance très intense" },
  tournoi_double: { nom: "🏸 Tournoi de badminton — double", desc: "Tournoi de badminton en double. Adapte l’effort à ton état.", effort: "compte comme une séance très intense" },
  natation:      { nom: "🏊 Natation",           desc: "Nage, technique et endurance", effort: "charge cardio modérée à soutenue" },
  hiit:          { nom: "⚡ HIIT",                desc: "Intervalles à haute intensité, en gardant une récupération suffisante.", effort: "HIIT · récupération nécessaire" },
  course:        { nom: "🎯 Jour de course",     desc: "C'est le grand jour, pars tranquillement !", effort: "" },
  repos:         { nom: "🛌 Repos",              desc: "Journée de récupération complète", effort: "" }
};
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const INTENSES = ["badminton", "tournoi_simple", "tournoi_double", "natation", "hiit", "fractionne", "seuil", "cotes", "course"];

const NIVEAUX = {
  debutant:      { endurance: 25, longue: 35, reps: 4, tours: 2, base: 8,  max: 1 },
  intermediaire: { endurance: 35, longue: 55, reps: 5, tours: 3, base: 12, max: 2 },
  avance:        { endurance: 45, longue: 70, reps: 7, tours: 3, base: 15, max: 3 }
};
// Sortie longue en minutes [départ, maximum] pour débutant, intermédiaire, avancé
const OBJECTIFS = {
  "5":      { km: 5,      semaines: 6,  longue: { debutant: [30, 45], intermediaire: [45, 60], avance: [60, 75] } },
  "10":     { km: 10,     semaines: 8,  longue: { debutant: [35, 60], intermediaire: [50, 75], avance: [65, 90] } },
  "21.1":   { km: 21.1,   semaines: 10, longue: { debutant: [40, 95], intermediaire: [60, 110], avance: [75, 120] } },
  "42.195": { km: 42.195, semaines: 16, longue: { debutant: [45, 135], intermediaire: [65, 150], avance: [80, 165] } },
  "trail60":  { km: 60,  trail: true, semaines: 16, longue: { debutant: [60, 180], intermediaire: [90, 240], avance: [105, 270] } },
  "trail80":  { km: 80,  trail: true, semaines: 20, longue: { debutant: [60, 210], intermediaire: [90, 270], avance: [120, 300] } },
  "trail100": { km: 100, trail: true, semaines: 24, longue: { debutant: [75, 240], intermediaire: [100, 300], avance: [120, 330] } },
  "trail130": { km: 130, trail: true, semaines: 28, longue: { debutant: [75, 270], intermediaire: [110, 330], avance: [130, 360] } }
};

// Objectif continu (1–180 km) : distance équivalente = km + D+/100.
function objectifPour(cfg = {}) {
  const legacy = { trail60:60, trail80:80, trail100:100, trail130:130 };
  const km = Number(cfg.goalDistanceKm) || Number(legacy[cfg.distance]) || Number(cfg.distance);
  if (!Number.isFinite(km) || km < 1 || km > 180) return OBJECTIFS[cfg.distance] || null;
  const trail = cfg.raceType === "trail" || String(cfg.distance).startsWith("trail");
  // Garde-fou de calcul : un trail ne peut contribuer qu’à 150 m D+ par km.
  // La valeur saisie/enregistrée n’est pas réécrite ici; seul le calcul est plafonné.
  const deniveleSaisi = Math.max(0, Math.min(30000, Number(cfg.denivele) || 0));
  const denivele = trail ? Math.min(deniveleSaisi, km * 150) : deniveleSaisi;
  const effortKm = km + (trail ? denivele / 100 : 0);
  const semaines = Math.min(52, Math.max(6, Math.ceil(6 + effortKm * 0.18)));
  const echelle = Math.sqrt(Math.max(0.12, effortKm / 10));
  const base = { debutant:35, intermediaire:55, avance:70 };
  const plafonds = { debutant: 180, intermediaire: 240, avance: 300 };
  const longue = {};
  Object.keys(base).forEach(niveau => {
    const depart = Math.max(20, Math.min(150, base[niveau] * Math.min(1.45, echelle)));
    let max = Math.min(plafonds[niveau], Math.max(depart, effortKm * 2.6));
    // Pour 1–10 km, éviter que le calcul continu transforme une course courte en ultra-sorties.
    if (km <= 10) max = Math.min(max, Math.max(30, km * 7.5));
    longue[niveau] = [Math.round(Math.min(depart, max)), Math.round(max)];
  });
  return { km, trail, semaines, effortKm, denivele, longue };
}
function trailPour(cfg) { return !!objectifPour(cfg)?.trail; }

// ===== DATES (à midi pour éviter les soucis de changement d'heure) =====
function lireDate(str) { const [a, m, j] = str.split("-").map(Number); return new Date(a, m - 1, j, 12); }
function ecrireDate(d) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function ajouterJours(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
const ecartJours = (a, b) => Math.round((b - a) / 86400000);
const indexJour = d => (d.getDay() + 6) % 7;
const lundiDe = d => ajouterJours(d, -indexJour(d));

// debutActuel : conserve le début d'un plan déjà commencé
function calendrier(semaines, courseStr, aujourdhui, debutActuel) {
  const jour = lireDate(ecrireDate(aujourdhui));
  const prochainLundi = indexJour(jour) === 0 ? jour : ajouterJours(lundiDe(jour), 7);
  const ancien = debutActuel ? lireDate(debutActuel) : null;
  const enCours = ancien && ancien <= jour && ecartJours(ancien, jour) < 52 * 7;

  if (!courseStr) {
    const n = Math.min(52, Math.max(1, semaines || 8));
    const garder = enCours && ecartJours(ancien, jour) < n * 7;
    return { debut: garder ? ancien : prochainLundi, semaines: n };
  }
  const course = lireDate(courseStr);
  if (course <= jour) return { erreur: "Choisis une date de course située après aujourd'hui." };
  const lundiCourse = lundiDe(course);
  let debut = enCours ? ancien : lundiCourse < prochainLundi ? lundiDe(jour) : prochainLundi;
  let n = ecartJours(debut, lundiCourse) / 7 + 1;
  if (n > 52) { debut = ajouterJours(lundiCourse, -51 * 7); n = 52; }
  return { debut, semaines: n };
}

// Conversion de compatibilité utilisée uniquement pour figer les consignes déjà
// présentes dans les plans sauvegardés avant v89. La génération courante ne l'appelle plus.
function lireChronoLegacy(texte) {
  const p = String(texte).trim().split(/[:h']/).map(Number);
  if (p.length < 2 || p.length > 3 || p.some(x => !Number.isInteger(x) || x < 0) || p.slice(1).some(x => x > 59)) return null;
  return p.reduce((t, x) => t * 60 + x, 0);
}
function legacyAlluresForSavedPlan(distRef, texte, objectif) {
  let t = lireChronoLegacy(texte);
  const d = Number(distRef);
  if (t && d > 20 && String(texte).trim().split(/[:h']/).length === 2 && t < 600) t *= 60;
  if (!t || !d || t / d < 150 || t / d > 720) return null;
  const temps = km => t * Math.pow(km / d, 1.06);
  const heure = d * Math.pow(3600 / t, 1 / 1.06);
  return {
    facile: [temps(10) / 10 * 1.2, temps(10) / 10 * 1.35],
    seuil: 3600 / heure,
    rapide: temps(5) / 5,
    course: OBJECTIFS[objectif] && !OBJECTIFS[objectif].trail ? temps(OBJECTIFS[objectif].km) / OBJECTIFS[objectif].km : null
  };
}
function formatLegacyAllure(s) {
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")} /km`;
}
function snapshotLegacyPaces(source, savedPlan) {
  const out = Object.create(null);
  (savedPlan || []).flatMap(week => Array.isArray(week?.jours) ? week.jours : []).forEach(day => {
    const date = typeof day?.date === "string" ? day.date.slice(0, 10) : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof day.type !== "string") return;
    const p = legacyAlluresForSavedPlan(source?.distRef, source?.chrono, source?.distance);
    if (!p) return;
    const easy = `${formatLegacyAllure(p.facile[0])} à ${formatLegacyAllure(p.facile[1])}`;
    let text = "";
    if (day.type === "endurance") text = `Allure repère : ${easy}`;
    else if (day.type === "sortie_longue" && OBJECTIFS[source.distance]?.trail) text = "Trail : fie-toi à l'effort plutôt qu'à l'allure, et teste ton eau et ton alimentation.";
    else if (day.type === "sortie_longue") text = `Allure repère : ${easy}` + (p.course ? ` · allure de course estimée : ${formatLegacyAllure(p.course)}` : "");
    else if (day.type === "fractionne") text = `Parties rapides : environ ${formatLegacyAllure(p.rapide)}`;
    else if (day.type === "seuil") text = `Bloc soutenu : environ ${formatLegacyAllure(p.seuil)}`;
    else if (day.type === "course" && p.course) text = `Allure de course estimée : ${formatLegacyAllure(p.course)}`;
    if (text) (out[date] ||= {})[day.type] = text;
  });
  return Object.keys(out).length ? out : null;
}
// Disponibles à l'interface uniquement pour la migration d'anciens instantanés.
if (typeof globalThis !== "undefined") globalThis.snapshotLegacyPaces = snapshotLegacyPaces;

// ===== RÉPARTITION D'UNE SEMAINE =====
function hebdoRecentKm(journal, lundi, semaines = 6) {
  const totaux = new Map();
  Object.entries(journal || {}).forEach(([cle, v]) => {
    const date = String(v?.date || cle.slice(0, 10)).slice(0, 10);
    const km = Number(v?.distanceReelleKm);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(km) && km > 0 &&
        TYPES_COURSE.includes(cle.split('|')[1])) {
      const l = ecrireDate(lundiDe(lireDate(date)));
      if (l < ecrireDate(ajouterJours(lundi, -7 * semaines)) || l >= ecrireDate(lundi)) return;
      totaux.set(l, (totaux.get(l) || 0) + km);
    }
  });
  return totaux.size ? [...totaux.values()].reduce((a, b) => a + b, 0) / totaux.size : 0;
}
function planSemaine(cfg, numero, allege, affutage = false, nbNatation = 0, joursFixes = {}) {
  const { niveau, badminton, materiel } = cfg;
  const j = Array(7).fill(null);
  Object.entries(joursFixes || {}).forEach(([i, type]) => { const n = Number(i); if (Number.isInteger(n) && n >= 0 && n < 7 && typeof type === "string") j[n] = type; });
  const fixes = new Set(Object.keys(joursFixes || {}).map(Number));
  const joursBadChoisis = badminton === "deux" ? [1, 3] : badminton === "mardi" ? [1] : badminton === "jeudi" ? [3] : [];
  const joursBad = joursBadChoisis;
  const badmintonPlanifie = badminton;
  let repos = Number(cfg.repos);
  if (!Number.isInteger(repos) || repos < 0 || repos > 6 || joursBad.includes(repos))
    repos = [4, 0, 2, 5, 6].find(i => !joursBad.includes(i)) ?? 4;
  joursBad.forEach(i => { if (!j[i]) j[i] = "badminton"; });
  if (!j[repos]) j[repos] = "repos";
  if (!j[6]) j[6] = "sortie_longue";
  const placer = (preferences, type, condition = () => true) => {
    const i = preferences.find(i => !j[i] && condition(i));
    if (i !== undefined) j[i] = type;
    return i;
  };
  // Une seule séance de course intense, jamais à côté d'un jour de badminton.
  // Avec deux badmintons, l'intensité est déjà suffisante.
  if (niveau !== "debutant" && !allege && badmintonPlanifie !== "deux" && !joursBad.includes(1) && !joursBad.includes(3) && Number(nbNatation) < 2) {
    placer([1, 3, 2, 4], numero % 2 ? (trailPour(cfg) ? "cotes" : "fractionne") : "seuil",
      i => j[i - 1] !== "badminton" && j[i + 1] !== "badminton");
  }
  const force = Object.values(joursFixes || {}).some(t => t === "renfo" || t === "pliometrie") ? undefined : placer(badmintonPlanifie === "aucun" ? [3, 2, 0, 4, 1] : [0, 2, 4, 3, 1, 5], "renfo");
  if (!Object.values(joursFixes || {}).includes("endurance")) placer([2, 3, 1, 4, 0, 5], "endurance");
  if (!Object.values(joursFixes || {}).includes("gainage")) placer([5, 0, 4, 2, 3, 1], "gainage");

  // Pliométrie seulement sur des jambes reposées, une semaine sur deux
  if (force !== undefined && niveau !== "debutant" && !allege && numero % 2 === 0 && materiel.includes("boite")) {
    const avant = j[(force + 6) % 7];
    if (![...INTENSES, "sortie_longue"].includes(avant) && j[force + 1] !== "sortie_longue") j[force] = "pliometrie";
  }
  // Cardio complémentaire sur les jours encore libres (un seul)
  const choix = ["velo", "rameur", "corde"].filter(t =>
    materiel.includes(t) && !(t === "corde" && (niveau === "debutant" || allege)));
  if (niveau !== "debutant" && choix.length && !(Number(nbNatation) > 0) && !["velo", "rameur", "corde"].some(t => Object.values(joursFixes || {}).includes(t))) placer([5, 0, 4, 2, 3, 1], choix[(numero - 1) % choix.length]);
  // Natation : réévaluée semaine par semaine. Elle remplace d'abord les compléments
  // cardio, puis les séances secondaires; repos, sortie longue et séances intenses restent protégés.
  const natationJours = [];
  const preferes = [5, 0, 4, 2, 3, 1];
  const candidatsNatation = preferes.filter(i => !(trailPour(cfg) && numero % 2 === 1 && !allege && !affutage && i === 5) &&
    !["repos", "sortie_longue", "badminton", "fractionne", "seuil", "cotes", "course"].includes(j[i]));
  const remplaçables = ["velo", "rameur", "corde", "gainage", "endurance", "renfo", "pliometrie"];
  for (let k = 0; k < Math.max(0, Math.min(6, Number(nbNatation) || 0)); k++) {
    // Natation jamais le même jour ni la veille/le lendemain d'une charge intense.
    const i = candidatsNatation.find(i => !natationJours.includes(i) &&
      ![i - 1, i + 1].some(x => x >= 0 && x < 7 && [...INTENSES, "sortie_longue", "enchainement", "renfo", "pliometrie", "natation"].includes(j[x])));
    if (i === undefined) break;
    if (remplaçables.includes(j[i])) j[i] = "natation";
    else if (!j[i]) j[i] = "natation";
    else continue;
    natationJours.push(i);
  }
  // Compléter à quatre courses visées sans ajouter de charge sur les jours avant/après badminton :
  // placer un footing facile le mardi si la séance intense a été écartée par le badminton du jeudi.
  if (trailPour(cfg) && niveau !== "debutant" && Number(cfg.frequenceCourse) >= 4 &&
      j.filter(t => TYPES_COURSE.includes(t)).length < 4 && j[1] == null && !fixes.has(1)) j[1] = "endurance";
  // Deux sorties de suite une semaine de charge sur deux (trail, hors débutant)
  if (trailPour(cfg) && niveau !== "debutant" && !allege && !affutage && numero % 2 === 1 && repos !== 5 && [null, "endurance"].includes(j[5])) j[5] = "enchainement";
  return j.map(t => t || "repos");
}

// ===== EXERCICES =====
const etape = (nom, duree, extra = {}) => ({ nom, duree, ...extra });

function repetitionsPour(exo, niveau, facteur) {
  const coef = exo.niveau === 3 ? 0.7 : exo.niveau === 2 ? 0.85 : 1;
  return Math.max(4, Math.round(NIVEAUX[niveau].base * coef * Math.min(1.2, facteur)));
}

// Circuit de renforcement : chaque exercice peut être remplacé et noté
function circuit(ids, tours, cfg, facteur, remplacements) {
  const choisis = ids.map(base => {
    const r = trouverExo(remplacements[base]);
    if (r && r.materiel.every(m => cfg.materiel.includes(m))) return { base, lib: r };
    return { base, lib: trouverExo(base) };
  });
  const liste = [];
  for (let t = 1; t <= tours; t++) {
    choisis.forEach(({ base, lib }) => {
      const cote = PAR_COTE.includes(lib.id);
      const reps = lib.mode === "reps" ? repetitionsPour(lib, cfg.niveau, facteur) : null;
      const secondes = lib.mode === "temps" ? 30 : null;
      const objectif = (reps ? `${reps} rép.` : `${secondes} s`) + (cote ? " par côté" : "");
      liste.push(etape(lib.nom, reps ? (cote ? 70 : 45) : secondes * (cote ? 2 : 1),
        { id: lib.id, base, tour: t, reps, objectif, manuel: !!reps }));
      liste.push(etape("Repos", 30));
    });
    if (t < tours) liste.push(etape("Pause entre les tours", 45));
  }
  return liste;
}

function exercices(type, cfg, o) {
  const n = NIVEAUX[cfg.niveau];
  const { facteur, leger, remplacements = {} } = o;
  const min = m => Math.max(10, Math.round(m)) * 60;
  const repeter = (fois, liste) => Array.from({ length: fois }, (_, i) =>
    liste.map(e => etape(`${e.nom} (${i + 1}/${fois})`, e.duree))).flat();
  const tours = leger ? Math.max(1, n.tours - 1) : n.tours;

  switch (type) {
    case "endurance": return [etape(o.trail ? "Footing vallonné, montées en marche active" : "Course facile", min(n.endurance * facteur))];
    case "enchainement": return [etape("Footing trail très facile, marche dans les montées", min(o.longue * 0.5)),
      ...circuit(["planche", "planche_laterale"], 1, cfg, facteur, remplacements)];
    case "cotes": return [etape("Échauffement", 900),
      ...repeter(Math.min(10, Math.max(4, Math.round(n.reps * facteur))), [etape(Number(cfg.denivele)>0 ? "Montée sur pente régulière (300 m à 2 km) : puissance régulière, marche active si nécessaire" : "Montée sur pente régulière (300 m à 2 km), effort contrôlé", 90), etape("Descente progressive, relâchée et contrôlée; pas d’accélération tant que la technique n’est pas stable", 120)]),
      etape("Retour au calme", 600)];
    case "sortie_longue": {
      const total = min(o.longue);
      if (o.trail) return [etape("Sortie longue trail : terrain vallonné, marche dans les montées", total)];
      if (o.finCourse && total > 1800) return [etape("Course longue à intensité facile", total - 900),
        etape("Retour au calme", 900)];
      return [etape("Course longue à intensité facile", total)];
    }
    case "fractionne":
      return [etape("Échauffement", 600),
        ...repeter(Math.min(10, Math.max(3, Math.round(n.reps * facteur))), [etape(o.trail ? "Montée dynamique" : "Effort rapide et contrôlé", 60), etape("Récupération", 120)]),
        etape("Retour au calme", 600)];
    case "seuil":
      return [etape("Échauffement", 600),
        etape(o.trail ? "Puissance régulière en terrain vallonné" : "Effort soutenu et contrôlé", min((cfg.niveau === "avance" ? 20 : 15) * facteur)),
        etape("Retour au calme", 600)];
    case "renfo":
    case "pliometrie": {
      const sauts = type === "pliometrie" ? repeter(2, [etape("Box jumps : 6 répétitions", 45), etape("Repos", 75)]) : [];
      const corde = cfg.materiel.includes("corde")
        ? [etape("Corde à sauter", 120, { id: "corde", base: "corde", tour: 1, objectif: "120 s", manuel: false })]
        : [];
      return [etape("Échauffement articulaire et cardio", 300), ...corde, ...sauts,
        ...circuit(o.trail ? [...SCHEMA_RENFO[cfg.niveau], "descente_lente"] : SCHEMA_RENFO[cfg.niveau], type === "pliometrie" ? Math.max(1, tours - 1) : tours, cfg, facteur, remplacements)];
    }
    case "gainage":
      return [etape("Échauffement", 180), ...circuit(GAINAGE_SCHEMA, leger ? 1 : 2, cfg, facteur, remplacements)];
    case "velo": return [etape("Échauffement progressif", 300), etape("Pédalage souple", min((leger ? 15 : 25) * facteur)), etape("Retour au calme", 300)];
    case "rameur": return [etape("Échauffement léger", 300), ...repeter(leger ? 2 : 4, [etape("Rythme régulier", 180), etape("Récupération active", 120)]), etape("Retour au calme", 180)];
    case "corde": return [etape("Échauffement sautillements", 120), ...repeter(leger ? 4 : 6, [etape("Sauts", 30), etape("Repos", 30)]), etape("Retour au calme", 120)];
    case "natation": return leger
      ? [etape("Échauffement nage facile", 300), etape("Technique : éducatifs souples", 480), etape("Séries faciles : 4 × 2 min", 480), etape("Repos entre les séries", 240), etape("Retour au calme", 180)]
      : [etape("Échauffement nage facile", 600), etape("Technique : éducatifs (rattrapé, respiration, jambes)", 600),
        ...repeter(4, [etape("Série endurance soutenue", 240), etape("Repos / nage très lente", 60)]), etape("Retour au calme", 300)];
    case "badminton": return leger
      ? [etape("Échauffement et mobilité", 600), etape("Jeu tranquille, charge réduite", 8400)]
      : [etape("Échauffement et mobilité", 600), etape("Déplacements au filet", 1800), etape("Matchs ou entraînement", 6600)];
    default: return [];
  }
}

// ===== AJUSTEMENT SELON LE RESSENTI (3 dernières séances notées) =====
function ajustement(journal) {
  journal = journal && typeof journal === "object" && !Array.isArray(journal) ? journal : {};
  const notes = Object.keys(journal).filter(k => journal[k] && journal[k].fait && journal[k].ressenti)
    .sort().slice(-3).map(k => journal[k].ressenti);
  if (notes.filter(n => n === "dur").length >= 2) return 0.85;
  if (notes.length === 3 && notes.every(n => n === "facile")) return 1.05;
  return 1;
}

// Les champs type=date fournissent YYYY-MM-DD sans fuseau horaire. Construire
// la date avec les composants locaux (jamais new Date("YYYY-MM-DD"), interprété UTC).
function dateLocaleISO(valeur) {
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valeur||""));
  if(!m)return null;
  const annee=Number(m[1]),mois=Number(m[2]),jour=Number(m[3]);
  const d=new Date(annee,mois-1,jour,12,0,0,0);
  return d.getFullYear()===annee&&d.getMonth()===mois-1&&d.getDate()===jour?d:null;
}
// Dates et options de tournoi : date réelle valide, dans la semaine lundi-dimanche et le bon jour.
function validerChoixTournoi(jour, choix) { return ["samedi","dimanche"].includes(jour) && [jour==="samedi"?"simple":"double","forfait"].includes(choix); }
function validerDateTournoi(valeur, jour, lundi) {
  if(!["samedi","dimanche"].includes(jour))return false;
  const d=dateLocaleISO(valeur),debut=dateLocaleISO(String(lundi||"").slice(0,10));
  if(!d||!debut)return false;
  const jourAttendu=jour==="samedi"?6:0;
  if(d.getDay()!==jourAttendu)return false;
  return ecrireDate(lundiDe(d))===ecrireDate(debut);
}
function dateTournoiDefaut(lundi, jour) { return ecrireDate(ajouterJours(lireDate(lundi),jour==="samedi"?5:6)); }
// Repères indicatifs par bandes de pourcentage de FC max (arrondis au bpm).
function validerFCMax(v) { const n=Number(v); return Number.isInteger(n)&&n>=80&&n<=240?n:null; }
function zonesFCMax(fc) { const n=validerFCMax(fc); if(!n)return []; return [
  {nom:"Très facile",pourcentage:"50–60 %",minBpm:Math.round(n*.50),maxBpm:Math.round(n*.60)},
  {nom:"Facile",pourcentage:"60–70 %",minBpm:Math.round(n*.60),maxBpm:Math.round(n*.70)},
  {nom:"Modérée",pourcentage:"70–80 %",minBpm:Math.round(n*.70),maxBpm:Math.round(n*.80)},
  {nom:"Soutenue",pourcentage:"80–90 %",minBpm:Math.round(n*.80),maxBpm:Math.round(n*.90)},
  {nom:"Très soutenue",pourcentage:"90–100 %",minBpm:Math.round(n*.90),maxBpm:n}
]; }

// Annulation d’un tournoi : même transformation pour le réglage hebdomadaire et la carte Aujourd’hui.
function sansTournoi(choix={}, jour) {
  if (!choix || typeof choix !== "object" || !["samedi", "dimanche"].includes(jour)) return choix;
  const dates = { ...(choix.dates || {}) };
  delete dates[jour];
  return { ...choix, [jour]: "forfait", dates };
}

// Tournois : remplacement explicite des séances prévues, durée par défaut éditable.
function dureeTournoiMinutes(valeur) { const n=Number(valeur); return Number.isInteger(n)&&n>=15&&n<=600?n:150; }
function appliquerTournois(plan, choixSem={}) {
  const result=plan;
  for(const semaine of result||[]){
    const cle=ecrireDate(semaine.date), choix=choixSem?.[cle]; if(!choix||typeof choix!=="object")continue;
    for(const [jour,idx,format] of [["samedi",5,"simple"],["dimanche",6,"double"]]){
      if(choix[jour]!==format)continue;
      const date=validerDateTournoi(choix.dates?.[jour],jour,cle)?choix.dates[jour]:dateTournoiDefaut(cle,jour);
      const j=semaine.jours?.find(x=>ecrireDate(x.date)===date) || semaine.jours?.[idx]; if(!j)continue;
      const type=jour==="samedi"?"tournoi_simple":"tournoi_double";
      const label=format==="simple"?"Tournoi de badminton en simple":"Tournoi de badminton en double";
      const duree=dureeTournoiMinutes(choix.durees?.[jour]); j.type=type;
      j.exos=[etape(label,duree*60)]; j.dplus=0; j.tournoi=true; j.dureeTournoi=duree;
      j.cle=`${ecrireDate(j.date)}|${j.type}`;
    }
  }
  return result;
}
function compterIntensesSur7Jours(plan, dateCible, choixSem={}) {
  const cible=String(dateCible).slice(0,10), fin=lireDate(cible), debut=ajouterJours(fin,-6);
  const jours=(plan||[]).flatMap(s=>s.jours||[]);
  let compte=0;
  for(let n=0;n<7;n++){const d=ecrireDate(ajouterJours(debut,n));const j=jours.find(x=>ecrireDate(x.date)===d);if(!j)continue;
    const lundi=ecrireDate(ajouterJours(lireDate(d),-((lireDate(d).getDay()+6)%7))),o=choixSem?.[lundi]||{};
    const index=(lireDate(d).getDay()+6)%7, jour=index===5?"samedi":index===6?"dimanche":null, format=jour==="samedi"?"simple":"double", tournoi=jour&&o[jour]===format&&validerDateTournoi(o.dates?.[jour]||dateTournoiDefaut(lundi,jour),jour,lundi)?format:null;
    const type=tournoi? (tournoi==="simple"?"tournoi_simple":"tournoi_double"):j.type;
    if(INTENSES.includes(type)||["sortie_longue","enchainement","pliometrie","corde"].includes(type))compte++;
  }
  return compte;
}
function tournoiDepasseLimite(plan,date,choixSem={}) { return compterIntensesSur7Jours(plan,date,choixSem)>2; }
function autoriserTournoi(plan,date,choixSem,confirmer=()=>false) { return !tournoiDepasseLimite(plan,date,choixSem)||confirmer(); }

// ===== GÉNÉRATION DU PLAN =====
// Les enregistrements sont conservés au format historique {date, zone, intensite, note}.
function douleurSignaleePourJour(douleurs, date) {
  return Object.values(douleurs && typeof douleurs === "object" ? douleurs : {}).some(liste => Array.isArray(liste) && liste.some(entree => entree && entree.date === date));
}
function douleurConsecutive(douleurs, date) {
  const precedent = ecrireDate(ajouterJours(lireDate(date), -1));
  return douleurSignaleePourJour(douleurs, date) && douleurSignaleePourJour(douleurs, precedent);
}

function hiitJoursEligibles(semaine, historique = []) {
  const semaines = Array.isArray(semaine) ? semaine : [semaine];
  const dates = (Array.isArray(historique) ? historique : []).map(x => String(x.date || "").slice(0, 10));
  const intense = new Set([...INTENSES, "sortie_longue", "enchainement", "pliometrie", "corde"]);
  const typeParDate = new Map();
  semaines.forEach(s => (s?.jours || []).forEach(j => { if (j?.date) typeParDate.set(ecrireDate(j.date), j.type); }));
  return semaines.map(s => (s?.jours || []).map(j => {
    if (!j || ["repos", "sortie_longue"].includes(j.type) || intense.has(j.type)) return false;
    const d = ecrireDate(j.date);
    if (dates.some(x => /^\d{4}-\d{2}-\d{2}$/.test(x) && Math.abs(ecartJours(lireDate(x), lireDate(d))) <= 1)) return false;
    const voisin = [-1, 1].map(delta => ecrireDate(ajouterJours(lireDate(d), delta)));
    if (voisin.some(x => intense.has(typeParDate.get(x)))) return false;
    if ([...intense].some(type => typeParDate.get(d) === type)) return false;
    return true;
  }));
}

// Fréquence explicitement choisie : auto conserve exactement la trame historique.
// Les sorties ajoutées remplacent une activité secondaire/repos (hors repos demandé),
// et leur durée est redistribuée ensuite à volume de course estimé constant.
function ajusterFrequenceCourse(types, frequence = "auto", repos = 4, fixes = {}) {
  const resultat = [...types];
  if (!["2", "3", "4", 2, 3, 4].includes(frequence)) return resultat;
  const cible = Number(frequence), bloque = new Set(Object.keys(fixes || {}).map(Number));
  const course = t => TYPES_COURSE.includes(t);
  let indices = resultat.map((t, i) => course(t) ? i : -1).filter(i => i >= 0);
  // Pour la cible 4, éviter deux sorties rapprochées en semaine : on décale une
  // endurance non verrouillée du mercredi vers le jeudi si l’intensité est mardi.
  if (cible === 4 && resultat[1] && course(resultat[1]) && resultat[2] && course(resultat[2]) && !bloque.has(2) && resultat[3] !== "sortie_longue" && !course(resultat[3]) && resultat[3] !== "repos") {
    resultat[2] = "gainage"; resultat[3] = "endurance";
    indices = resultat.map((t, i) => course(t) ? i : -1).filter(i => i >= 0);
  }
  while (indices.length > cible) {
    const i = [...indices].reverse().find(k => !bloque.has(k) && ["fractionne", "seuil", "cotes"].includes(resultat[k]))
      ?? [...indices].reverse().find(k => !bloque.has(k) && resultat[k] !== "sortie_longue");
    if (i === undefined) break;
    resultat[i] = "gainage";
    indices = resultat.map((t, k) => course(t) ? k : -1).filter(k => k >= 0);
  }
  const remplaçables = new Set(["repos", "gainage", "renfo", "velo", "rameur"]);
  const ordre = [5, 0, 2, 4, 1, 3, 6];
  while (indices.length < cible) {
    // Une sortie ajoutée ne doit pas être collée à une autre sortie. Le lundi est
    // écarté car la séance du dimanche précédent peut ne pas être dans cette semaine.
    // Si aucun créneau prudent n’existe, la fréquence reste inférieure à la demande;
    // l’UI l’indique au lieu de forcer deux jours de course consécutifs.
    let i = ordre.find(k => {
      if (k === 0 || k === Number(repos) || bloque.has(k) || !remplaçables.has(resultat[k])) return false;
      const voisinCourse = [k - 1, k + 1].some(v => v >= 0 && v < 7 && course(resultat[v]));
      // Le samedi peut accueillir un footing facile avant la longue dominicale,
      // seulement comme quatrième sortie et en absence de verrouillage.
      const footingVeilleLongue = cible === 4 && k === 5 && resultat[6] === "sortie_longue";
      return footingVeilleLongue ? true : !voisinCourse;
    });
    // Si la fréquence 4 reste inaccessible, un jour de repos configuré peut
    // devenir un footing facile, uniquement si aucun voisin n'est une sortie.
    // Les séances consignées/verrouillées et la longue du dimanche restent intactes.
    if (i === undefined && cible === 4) i = ordre.find(k => k !== 0 && k !== 6 && k !== Number(repos) && !bloque.has(k) && resultat[k] === "repos" && ![k - 1, k + 1].some(v => v >= 0 && v < 7 && course(resultat[v])));
    if (i === undefined) break;
    resultat[i] = "endurance";
    indices.push(i);
  }
  return resultat;
}
const TYPES_COURSE = ["endurance", "fractionne", "seuil", "sortie_longue", "cotes", "enchainement", "course"];


// Repères de charge trail calculés par position dans le cycle (sans dates codées en dur).
// Ces réglages ne s’appliquent qu’aux objectifs trail >= 50 km.
function progressionTrail(semaine, total, cfg) {
  // Profil de charge de référence, indexé par position dans le cycle (pas par date).
  // Il alterne charge / récupération, construit une pointe et réduit progressivement avant l’épreuve.
  const reference = [
    [180,100,500], [195,120,650], [210,135,800], [180,105,600],
    [225,150,950], [240,165,1100], [255,180,1250], [210,135,850],
    [285,200,1450], [170,145,950], [140,110,650], [60,0,0]
  ];
  const pos = total <= 1 ? 11 : (semaine - 1) * 11 / (total - 1);
  const lo = Math.floor(pos), hi = Math.min(11, lo + 1), f = pos - lo;
  const valeur = k => reference[lo][k] + (reference[hi][k] - reference[lo][k]) * f;
  const recovery = ["fatigue","sommeil","courbatures"].includes(cfg.trailRecovery);
  const recoveryScale = recovery && semaine === 1 ? 0.8 : 1;
  const weeklyMinutes = Math.round(valeur(0) * recoveryScale / 5) * 5;
  const maxLong = Math.max(60, Number(cfg.trailMaxLongMinutes) || 240);
  const longMinutes = Math.min(maxLong, Math.round(valeur(1) * recoveryScale / 5) * 5);
  const saisieDplus = Number(cfg.denivele) || 0;
  const scaleDplus = saisieDplus > 0 ? Math.min(1.5, saisieDplus / 2800) : 0;
  const dplus = Math.round(valeur(2) * scaleDplus * recoveryScale / 50) * 50;
  const weekdayCap = Math.max(30, Math.min(90, Number(cfg.trailWeekdayCapMinutes) || 60));
  return { weeklyMinutes: Math.min(weeklyMinutes, longMinutes + weekdayCap * 3), longMinutes, dplus, weekdayCap, deload: semaine === 4 || semaine === 8 || (recovery && semaine === 1) };
}

function genererPlan(cfg, journal = {}, aujourdhui = new Date(), badSem = {}, natSem = {}, natJoursSem = {}, hiitSem = {}, hiitJoursSem = {}, hiitHistorique = [], hiitProposalOnly = false, seancesPreservees = {}, douleurs = {}, tournoisSem = {}) {
  if (!cfg || !NIVEAUX[cfg.niveau]) throw new Error("Niveau de plan inconnu.");
  const materiel = Array.isArray(cfg.materiel) ? cfg.materiel : [];
  cfg = { semaines: 8, badminton: "aucun", natation: 0, hiit: 0, hiitActive: null, repos: 4, distance: "", course: "", denivele: 0, raceType: "route", goalDistanceKm: 0, echanges: [], ...cfg, materiel };
  cfg = { trailBaseMinutes: 180, trailPeakMinutes: 285, trailBaseLongMinutes: 105, trailMaxLongMinutes: 240, trailBaseDplus: 400, trailPeakDplus: 1300, trailWeekdayCapMinutes: 60, ...cfg };
  const obj = objectifPour(cfg);
  if (obj) { cfg.goalDistanceKm = obj.km; cfg.raceType = obj.trail ? "trail" : "route"; }
  cfg.denivele = Math.max(0, Math.min(30000, Number(cfg.denivele) || 0));
  if (obj?.trail) cfg.denivele = Math.min(cfg.denivele, obj.km * 150);
  const debut = cfg.debut ? lireDate(cfg.debut) : lundiDe(aujourdhui);
  const course = cfg.course ? lireDate(cfg.course) : null;
  const n = NIVEAUX[cfg.niveau];
  const ajuste = ajustement(journal);
  const ajd = ecrireDate(aujourdhui);
  const plan = [];
  const typesValides = new Set(Object.keys(TYPES));
  const verrouillees = new Map();
  Object.entries(seancesPreservees || {}).forEach(([date, seance]) => {
    const journalDate = Object.entries(journal || {}).filter(([k]) => k.startsWith(`${date}|`)).map(([, v]) => v);
    const conservee = journalDate.some(v => v && (v.fait === true || Object.keys(v).some(k => !["fait", "manquee"].includes(k) && v[k] != null && v[k] !== "" && v[k] !== false)));
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && seance && typesValides.has(seance.type) && conservee) verrouillees.set(date, seance);
  });
  // Récupère le type de séance d’origine depuis les entrées de journal (date|type),
  // même si l’ancien planning n’est plus en mémoire.
  Object.entries(journal || {}).forEach(([cle, data]) => {
    const [date, type] = cle.split("|");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !typesValides.has(type) || !data || typeof data !== "object") return;
    const aDesSaisies = Object.keys(data).some(k => !["fait", "manquee"].includes(k) && data[k] != null && data[k] !== "" && data[k] !== false);
    if (data.fait === true || aDesSaisies) {
      if (!verrouillees.has(date)) verrouillees.set(date, { type, cle, exos: null, dplus: 0 });
    }
  });
  let montee = 0;
  let longue = obj ? obj.longue[cfg.niveau][0] : n.longue;
  const longueMax = obj ? obj.longue[cfg.niveau][1] : n.longue * 1.4;

  // Ancrage prudent sur la plus longue sortie consignée; les anciennes cases ultra ne pilotent plus le plan.
  const recentLongMinutes = Object.entries(journal || {}).reduce((m, [key, v]) => {
    const date = String(v?.date || key.slice(0, 10)).slice(0, 10);
    const minutes = Number(v?.dureeReelleMinutes);
    return key.split("|")[1] === "sortie_longue" && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(minutes) && minutes > 0 && ecartJours(lireDate(date), aujourdhui) >= 0 && ecartJours(lireDate(date), aujourdhui) <= 42 ? Math.max(m, minutes) : m;
  }, 0);
  // Ancrage à la sortie réellement tolérée, pas au départ théorique souvent trop élevé
  // pour un coureur dont le journal récent est modeste. Hausse initiale plafonnée à 10 %.
  if (recentLongMinutes) longue = Math.min(longueMax, Math.max(longue, Math.round(recentLongMinutes * 1.1)));
  for (let s = 1; s <= cfg.semaines; s++) {
    const lundi = ajouterJours(debut, (s - 1) * 7);
    const semainesAffutage = obj?.trail ? (obj.effortKm >= 60 ? 3 : 2) : obj && obj.km >= 40 ? 3 : obj && obj.km >= 18 ? 2 : 1;
    const resteAvantCourse = cfg.semaines - s;
    const affutage = course !== null && resteAvantCourse < semainesAffutage;
    const allege = !affutage && s % 4 === 0;
    let facteur = Math.min(1.4, 1 + 0.08 * montee);
    let longueSemaine = longue;
    if (affutage) {
      // Road races taper over 2 (half) or 3 (marathon) weeks with progressive reduction.
      // Keep the existing trail reduction unchanged; other road distances retain the prior one-week taper.
      const reduction = obj?.trail ? 0.7 : semainesAffutage === 1 ? 0.7 : 1 - (semainesAffutage - resteAvantCourse) * 0.15;
      facteur *= reduction; longueSemaine *= reduction;
    } else if (allege) { facteur *= 0.7; longueSemaine *= 0.7; }
    else { montee++; longue = Math.min(longueMax, longue * 1.1); }

    // Chaque semaine dépend exclusivement de son choix explicite; à défaut, aucun badminton.
    const cleBadminton = ecrireDate(lundi);
    const choixValide = ["aucun", "mardi", "jeudi", "deux"].includes(badSem[cleBadminton]);
    const badmintonChoisi = choixValide ? badSem[cleBadminton] : "aucun";
    const badmintonPlanifie = badmintonChoisi;
    const natation = cfg.natationActive === false ? 0 : Number.isInteger(Number(natSem[ecrireDate(lundi)])) ? Math.max(0, Math.min(6, Number(natSem[ecrireDate(lundi)]))) : Math.max(0, Math.min(6, Number(cfg.natation) || 0));
    const semaineKey = ecrireDate(lundi);
    const fixesSemaine = {};
    for (let i = 0; i < 7; i++) { const date = ecrireDate(ajouterJours(lundi, i)), seance = verrouillees.get(date); if (seance && (journal[seance.cle || `${date}|${seance.type}`]?.fait === true || Object.entries(journal || {}).some(([k,v]) => k.startsWith(`${date}|`) && v && Object.keys(v).some(x => !["fait", "manquee"].includes(x) && v[x] != null && v[x] !== "" && v[x] !== false)))) fixesSemaine[i] = seance.type; }
    const typesBase = planSemaine({ ...cfg, badminton: badmintonChoisi }, s, allege, affutage, natation, fixesSemaine);
    const types = ajusterFrequenceCourse(typesBase, cfg.frequenceCourse || "auto", Number(cfg.repos), fixesSemaine);
    const kmJournal = hebdoRecentKm(journal, lundi);

    const hiitActive=cfg.hiitActive===true||(cfg.hiitActive==null&&(Number(cfg.hiit)>0||Object.values(hiitSem||{}).some(Number)||Object.keys(hiitJoursSem||{}).length>0));
    const hiitKey=ecrireDate(lundi), explicit=hiitActive&&Object.prototype.hasOwnProperty.call(hiitJoursSem||{},hiitKey)?(Array.isArray(hiitJoursSem[hiitKey])?hiitJoursSem[hiitKey]:[]):null;
    const requested=hiitActive?Math.max(0,Math.min(2,Number(hiitSem[hiitKey]??cfg.hiit)||0)):0;
    const hist=[...(Array.isArray(hiitHistorique)?hiitHistorique:[]),...Object.entries(journal||{}).filter(([,v])=>v?.sportLibre==="hiit").map(([k,v])=>({date:v.date||k.split("|")[1]}))];
    const hiitWeekStart=ecrireDate(lundi), hiitWeekEnd=ecrireDate(ajouterJours(lundi,6));
    const loggedThisWeek=hist.filter(x=>{const d=String(x.date||"").slice(0,10);return d>=hiitWeekStart&&d<=hiitWeekEnd;}).length;
    const eligible=hiitJoursEligibles([{jours:types.map((type,i)=>({type,date:ajouterJours(lundi,i)}))}],hist)[0].map((ok,i)=>ok&&!fixesSemaine[i]);
    const capacity=Math.max(0,2-loggedThisWeek);
    const hiitDays=Object.keys(fixesSemaine).map(Number).filter(i=>types[i]==="hiit");
    const objectifHiit=Math.min(Math.max(hiitDays.length,requested),hiitDays.length+capacity);
    if(explicit!==null){for(const i of explicit){if(hiitDays.length>=objectifHiit)break;if(eligible[i]&&!hiitDays.some(j=>Math.abs(j-i)<=1))hiitDays.push(i);}}
    // L’interface v45 utilise le mode propositions : aucune journée n’est réservée
    // tant que l’utilisateur n’a pas validé. Les appels historiques gardent leur comportement.
    if(!hiitProposalOnly&&explicit===null){for(const i of [1,3,5,0,2,4]){if(hiitDays.length>=objectifHiit)break;if(eligible[i]&&!hiitDays.some(j=>Math.abs(i-j)<=1))hiitDays.push(i);}}
    hiitDays.sort((a,b)=>a-b).forEach(i=>{if(eligible[i])types[i]="hiit";});
    // Séances déplacées par l'utilisateur
    (cfg.echanges || []).forEach(([a, b]) => {
      const i = ecartJours(lundi, lireDate(a)), k = ecartJours(lundi, lireDate(b));
      if (i >= 0 && i < 7 && k >= 0 && k < 7 && !fixesSemaine[i] && !fixesSemaine[k]) [types[i], types[k]] = [types[k], types[i]];
    });
    const natJoursExplicites = cfg.natationActive === false ? null : Object.prototype.hasOwnProperty.call(natJoursSem || {}, ecrireDate(lundi))
      ? (Array.isArray(natJoursSem[ecrireDate(lundi)]) ? [...new Set(natJoursSem[ecrireDate(lundi)].filter(i => Number.isInteger(i) && i >= 0 && i <= 6))] : [])
      : null;

    let jours = types.map((prevu, i) => {
      const date = ajouterJours(lundi, i);
      const reste = course ? ecartJours(date, course) : null;
      let type = fixesSemaine[i] ? prevu : (natJoursExplicites === null ? prevu : (natJoursExplicites.includes(i) ? "natation" : (prevu === "natation" ? "repos" : prevu)));
      if(explicit!==null && !fixesSemaine[i]) type=hiitDays.includes(i)?"hiit":(type==="hiit"?"repos":type);
      const dateKey = ecrireDate(date);
      const douleur = douleurSignaleePourJour(douleurs, dateKey);
      const manqueRecent = Object.entries(journal || {}).some(([key, v]) => {
        if (!v?.manquee || v.fait || !TYPES_COURSE.includes(key.split("|")[1])) return false;
        const d = String(v.date || key.slice(0,10)).slice(0,10);
        const delta = ecartJours(lireDate(d), lireDate(dateKey));
        return d < dateKey && delta >= 0 && delta <= 14;
      });
      const douleurAdapter = douleur && dateKey >= ajd && !fixesSemaine[i];
      const douleurRepetee = douleurConsecutive(douleurs, dateKey) || (douleur && douleurSignaleePourJour(douleurs, ecrireDate(ajouterJours(date, 1))));
      if (douleurAdapter && ["fractionne", "seuil", "cotes"].includes(type)) type = "endurance";
      let leger = allege || douleurAdapter, special = false;
      if (course && !fixesSemaine[i] && !(natJoursExplicites && natJoursExplicites.includes(i))) {
        if (reste === 0) type = "course";
        else if (reste < 0 || reste === 1) type = "repos";
        else if (reste <= 6) {
          leger = special = true;
          if (obj?.trail && type === "sortie_longue" && new Date(date).getDay() === 0 && reste > 2) { /* longue d’affûtage déjà réduite par le profil trail */ }
          else if (["fractionne", "seuil", "sortie_longue", "cotes", "enchainement"].includes(type)) type = "endurance";
          else if (["renfo", "pliometrie", "corde", "rameur", "natation"].includes(type)) type = "gainage";
          if (type === "badminton" && reste < 3) type = "repos";
        }
      }
      const cle = `${dateKey}|${type}`;
      const seanceVerrouillee = fixesSemaine[i] ? verrouillees.get(dateKey) : null;
      // Le ressenti n'ajuste que les séances à venir
      const a = ecrireDate(date) > ajd && !journal[cle]?.fait && !douleurAdapter ? ajuste : 1;
      const reductionDouleur = douleurAdapter ? (douleurRepetee ? 0.5 : 0.7) : 1;
      const adaptationManquee = manqueRecent && dateKey >= ajd && !fixesSemaine[i] ? 0.85 : 1;
      const exos = exercices(type, cfg, {
        facteur: Math.min(1, (special ? 0.6 : facteur) * a * reductionDouleur * adaptationManquee), leger: leger || a < 1 || douleurAdapter, longue: Math.min(longueSemaine * a * reductionDouleur * adaptationManquee, longueSemaine), trail: obj?.trail,
        finCourse: obj && !obj.trail && cfg.niveau !== "debutant" && !leger && !affutage && s % 2 === 1,
        remplacements: journal[cle]?.remplacements
      });
      // Repère de dénivelé : monte avec la durée, jusqu'à 40 % de celui de la course
      const dplus = obj?.trail && type === "sortie_longue" && obj.denivele > 0
        ? Math.round(obj.denivele * 0.4 * Math.min(1, (longueSemaine * a) / (longueMax || 1)) / 50) * 50 : 0;
      if (type === "sortie_longue" && exos.length && (obj?.km >= 21 || (obj?.trail && obj.denivele > 0))) exos[0].nom += obj?.trail ? ". Marche active en montée, descente contrôlée et puissance en côte; ravitaillement à tester sur les efforts longs (commencer vers 30 g glucides/h, adapter à la tolérance)." : ". Pour les efforts longs, teste progressivement le ravitaillement (environ 30 g glucides/h au départ, selon tolérance).";
      const original = seanceVerrouillee?.exos ? seanceVerrouillee : null;
      return { jour: JOURS[i], date, cle: original?.cle || cle, type: original?.type || type, seanceVerrouillee: !!fixesSemaine[i], exos: douleurAdapter ? exos : (original?.exos || exos), dplus: original?.dplus ?? dplus, dplusHeuristique: !!(obj?.trail && obj.denivele > 0 && type === "sortie_longue"), douleurSignalee: douleur, douleurAdapter, douleurRepetee, adaptationManquee };
    });
    const coursesBase = typesBase.map((type, i) => TYPES_COURSE.includes(type) ? i : -1).filter(i => i >= 0);
    const coursesAjoutees = types.map((type, i) => TYPES_COURSE.includes(type) && !coursesBase.includes(i) ? i : -1).filter(i => i >= 0);
    if (coursesAjoutees.length) {
      // Les séances déjà consignées/verrouillées gardent leur durée exacte.
      // Seules les sorties libres sont proportionnellement redistribuées.
      const minutesBase = coursesBase.filter(i => !jours[i].seanceVerrouillee).reduce((total, i) => total + jours[i].exos.reduce((t, e) => t + Math.max(0, Number(e.duree) || 0), 0), 0);
      const minutesAjoutees = coursesAjoutees.filter(i => !jours[i].seanceVerrouillee).reduce((total, i) => total + jours[i].exos.reduce((t, e) => t + Math.max(0, Number(e.duree) || 0), 0), 0);
      const ratio = minutesBase > 0 && minutesAjoutees > 0 ? minutesBase / (minutesBase + minutesAjoutees) : 1;
      jours = jours.map(j => TYPES_COURSE.includes(j.type) && !j.seanceVerrouillee && true ? { ...j, exos: j.exos.map(e => ({ ...e, duree: Math.floor((Number(e.duree) || 0) * ratio / 60) * 60 })) } : j);
    }
    const trailCharge = obj?.trail && obj.km >= 50 ? progressionTrail(s, cfg.semaines, cfg) : null;
    if (trailCharge) {
      // Back-to-back modeste sur certaines semaines chargées : un footing facile du samedi devient un enchaînement facile, sans ajouter de durée.
      if (obj?.trail && cfg.niveau !== "debutant" && !allege && !affutage && s % 2 === 1 && jours[5] && !jours[5].seanceVerrouillee && jours[5].type === "endurance") jours[5].type = "enchainement";
      if (cfg.badminton === "deux") jours.forEach(j => { if (["cotes","seuil","fractionne"].includes(j.type) && !j.seanceVerrouillee) { j.type = "endurance"; j.exos = [etape("Course facile, allure conversationnelle; badminton compte comme séance intense", j.exos.reduce((a,e)=>a+(Number(e.duree)||0),0))]; } });
      const longues = jours.filter(j => j.type === "sortie_longue");
      const longueJour = longues.find(j => new Date(j.date).getDay() === 0) || longues[0];
      const candidates = jours.filter(j => TYPES_COURSE.includes(j.type) && !j.seanceVerrouillee && j.type !== "course");
      const freeLong = longueJour && !longueJour.seanceVerrouillee ? longueJour : null;
      if (longueJour && longueJour.type === "sortie_longue") {
        if (freeLong) {
          longueJour.exos = [etape("Sortie longue trail : terrain technique si disponible, marche active en montée, descente progressive/contrôlée; tester progressivement gels/pâtes de fruits ou compote (repère de départ ~30 g glucides/h), boire régulièrement et adapter les apports salés à la chaleur, durée et tolérance", trailCharge.longMinutes * 60)];
          longueJour.dplus = trailCharge.dplus;
          longueJour.dplusHeuristique = true;
        }
      }
      const runFree = candidates.filter(j => j !== freeLong);
      const left = Math.max(0, trailCharge.weeklyMinutes - (freeLong ? trailCharge.longMinutes : 0));
      const sessions = runFree.length;
      if (sessions) {
        const durations = Array(sessions).fill(Math.floor(left / sessions));
        let rem = left - durations.reduce((a,b)=>a+b,0);
        durations.forEach((v,i) => { if (rem > 0) { durations[i]++; rem--; } });
        runFree.forEach((j,i) => {
          const mins = Math.max(0, Math.min(trailCharge.weekdayCap, durations[i]));
          const first = j.exos.find(e => Number(e.duree) > 0);
          if (first) j.exos = [{...first, nom: j.type === "cotes" ? "Échauffement, répétitions de côtes (300 m à 2 km) à effort contrôlé, descentes progressives; rester facile si badminton intense" : "Course facile vallonnée, marche active en montée; durée plafond configurable", duree: mins * 60}];
        });
      }
      if (longueJour && trailCharge.longMinutes === 0 && !longueJour.seanceVerrouillee) { longueJour.type = "repos"; longueJour.exos = []; longueJour.dplus = 0; }
      jours.forEach(j => { if (j.type === "repos") j.dplus = 0; });
    }
    plan.push({ numero: s, date: lundi, allege: allege, affutage, badmintonConseil: false, frequenceCourseDemandee: cfg.frequenceCourse || "auto", frequenceCourseObtenue: jours.filter(j => TYPES_COURSE.includes(j.type)).length, estCourse: jours.some(j => j.type === "course"), badminton: badmintonPlanifie, natation, natationDemandee: natJoursExplicites === null ? natation : natJoursExplicites.length, hiitJours: hiitDays, hiitDemandee: explicit===null?requested:explicit.length, hiitDisponibles:eligible.map((v,i)=>v?i:-1).filter(i=>i>=0), trailCharge, jours });
  }
  appliquerTournois(plan, tournoisSem);
  // Vérification finale de voisinage, notamment entre dimanche et lundi de deux semaines.
  const intensePourHIIT = new Set([...INTENSES, "sortie_longue", "enchainement", "pliometrie", "corde"]);
  const parDate = new Map();
  plan.forEach(s => s.jours.forEach((j, i) => parDate.set(ecrireDate(j.date), { semaine: s, jour: j, index: i })));
  plan.forEach(s => s.jours.forEach(j => {
    if (j.type !== "hiit" || j.seanceVerrouillee) return;
    const date = ecrireDate(j.date);
    const adjacent = [-1, 1].some(delta => {
      const voisin = ecrireDate(ajouterJours(lireDate(date), delta));
      return intensePourHIIT.has(parDate.get(voisin)?.jour.type);
    });
    if (!adjacent) return;
    j.type = "repos"; j.exos = []; j.dplus = 0;
    s.hiitJours = s.hiitJours.filter(i => i !== s.jours.indexOf(j));
    s.hiitDisponibles = s.hiitDisponibles.filter(i => i !== s.jours.indexOf(j));
  }));
  return plan;
}

// Dernière performance notée pour un exercice, avant une date donnée
function dernierePerf(journal, idExo, avant) {
  const cles = Object.keys(journal).filter(k => k.slice(0, 10) < avant).sort().reverse();
  for (const k of cles) {
    if (!journal[k] || typeof journal[k] !== "object") continue;
    const valeurs = Object.entries(journal[k].saisies || {})
      .filter(([c, v]) => c.startsWith(idExo + "#") && (v.reps || v.charge))
      .sort(([a], [b]) => a.localeCompare(b));
    if (valeurs.length) return { date: k.slice(0, 10), ...valeurs[valeurs.length - 1][1] };
  }
  return null;
}

if (typeof globalThis !== "undefined") Object.assign(globalThis, { validerDateTournoi, validerChoixTournoi, dateTournoiDefaut, validerFCMax, zonesFCMax, appliquerTournois, sansTournoi, dureeTournoiMinutes, compterIntensesSur7Jours, tournoiDepasseLimite, autoriserTournoi });

if (typeof module !== "undefined") module.exports = {
  TYPES, INTENSES, OBJECTIFS, NIVEAUX, TYPES_COURSE, objectifPour, hebdoRecentKm, progressionTrail,
  ajusterFrequenceCourse, calendrier, genererPlan, hiitJoursEligibles, planSemaine,
  ajustement, dernierePerf, ecrireDate, lireDate, ecartJours, snapshotLegacyPaces,
  ajouterJours, exercices, douleurSignaleePourJour, douleurConsecutive, validerDateTournoi, validerChoixTournoi, dateTournoiDefaut, validerFCMax, zonesFCMax, appliquerTournois, sansTournoi, dureeTournoiMinutes, compterIntensesSur7Jours, tournoiDepasseLimite, autoriserTournoi
};
