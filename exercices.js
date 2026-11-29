// ===== BIBLIOTHÈQUE D'EXERCICES =====
// zone : haut, bas, core, cardio, pliometrie
// niveau : 1 (facile) à 3 (difficile)
// mode : "reps" (répétitions) ou "temps" (durée en secondes)
const BIBLIOTHEQUE = [
  // --- Bas du corps ---
  { id: "squat", nom: "Squats", zone: "bas", niveau: 1, materiel: [], mode: "reps",
    consigne: "Pieds largeur des hanches, descends comme pour t'asseoir, genoux dans l'axe des pieds." },
  { id: "squat_saute", nom: "Squats sautés", zone: "bas", niveau: 2, materiel: [], mode: "reps",
    consigne: "Squat puis saut vertical, réception souple genoux fléchis." },
  { id: "fentes", nom: "Fentes alternées", zone: "bas", niveau: 1, materiel: [], mode: "reps",
    consigne: "Grand pas en avant, genou arrière proche du sol, buste droit." },
  { id: "fentes_marchees", nom: "Fentes marchées", zone: "bas", niveau: 2, materiel: [], mode: "reps",
    consigne: "Enchaîne les fentes en avançant sur toute la longueur de la pièce." },
  { id: "pont_fessier", nom: "Pont fessier", zone: "bas", niveau: 1, materiel: [], mode: "reps",
    consigne: "Allongé, pieds au sol, monte le bassin en serrant les fessiers, pause 1 s." },
  { id: "pont_unijambiste", nom: "Pont fessier sur une jambe", zone: "bas", niveau: 2, materiel: [], mode: "reps",
    consigne: "Même mouvement jambe tendue en l'air, bassin bien horizontal." },
  { id: "mollets", nom: "Mollets debout", zone: "bas", niveau: 1, materiel: [], mode: "reps",
    consigne: "Monte sur la pointe des pieds, pause en haut, redescends lentement." },
  { id: "mollets_unijambiste", nom: "Mollets sur une jambe", zone: "bas", niveau: 2, materiel: [], mode: "reps",
    consigne: "Même exercice sur un pied, au bord d'une marche si possible." },
  { id: "step_ups", nom: "Step-ups", zone: "bas", niveau: 2, materiel: ["boite"], mode: "reps",
    consigne: "Monte sur la boîte en poussant avec la jambe d'appui, redescends contrôlé." },

  { id: "descente_lente", nom: "Descentes de marche lentes", zone: "bas", niveau: 1, materiel: [], mode: "reps",
    consigne: "Sur une marche stable, descends un pied vers le sol en 3 secondes, remonte avec les deux pieds. Utile pour les descentes en trail." },

  // --- Haut du corps ---
  { id: "pompes", nom: "Pompes", zone: "haut", niveau: 1, materiel: [], mode: "reps",
    consigne: "Corps gainé de la tête aux talons, descends poitrine près du sol." },
  { id: "pompes_genoux", nom: "Pompes sur genoux", zone: "haut", niveau: 1, materiel: [], mode: "reps",
    consigne: "Version allégée : genoux au sol, corps aligné." },
  { id: "pompes_declinees", nom: "Pompes déclinées (pieds sur boîte)", zone: "haut", niveau: 3, materiel: ["boite"], mode: "reps",
    consigne: "Pieds surélevés sur la boîte, descends contrôlé." },
  { id: "dips", nom: "Dips sur chaise", zone: "haut", niveau: 2, materiel: ["chaise"], mode: "reps",
    consigne: "Mains sur le bord d'une chaise solide, descends coudes vers l'arrière." },
  { id: "tirage_elastique", nom: "Tirage élastique", zone: "haut", niveau: 2, materiel: ["elastique"], mode: "reps",
    consigne: "Tire la bande vers la poitrine, coudes serrés, dos droit." },

  // --- Gainage / core ---
  { id: "planche", nom: "Planche", zone: "core", niveau: 1, materiel: [], mode: "temps",
    consigne: "Avant-bras au sol, corps aligné, ventre serré, respiration calme." },
  { id: "planche_laterale", nom: "Planche latérale", zone: "core", niveau: 2, materiel: [], mode: "temps",
    consigne: "Sur un avant-bras, hanches hautes, corps aligné. Change de côté." },
  { id: "dead_bug", nom: "Dead bug", zone: "core", niveau: 1, materiel: [], mode: "reps",
    consigne: "Allongé sur le dos, bras et jambes opposés en extension lente, lombaires collées." },
  { id: "bird_dog", nom: "Bird dog", zone: "core", niveau: 1, materiel: [], mode: "reps",
    consigne: "À 4 pattes, bras et jambe opposés tendus, dos stable." },
  { id: "superman", nom: "Superman", zone: "core", niveau: 1, materiel: [], mode: "reps",
    consigne: "Allongé ventre au sol, lève bras et jambes, pause 2 s." },
  { id: "crunch", nom: "Crunch", zone: "core", niveau: 1, materiel: [], mode: "reps",
    consigne: "Allongé, genoux fléchis, enroule les épaules du sol sans tirer sur la nuque." },

  // --- Cardio / pliométrie ---
  { id: "box_jump", nom: "Box jumps", zone: "pliometrie", niveau: 3, materiel: ["boite"], mode: "reps",
    consigne: "Saut sur la boîte, réception genoux fléchis, redescends en marchant." },
  { id: "corde", nom: "Corde à sauter", zone: "cardio", niveau: 1, materiel: ["corde"], mode: "temps",
    consigne: "Sauts légers sur l'avant-pied, coudes près du corps." },
  { id: "rameur_leger", nom: "Rameur (tirage)", zone: "cardio", niveau: 1, materiel: ["rameur"], mode: "temps",
    consigne: "Pousse sur les jambes, puis dos, puis bras au retour." }
];

// Exercices de base de chaque séance renfo selon le niveau
const SCHEMA_RENFO = {
  debutant:      ["squat", "pompes_genoux", "fentes", "pont_fessier", "mollets", "planche"],
  intermediaire: ["squat", "pompes", "fentes", "pont_fessier", "mollets", "dead_bug", "planche_laterale"],
  avance:        ["squat_saute", "pompes", "fentes_marchees", "pont_unijambiste", "mollets_unijambiste", "planche_laterale", "dead_bug"]
};

const GAINAGE_SCHEMA = ["planche", "planche_laterale", "dead_bug", "bird_dog", "superman"];

// Exercices travaillés un côté après l'autre
const PAR_COTE = ["fentes", "fentes_marchees", "pont_unijambiste", "mollets_unijambiste",
  "step_ups", "descente_lente", "planche_laterale", "dead_bug", "bird_dog"];

// Exercices de même zone, compatibles avec le matériel et le niveau
function alternatives(exo, materiel, niveauMax) {
  return BIBLIOTHEQUE.filter(e =>
    e.zone === exo.zone &&
    e.id !== exo.id &&
    e.materiel.every(m => materiel.includes(m)) &&
    e.niveau <= niveauMax
  );
}

function trouverExo(id) {
  return BIBLIOTHEQUE.find(e => e.id === id);
}

if (typeof module !== "undefined") module.exports = { BIBLIOTHEQUE, SCHEMA_RENFO, GAINAGE_SCHEMA, PAR_COTE, alternatives, trouverExo };
