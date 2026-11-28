// ===== CONSTANTES =====
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const INTENSES = ["fractionne", "seuil", "cotes", "pliometrie", "enchainement"];

const TYPES = {
  repos: { nom: "Repos", desc: "Journée de récupération. Étirements légers si besoin.", effort: "" },
  endurance: { nom: "Endurance fondamentale", desc: "Course facile, tu dois pouvoir parler.", effort: "Modéré (60-70%)" },
  fractionne: { nom: "Fractionné", desc: "Alternance de sprints et de récupération active.", effort: "Élevé (85-95%)" },
  seuil: { nom: "Seuil", desc: "Blocs soutenus pour améliorer la vitesse.", effort: "Soutenu (80-90%)" },
  cotes: { nom: "Côtes", desc: "Montées courtes et explosives.", effort: "Élevé" },
  sortie_longue: { nom: "Sortie longue", desc: "Le pilier de la semaine. Rythme régulier.", effort: "Modéré" },
  badminton: { nom: "Badminton", desc: "Sport de raquette. Cardio et agilité.", effort: "Variable" },
  renfo: { nom: "Renforcement musculaire", desc: "Circuit de renforcement complet.", effort: "Modéré" },
  gainage: { nom: "Gainage", desc: "Renforcement profond de la sangle abdominale.", effort: "Modéré" },
  pliometrie: { nom: "Pliométrie", desc: "Sauts et explosivité.", effort: "Élevé" },
  corde: { nom: "Corde à sauter", desc: "Cardio et coordination.", effort: "Modéré" },
  rameur: { nom: "Rameur", desc: "Cardio complet sans impact.", effort: "Modéré" },
  velo: { nom: "Vélo", desc: "Endurance sans impact.", effort: "Modéré" },
  enchainement: { nom: "Enchaînement", desc: "Multi-activités pour habituer le corps.", effort: "Modéré à élevé" },
  course: { nom: "Course", desc: "C'est le grand jour !", effort: "Max" }
};

const NIVEAUX = {
  debutant: { longue: 30, max: 1 },
  intermediaire: { longue: 45, max: 2 },
  avance: { longue: 60, max: 3 }
};

const OBJECTIFS = {
  "5": { semaines: 6, longue: { debutant: [20, 40], intermediaire: [30, 60], avance: [40, 70] } },
  "10": { semaines: 8, longue: { debutant: [30, 60], intermediaire: [45, 80], avance: [60, 100] } },
  "21.1": { semaines: 12, longue: { debutant: [50, 90], intermediaire: [60, 120], avance: [80, 150] } },
  "42.195": { semaines: 16, longue: { debutant: [60, 120], intermediaire: [80, 180], avance: [100, 210] } },
  trail60: { semaines: 12, trail: true, longue: { debutant: [60, 120], intermediaire: [90, 180], avance: [120, 240] } },
  trail80: { semaines: 16, trail: true, longue: { debutant: [90, 150], intermediaire: [120, 210], avance: [150, 300] } },
  trail100: { semaines: 20, trail: true, longue: { debutant: [90, 180], intermediaire: [120, 240], avance: [150, 360] } },
  trail130: { semaines: 24, trail: true, longue: { debutant: [120, 210], intermediaire: [150, 270], avance: [180, 420] } }
};

// ===== UTILITAIRES DATES =====
function lireDate(str) {
  const [a, m, j] = str.split("-").map(Number);
  return new Date(a, m - 1, j);
}
function ecrireDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function ajouterJours(d, n) {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}
function ecartJours(a, b) {
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

// ===== CALENDRIER =====
function calendrier(semaines, dateCourse, aujourdhui, dernierDebut) {
  let debut;
  if (dateCourse) {
    const c = lireDate(dateCourse);
    if (c < aujourdhui) return { erreur: "La date de course est passée." };
    const jours = ecartJours(aujourdhui, c);
    semaines = Math.max(1, Math.floor(jours / 7) - 1);
    // On commence un lundi pour simplifier la grille
    debut = new Date(c);
    debut.setDate(debut.getDate() - (semaines * 7) + 1);
    while (debut.getDay() !== 1) debut.setDate(debut.getDate() - 1);
  } else {
    if (!semaines || semaines < 1 || semaines > 52) return { erreur: "Choisis une durée entre 1 et 52 semaines." };
    if (dernierDebut) {
      debut = lireDate(dernierDebut);
    } else {
      debut = new Date(aujourdhui);
      while (debut.getDay() !== 1) debut.setDate(debut.getDate() + 1); // lundi prochain
    }
  }
  return { semaines, debut };
}

// ===== PLANIFICATION =====
function planSemaine(cfg, numeroSemaine, allege, affutage) {
  const t = Array(7).fill("repos");
  const n = NIVEAUX[cfg.niveau].max;
  
  // Placement du repos principal
  t[cfg.repos] = "repos";

  // Badminton (mardi=1, jeudi=3)
  if (cfg.badminton === "mardi" || cfg.badminton === "deux") t[1] = "badminton";
  if (cfg.badminton === "jeudi" || cfg.badminton === "deux") t[3] = "badminton";

  // Course à pied
  const joursDispo = [0, 2, 4, 5, 6].filter(i => t[i] === "repos" && i !== cfg.repos);
  if (joursDispo.length >= 3) {
    t[joursDispo[0]] = allege ? "endurance" : "fractionne";
    t[joursDispo[1]] = "endurance";
    t[joursDispo[2]] = "sortie_longue";
  } else if (joursDispo.length > 0) {
    t[joursDispo[0]] = "endurance";
    if (joursDispo[1]) t[joursDispo[1]] = "sortie_longue";
  }

  // Renfo / gainage selon niveau
  const joursRestants = [0, 2, 4, 5, 6].filter(i => t[i] === "repos" && i !== cfg.repos);
  if (joursRestants.length > 0 && !affutage) t[joursRestants[0]] = "renfo";
  if (joursRestants.length > 1 && n >= 2 && !allege) t[joursRestants[1]] = "gainage";

  return t;
}

// ===== GÉNÉRATION DES EXERCICES D'UNE SÉANCE =====
function exercices(type, cfg, opts) {
  const dureeBase = opts.facteur ? 60 * 60 * opts.facteur : 3600;
  const liste = [];

  if (type === "repos") return [{ nom: "Repos", duree: 0 }];

  if (type === "sortie_longue") {
    const sec = Math.round(opts.longue * 60 * (opts.facteur || 1));
    liste.push({ nom: "Échauffement", duree: 300 });
    liste.push({ nom: "Course facile", duree: Math.max(0, sec - 600), manuel: true, objectif: `${Math.round(sec/60)} min` });
    liste.push({ nom: "Retour au calme", duree: 300 });
    return liste;
  }

  if (["endurance", "fractionne", "seuil", "cotes", "enchainement"].includes(type)) {
    liste.push({ nom: "Échauffement", duree: 600 });
    liste.push({ nom: TYPES[type].nom, duree: Math.round(dureeBase * 0.6), manuel: true, objectif: "À l'effort" });
    liste.push({ nom: "Retour au calme", duree: 300 });
    return liste;
  }

  if (["corde", "rameur", "velo", "badminton"].includes(type)) {
    liste.push({ nom: "Échauffement", duree: 300 });
    liste.push({ nom: TYPES[type].nom, duree: Math.round(dureeBase * 0.8) });
    return liste;
  }

  // Renfo / gainage / pliometrie
  let base = type === "renfo" ? (SCHEMA_RENFO[cfg.niveau] || SCHEMA_RENFO.intermediaire) 
           : type === "gainage" ? GAINAGE_SCHEMA 
           : ["box_jump"]; // pliometrie

  // Filtrage matériel
  base = base.filter(id => {
    const e = trouverExo(id);
    return e && e.materiel.every(m => (cfg.materiel || []).includes(m));
  });

  const tours = opts.leger ? 2 : 3;
  const repsBase = type === "renfo" ? 12 : 8;

  base.forEach(id => {
    const e = trouverExo(id);
    if (!e) return;
    const remplace = opts.remplacements?.[id];
    const exoFinal = remplace ? trouverExo(remplace) : e;

    for (let t = 1; t <= tours; t++) {
      liste.push({
        id: exoFinal.id,
        base: exoFinal.id,
        nom: exoFinal.nom,
        consigne: exoFinal.consigne,
        tour: t,
        duree: exoFinal.mode === "temps" ? (e.niveau === 3 ? 45 : 30) : 40,
        reps: exoFinal.mode === "reps" ? Math.round(repsBase * (opts.facteur || 1)) : null,
        objectif: exoFinal.mode === "reps" ? `${Math.round(repsBase * (opts.facteur || 1))} rép.` : "Temps"
      });
    }
    liste.push({ nom: "Pause", duree: 60 });
  });

  return liste;
}

// ===== ALLURES ET AJUSTEMENTS =====
function allures(distRef, chrono, distance) {
  if (!chrono || !/^(\d+:)?\d+:\d+$/.test(chrono.trim())) return null;
  const parts = chrono.split(":").map(Number);
  let sec = 0;
  if (parts.length === 3) sec = parts[0] * 3600 + parts[1] * 60 + parts[2];
  else if (parts.length === 2) sec = parts[0] * 60 + parts[1];
  else return null;

  const allureBase = sec / parseFloat(distRef); // sec/km
  return {
    facile: [allureBase + 30, allureBase + 60],
    rapide: allureBase - 15,
    seuil: allureBase - 5,
    course: distance && distance !== "" ? allureBase : null
  };
}

function formatAllure(secParKm) {
  if (!secParKm || isNaN(secParKm)) return "--:--";
  const m = Math.floor(secParKm / 60);
  const s = Math.round(secParKm % 60);
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

function ajustement(journal) {
  const seances = Object.values(journal).filter(e => e.ressenti);
  if (seances.length < 2) return 1;
  const durs = seances.filter(e => e.ressenti === "dur").length;
  const faciles = seances.filter(e => e.ressenti === "facile").length;
  if (durs > faciles && durs >= 2) return 0.9;
  if (faciles > durs && faciles >= 2) return 1.05;
  return 1;
}

function dernierePerf(journal, exoId, dateAvant) {
  const cles = Object.keys(journal).filter(k => k.startsWith(dateAvant) || k < dateAvant).sort().reverse();
  for (const k of cles) {
    const saisies = journal[k]?.saisies;
    if (!saisies) continue;
    for (const [cle, val] of Object.entries(saisies)) {
      if (cle.startsWith(exoId + "#") && (val.reps || val.charge)) {
        return { date: k.split("|")[0], ...val };
      }
    }
  }
  return null;
}

if (typeof module !== "undefined") module.exports = { genererPlan, lireDate, ecrireDate, ajouterJours, ecartJours, calendrier, planSemaine, exercices, allures, formatAllure, ajustement, dernierePerf, OBJECTIFS, NIVEAUX, TYPES, JOURS, INTENSES };
