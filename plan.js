// ===== LOGIQUE D'ENTRAÎNEMENT (sans interface) =====
if (typeof require !== "undefined") Object.assign(globalThis, require("./exercices.js"));

const TYPES = {
  endurance:     { nom: "🏃 Endurance",          desc: "Allure facile, conversation possible. Alterne avec de la marche si besoin.", effort: "3-4/10" },
  fractionne:    { nom: "⚡ Fractionné",          desc: "Alternance rapide / récupération", effort: "8/10 sur les parties rapides" },
  seuil:         { nom: "🔥 Seuil",              desc: "Allure soutenue mais contrôlée", effort: "7/10" },
  sortie_longue: { nom: "🌲 Sortie longue",      desc: "Long effort à allure aisée", effort: "3-4/10" },
  renfo:         { nom: "💪 Renforcement",       desc: "Circuit complet, mouvements contrôlés", effort: "6-7/10" },
  pliometrie:    { nom: "📦 Renfo + pliométrie", desc: "Quelques sauts sur boîte, puis le circuit", effort: "7/10" },
  gainage:       { nom: "🧘 Gainage",            desc: "Gainage et stabilité", effort: "4-5/10" },
  rameur:        { nom: "🚣 Rameur",             desc: "Cardio souple", effort: "4-5/10" },
  velo:          { nom: "🚴 Vélo d'appartement", desc: "Cardio à faible impact", effort: "3-4/10" },
  corde:         { nom: "🪢 Corde à sauter",     desc: "Intervalles courts", effort: "5-6/10" },
  badminton:     { nom: "🏸 Badminton",          desc: "Match ou entraînement, échauffement inclus", effort: "compte comme une séance intense" },
  course:        { nom: "🎯 Jour de course",     desc: "C'est le grand jour, pars tranquillement !", effort: "" },
  repos:         { nom: "🛌 Repos",              desc: "Journée de récupération complète", effort: "" }
};
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const INTENSES = ["badminton", "fractionne", "seuil", "course"];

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
  "42.195": { km: 42.195, semaines: 16, longue: { debutant: [45, 135], intermediaire: [65, 150], avance: [80, 165] } }
};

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

// ===== ALLURES (estimation par la formule de Riegel) =====
function lireChrono(texte) {
  const p = String(texte).trim().split(/[:h']/).map(Number);
  if (p.length < 2 || p.length > 3 || p.some(x => !Number.isInteger(x) || x < 0) || p.slice(1).some(x => x > 59)) return null;
  return p.reduce((t, x) => t * 60 + x, 0);
}
function allures(distRef, texte, objectif) {
  const t = lireChrono(texte), d = Number(distRef);
  if (!t || !d || t / d < 150 || t / d > 720) return null;
  const temps = km => t * Math.pow(km / d, 1.06);
  const cinq = temps(5) / 5;
  const heure = d * Math.pow(3600 / t, 1 / 1.06);
  return {
    facile: [temps(10) / 10 * 1.2, temps(10) / 10 * 1.35],
    seuil: 3600 / heure,
    rapide: cinq,
    course: OBJECTIFS[objectif] ? temps(OBJECTIFS[objectif].km) / OBJECTIFS[objectif].km : null
  };
}
function formatAllure(s) {
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")} /km`;
}

// ===== RÉPARTITION D'UNE SEMAINE =====
function planSemaine(cfg, numero, allege) {
  const { niveau, badminton, repos, materiel } = cfg;
  const j = Array(7).fill(null);
  if (badminton === "mardi" || badminton === "deux") j[1] = "badminton";
  if (badminton === "jeudi" || badminton === "deux") j[3] = "badminton";
  j[repos] = "repos";
  j[6] = "sortie_longue";

  const placer = (preferences, type, condition = () => true) => {
    const i = preferences.find(i => !j[i] && condition(i));
    if (i !== undefined) j[i] = type;
    return i;
  };
  // Une seule séance de course intense, jamais à côté d'un jour de badminton.
  // Avec deux badmintons, l'intensité est déjà suffisante.
  if (niveau !== "debutant" && !allege && badminton !== "deux") {
    placer([1, 3, 2, 4], numero % 2 ? "fractionne" : "seuil",
      i => j[i - 1] !== "badminton" && j[i + 1] !== "badminton");
  }
  const force = placer(badminton === "aucun" ? [3, 2, 0, 4, 1] : [0, 2, 4, 3, 1, 5], "renfo");
  placer([2, 3, 1, 4, 0, 5], "endurance");
  placer([5, 0, 4, 2, 3, 1], "gainage");

  // Pliométrie seulement sur des jambes reposées, une semaine sur deux
  if (force !== undefined && niveau !== "debutant" && !allege && numero % 2 === 0 && materiel.includes("boite")) {
    const avant = j[(force + 6) % 7];
    if (![...INTENSES, "sortie_longue"].includes(avant) && j[force + 1] !== "sortie_longue") j[force] = "pliometrie";
  }
  // Cardio complémentaire sur les jours encore libres (un seul)
  const choix = ["velo", "rameur", "corde"].filter(t =>
    materiel.includes(t) && !(t === "corde" && (niveau === "debutant" || allege)));
  if (niveau !== "debutant" && choix.length) placer([5, 0, 4, 2, 3, 1], choix[(numero - 1) % choix.length]);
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
    case "endurance": return [etape("Course facile", min(n.endurance * facteur))];
    case "sortie_longue": {
      const total = min(o.longue);
      if (o.finCourse && total > 1800) return [etape("Course longue à allure aisée", total - 900),
        etape("Fin à l'allure de course", 600), etape("Retour au calme", 300)];
      return [etape("Course longue à allure aisée", total)];
    }
    case "fractionne":
      return [etape("Échauffement", 600),
        ...repeter(Math.min(10, Math.max(3, Math.round(n.reps * facteur))), [etape("Rapide", 60), etape("Récupération", 120)]),
        etape("Retour au calme", 600)];
    case "seuil":
      return [etape("Échauffement", 600),
        etape("Bloc à allure soutenue", min((cfg.niveau === "avance" ? 20 : 15) * facteur)),
        etape("Retour au calme", 600)];
    case "renfo":
    case "pliometrie": {
      const sauts = type === "pliometrie" ? repeter(2, [etape("Box jumps : 6 répétitions", 45), etape("Repos", 75)]) : [];
      return [etape("Échauffement articulaire et cardio", 300), ...sauts,
        ...circuit(SCHEMA_RENFO[cfg.niveau], type === "pliometrie" ? Math.max(1, tours - 1) : tours, cfg, facteur, remplacements),
        etape("Étirements", 240)];
    }
    case "gainage":
      return [etape("Échauffement", 180), ...circuit(GAINAGE_SCHEMA, leger ? 1 : 2, cfg, facteur, remplacements)];
    case "velo": return [etape("Échauffement progressif", 300), etape("Pédalage souple", min((leger ? 15 : 25) * facteur)), etape("Retour au calme", 300)];
    case "rameur": return [etape("Échauffement léger", 300), ...repeter(leger ? 2 : 4, [etape("Rythme régulier", 180), etape("Récupération active", 120)]), etape("Retour au calme", 180)];
    case "corde": return [etape("Échauffement sautillements", 120), ...repeter(leger ? 4 : 6, [etape("Sauts", 30), etape("Repos", 30)]), etape("Retour au calme", 120)];
    case "badminton": return leger
      ? [etape("Échauffement et mobilité", 600), etape("Jeu tranquille", 1800), etape("Étirements", 300)]
      : [etape("Échauffement et mobilité", 600), etape("Déplacements au filet", 900), etape("Matchs ou entraînement", 2100), etape("Étirements", 300)];
    default: return [];
  }
}

// ===== AJUSTEMENT SELON LE RESSENTI (3 dernières séances notées) =====
function ajustement(journal) {
  const notes = Object.keys(journal).filter(k => journal[k].fait && journal[k].ressenti)
    .sort().slice(-3).map(k => journal[k].ressenti);
  if (notes.filter(n => n === "dur").length >= 2) return 0.85;
  if (notes.length === 3 && notes.every(n => n === "facile")) return 1.05;
  return 1;
}

// ===== GÉNÉRATION DU PLAN =====
function genererPlan(cfg, journal = {}, aujourdhui = new Date()) {
  const debut = lireDate(cfg.debut);
  const course = cfg.course ? lireDate(cfg.course) : null;
  const obj = OBJECTIFS[cfg.distance];
  const n = NIVEAUX[cfg.niveau];
  const ajuste = ajustement(journal);
  const ajd = ecrireDate(aujourdhui);
  const plan = [];
  let montee = 0;
  let longue = obj ? obj.longue[cfg.niveau][0] : n.longue;
  const longueMax = obj ? obj.longue[cfg.niveau][1] : n.longue * 1.4;

  for (let s = 1; s <= cfg.semaines; s++) {
    const lundi = ajouterJours(debut, (s - 1) * 7);
    const affutage = course !== null && cfg.semaines - s <= 1;
    const allege = !affutage && s % 4 === 0;
    let facteur = Math.min(1.4, 1 + 0.08 * montee);
    let longueSemaine = longue;
    if (allege || affutage) { facteur *= 0.7; longueSemaine *= 0.7; }
    else { montee++; longue = Math.min(longueMax, longue * 1.1); }

    const types = planSemaine(cfg, s, allege);
    // Séances déplacées par l'utilisateur
    (cfg.echanges || []).forEach(([a, b]) => {
      const i = ecartJours(lundi, lireDate(a)), k = ecartJours(lundi, lireDate(b));
      if (i >= 0 && i < 7 && k >= 0 && k < 7) [types[i], types[k]] = [types[k], types[i]];
    });

    const jours = types.map((prevu, i) => {
      const date = ajouterJours(lundi, i);
      const reste = course ? ecartJours(date, course) : null;
      let type = prevu, leger = allege, special = false;
      if (course) {
        if (reste === 0) type = "course";
        else if (reste < 0 || reste === 1) type = "repos";
        else if (reste <= 6) {
          leger = special = true;
          if (["fractionne", "seuil", "sortie_longue"].includes(type)) type = "endurance";
          else if (["renfo", "pliometrie", "corde", "rameur"].includes(type)) type = "gainage";
          if (type === "badminton" && reste < 3) type = "repos";
        }
      }
      const cle = `${ecrireDate(date)}|${type}`;
      // Le ressenti n'ajuste que les séances à venir
      const a = ecrireDate(date) > ajd && !journal[cle]?.fait ? ajuste : 1;
      const exos = exercices(type, cfg, {
        facteur: (special ? 0.6 : facteur) * a, leger: leger || a < 1, longue: longueSemaine * a,
        finCourse: obj && cfg.niveau !== "debutant" && !leger && !affutage && s % 2 === 1,
        remplacements: journal[cle]?.remplacements
      });
      return { jour: JOURS[i], date, cle, type, exos };
    });
    plan.push({ numero: s, date: lundi, allege, affutage, estCourse: jours.some(j => j.type === "course"), jours });
  }
  return plan;
}

// Dernière performance notée pour un exercice, avant une date donnée
function dernierePerf(journal, idExo, avant) {
  const cles = Object.keys(journal).filter(k => k.slice(0, 10) < avant).sort().reverse();
  for (const k of cles) {
    const valeurs = Object.entries(journal[k].saisies || {})
      .filter(([c, v]) => c.startsWith(idExo + "#") && (v.reps || v.charge))
      .sort(([a], [b]) => a.localeCompare(b));
    if (valeurs.length) return { date: k.slice(0, 10), ...valeurs[valeurs.length - 1][1] };
  }
  return null;
}

if (typeof module !== "undefined") module.exports = {
  TYPES, INTENSES, OBJECTIFS, calendrier, genererPlan, planSemaine, allures, ajustement, dernierePerf, ecrireDate, lireDate, ecartJours
};
