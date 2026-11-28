// ===== TYPES DE SÉANCE =====
const TYPES = {
  endurance:     { nom: "🏃 Endurance",          desc: "Allure facile, conversation possible. Alterne avec de la marche si besoin." },
  fractionne:    { nom: "⚡ Fractionné",          desc: "Alternance rapide / récupération" },
  seuil:         { nom: "🔥 Seuil",              desc: "Allure soutenue mais contrôlée" },
  sortie_longue: { nom: "🌲 Sortie longue",      desc: "Long effort à allure aisée" },
  recuperation:  { nom: "💤 Récupération",       desc: "Très léger, pour bien récupérer" },
  renfo:         { nom: "💪 Renforcement",       desc: "Musculation au poids du corps" },
  gainage:       { nom: "🧘 Gainage",            desc: "Gainage et stabilité" },
  rameur:        { nom: "🚣 Rameur",             desc: "Cardio et force, à intensité modérée" },
  badminton:     { nom: "🏸 Badminton",          desc: "Match ou entraînement, échauffement inclus" },
  corde:         { nom: "🪢 Corde à sauter",     desc: "Intervalles et enchaînements" },
  velo:          { nom: "🚴 Vélo d'appartement", desc: "Cardio souple à faible impact" },
  pliometrie:    { nom: "📦 Pliométrie (boîte)", desc: "Sauts sur boîte pour la puissance" },
  course:        { nom: "🎯 Jour de course",     desc: "C'est le grand jour, pars tranquillement !" },
  repos:         { nom: "🛌 Repos",              desc: "Journée de récupération complète" }
};

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// Durées de base en minutes, et nombre de répétitions, selon le niveau
const NIVEAUX = {
  debutant:      { endurance: 25, longue: 35, reps: 4, tours: 2 },
  intermediaire: { endurance: 35, longue: 55, reps: 5, tours: 3 },
  avance:        { endurance: 45, longue: 70, reps: 7, tours: 4 }
};

const CLE_REGLAGES = "planEntrainement";
const CLE_FAITES = "planEntrainementFaites";

// ===== DATES (à midi pour éviter les soucis de changement d'heure) =====
function lireDate(str) {
  const [a, m, j] = str.split("-").map(Number);
  return new Date(a, m - 1, j, 12);
}
function ecrireDate(d) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function ajouterJours(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
const ecartJours = (a, b) => Math.round((b - a) / 86400000);
const indexJour = d => (d.getDay() + 6) % 7; // 0 = lundi
const lundiDe = d => ajouterJours(d, -indexJour(d));
const formatDate = d => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

// Détermine le début et la durée du plan
function calendrier(semaines, courseStr, aujourdhui) {
  const jour = lireDate(ecrireDate(aujourdhui));
  const prochainLundi = indexJour(jour) === 0 ? jour : ajouterJours(lundiDe(jour), 7);

  if (!courseStr) {
    const n = Math.min(52, Math.max(1, semaines || 8));
    return { debut: prochainLundi, semaines: n, course: null, message: "" };
  }

  const course = lireDate(courseStr);
  if (course <= jour) return { erreur: "Choisis une date de course située après aujourd'hui." };

  const lundiCourse = lundiDe(course);
  let debut = lundiCourse < prochainLundi ? lundiDe(jour) : prochainLundi;
  let n = ecartJours(debut, lundiCourse) / 7 + 1;
  if (n > 52) { debut = ajouterJours(lundiCourse, -51 * 7); n = 52; }

  const message = n < 4
    ? "Course très proche : ce plan sert à arriver reposé, pas à progresser."
    : "";
  return { debut, semaines: n, course, message };
}

// ===== RÉPARTITION D'UNE SEMAINE =====
function planSemaine(cfg, numero, allege) {
  const { niveau, badminton, repos, materiel } = cfg;
  const jours = Array(7).fill(null);

  if (badminton === "mardi" || badminton === "deux") jours[1] = "badminton";
  if (badminton === "jeudi" || badminton === "deux") jours[3] = "badminton";
  jours[repos] = "repos";
  jours[6] = "sortie_longue";

  // Veille de la sortie longue : toujours facile
  if (!jours[5]) {
    if (materiel.includes("velo")) jours[5] = "velo";
    else jours[5] = numero % 2 ? "gainage" : "recuperation";
  }

  const placer = (preferences, type) => {
    const i = preferences.find(j => !jours[j]);
    if (i !== undefined) jours[i] = type;
  };

  // Séance de course intense (pas pour les débutants)
  let qualite = "endurance";
  if (niveau !== "debutant" && !allege) qualite = numero % 2 ? "fractionne" : "seuil";
  placer([2, 1, 3, 4, 0], qualite);

  // Renforcement : toujours présent, pliométrie une semaine sur deux
  const plio = niveau !== "debutant" && !allege && numero % 2 === 0 && materiel.includes("boite");
  placer([0, 4, 2, 1, 3], plio ? "pliometrie" : "renfo");

  placer([2, 4, 1, 3, 0], "endurance");

  // Cardio complémentaire selon le matériel
  const choix = ["rameur", "velo", "corde"].filter(t =>
    materiel.includes(t) && !(t === "corde" && (niveau === "debutant" || allege)));
  const cross = niveau === "debutant" ? "repos"
    : choix.length ? choix[(numero - 1) % choix.length] : "gainage";
  placer([4, 2, 0, 1, 3], cross);

  return jours.map(t => t || "repos");
}

// ===== EXERCICES (durées en secondes, adaptées à la charge) =====
function exercices(type, niveau, facteur, leger) {
  const n = NIVEAUX[niveau];
  const min = m => Math.max(5, Math.round(m * facteur)) * 60;
  const ex = (nom, duree) => ({ nom, duree });
  const repeter = (fois, liste) => Array.from({ length: fois }, (_, i) =>
    liste.map(e => ex(`${e.nom} (${i + 1}/${fois})`, e.duree))).flat();
  const tours = leger ? 1 : Math.max(1, Math.round(n.tours * Math.min(1, facteur)));

  switch (type) {
    case "endurance":     return [ex("Course facile", min(n.endurance))];
    case "sortie_longue": return [ex("Course longue à allure aisée", min(n.longue))];
    case "fractionne": {
      const reps = Math.max(3, Math.round(n.reps * facteur));
      return [ex("Échauffement", 600),
        ...repeter(reps, [ex("Rapide", 60), ex("Récupération", 120)]),
        ex("Retour au calme", 600)];
    }
    case "seuil":
      return [ex("Échauffement", 600),
        ex("Bloc à allure soutenue", min(niveau === "avance" ? 20 : 15)),
        ex("Retour au calme", 600)];
    case "recuperation":
      return [ex("Marche ou footing très lent", 1200), ex("Étirements doux", 600)];
    case "renfo":
      return [ex("Échauffement", 300), ...repeter(tours, [
        ex("Squats", 45), ex("Fentes alternées", 45), ex("Pompes", 30),
        ex("Pont fessier", 45), ex("Mollets debout", 45), ex("Repos", 60)])];
    case "gainage":
      return repeter(tours, [
        ex("Planche", 30), ex("Planche latérale gauche", 30), ex("Planche latérale droite", 30),
        ex("Dead bug", 45), ex("Bird dog", 45), ex("Superman", 30), ex("Repos", 45)]);
    case "rameur":
      return [ex("Échauffement léger", 300),
        ...repeter(Math.max(2, tours), [ex("Rythme soutenu", 180), ex("Récupération active", 120)]),
        ex("Tirage technique", 300)];
    case "corde":
      return [ex("Échauffement sautillements", 120),
        ...repeter(Math.max(3, tours + 2), [ex("Sauts", 30), ex("Repos", 30)]),
        ex("Retour au calme", 120)];
    case "velo":
      return [ex("Échauffement progressif", 300),
        ex("Pédalage souple", min(leger ? 15 : 25)), ex("Retour au calme", 300)];
    case "pliometrie":
      return [ex("Échauffement articulaire et cardio", 480),
        ...repeter(Math.min(3, tours), [
          ex("Box jumps : 6 répétitions", 45), ex("Repos", 75),
          ex("Step-ups : 8 par jambe", 90), ex("Repos", 60)]),
        ex("Étirements", 300)];
    case "badminton":
      return leger
        ? [ex("Échauffement et mobilité", 600), ex("Jeu tranquille", 1800), ex("Étirements", 300)]
        : [ex("Échauffement et mobilité", 600), ex("Déplacements au filet", 900),
           ex("Matchs ou entraînement", 2100), ex("Étirements", 300)];
    default: return [];
  }
}

// ===== GÉNÉRATION DU PLAN =====
function genererPlan(cfg) {
  const debut = lireDate(cfg.debut);
  const course = cfg.course ? lireDate(cfg.course) : null;
  const plan = [];
  let montee = 0; // nombre de semaines de charge déjà effectuées

  for (let s = 1; s <= cfg.semaines; s++) {
    const lundi = ajouterJours(debut, (s - 1) * 7);
    const avantFin = cfg.semaines - s;
    const affutage = course !== null && avantFin <= 1;
    const allege = !affutage && s % 4 === 0;

    // +8 % par semaine de charge, plafonné à +40 %
    let facteur = Math.min(1.4, 1 + 0.08 * montee);
    if (allege) facteur *= 0.7;
    else if (affutage) facteur *= 0.7;
    else montee++;

    const types = planSemaine(cfg, s, allege);
    const jours = types.map((typePrevu, i) => {
      const date = ajouterJours(lundi, i);
      let type = typePrevu;
      let leger = allege;
      if (course) {
        const reste = ecartJours(date, course);
        if (reste === 0) type = "course";
        else if (reste < 0 || reste === 1) type = "repos";
        else if (reste <= 6) {
          leger = true;
          if (["fractionne", "seuil", "sortie_longue"].includes(type)) type = "endurance";
          else if (["renfo", "pliometrie", "corde", "rameur"].includes(type)) type = "gainage";
          if (type === "badminton" && reste < 3) type = "repos";
        }
      }
      const f = leger && course && ecartJours(date, course) <= 6 ? 0.6 : facteur;
      return { jour: JOURS[i], date, type, exos: exercices(type, cfg.niveau, f, leger) };
    });

    plan.push({
      numero: s, date: lundi, allege, affutage,
      estCourse: jours.some(j => j.type === "course"), jours
    });
  }
  return plan;
}

// ===== FORMATAGE =====
function formatDuree(secondes) {
  const min = Math.floor(secondes / 60);
  const sec = secondes % 60;
  if (min === 0) return `${sec} s`;
  if (sec === 0) return `${min} min`;
  return `${min} min ${sec} s`;
}

// ===== STOCKAGE (peut être indisponible en navigation privée) =====
function lire(cle, defaut) {
  try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; }
  catch { return defaut; }
}
function ecrire(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); }
  catch (err) { console.warn("Sauvegarde impossible", err); }
}

// ===== INTERFACE =====
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  let faites = new Set();
  let planActuel = [];
  const cleSeance = j => `${ecrireDate(j.date)}|${j.type}`;

  function majProgression() {
    const seances = planActuel.flatMap(s => s.jours).filter(j => j.type !== "repos");
    const n = seances.filter(j => faites.has(cleSeance(j))).length;
    const pct = seances.length ? Math.round(100 * n / seances.length) : 0;
    $("zone-progression").classList.remove("cache");
    $("progress-fill").style.width = pct + "%";
    $("progress-texte").textContent = `${n} / ${seances.length} séances faites (${pct} %)`;
  }

  function htmlJour(j, s, i) {
    const info = TYPES[j.type];
    const cle = cleSeance(j);
    const fait = faites.has(cle);
    const total = j.exos.reduce((t, e) => t + e.duree, 0);
    let detail = `<p><em>${info.desc}</em></p>`;
    if (j.exos.length) {
      detail += `<ol class="exos">${j.exos.map(e =>
        `<li>${e.nom} <span>(${formatDuree(e.duree)})</span></li>`).join("")}</ol>
        <p><strong>Durée totale : ${formatDuree(total)}</strong></p>
        <button class="lancer" data-s="${s}" data-j="${i}">▶ Lancer le minuteur</button>`;
    }
    if (j.type === "pliometrie") {
      detail += `<p class="alerte"><strong>⚠️ Sécurité :</strong> commence par la boîte la plus basse,
        vérifie sa stabilité, réceptionne en douceur genoux fléchis et redescends en marchant.</p>`;
    }
    if (j.type !== "repos") {
      detail += `<label class="fait"><input type="checkbox" data-cle="${cle}" ${fait ? "checked" : ""}> Séance faite</label>`;
    }
    const aujourdhui = ecrireDate(j.date) === ecrireDate(new Date());
    return `<details class="jour${fait ? " faite" : ""}${aujourdhui ? " aujourdhui" : ""}" ${aujourdhui ? "open" : ""}>
      <summary><strong>${j.jour} ${formatDate(j.date)}</strong> : ${info.nom}</summary>
      <div class="detail">${detail}</div></details>`;
  }

  function afficher(cfg) {
    planActuel = genererPlan(cfg);
    $("plan").innerHTML = planActuel.map((sem, s) => {
      let titre = `Semaine ${sem.numero}`;
      if (sem.allege) titre += " (allégée)";
      if (sem.affutage && !sem.estCourse) titre += " (affûtage)";
      if (sem.estCourse) titre += " 🎯 Course";
      const classes = `semaine${sem.allege ? " allegee" : ""}${sem.estCourse ? " semaine-course" : ""}`;
      return `<article class="${classes}">
        <h3>${titre} <span class="date-semaine">Dès le ${formatDate(sem.date)}</span></h3>
        ${sem.jours.map((j, i) => htmlJour(j, s, i)).join("")}</article>`;
    }).join("");
    $("imprimer").classList.remove("cache");
    majProgression();
  }

  function appliquerReglages(r) {
    ["semaines", "niveau", "course", "badminton", "repos"].forEach(id => {
      if (r[id] !== undefined && r[id] !== "") $(id).value = r[id];
    });
    if (r.materiel) {
      document.querySelectorAll("[name=materiel]").forEach(c => c.checked = r.materiel.includes(c.value));
    }
  }

  // Le jour de repos ne peut pas tomber un jour de badminton
  function majRepos() {
    const b = $("badminton").value;
    const pris = { mardi: [1], jeudi: [3], deux: [1, 3], aucun: [] }[b];
    [...$("repos").options].forEach(o => o.disabled = pris.includes(Number(o.value)));
    if (pris.includes(Number($("repos").value))) $("repos").value = "4";
  }

  function generer() {
    const cal = calendrier(parseInt($("semaines").value, 10), $("course").value, new Date());
    if (cal.erreur) { $("message").textContent = cal.erreur; return; }
    $("message").textContent = cal.message;
    $("semaines").value = cal.semaines;
    const cfg = {
      semaines: cal.semaines,
      niveau: $("niveau").value,
      course: $("course").value,
      badminton: $("badminton").value,
      repos: Number($("repos").value),
      materiel: [...document.querySelectorAll("[name=materiel]:checked")].map(c => c.value),
      debut: ecrireDate(cal.debut)
    };
    ecrire(CLE_REGLAGES, cfg);
    afficher(cfg);
    $("zone-progression").scrollIntoView({ behavior: "smooth" });
  }

  // ===== MINUTEUR =====
  const m = { exos: [], i: 0, reste: 0, fin: 0, id: null, audio: null, verrou: null };

  function bip() {
    if (navigator.vibrate) navigator.vibrate(200);
    if (!m.audio) return;
    const o = m.audio.createOscillator();
    o.connect(m.audio.destination);
    o.frequency.value = 880;
    o.start();
    o.stop(m.audio.currentTime + 0.25);
  }
  function dessiner() {
    const r = Math.max(0, Math.ceil(m.reste / 1000));
    $("m-temps").textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`;
    $("m-exo").textContent = m.exos[m.i].nom;
    $("m-suivant").textContent = m.exos[m.i + 1] ? `Ensuite : ${m.exos[m.i + 1].nom}` : "Dernier exercice";
    $("m-pause").textContent = m.id ? "Pause" : "Reprendre";
  }
  function pause() {
    if (m.id) m.reste = m.fin - Date.now();
    clearInterval(m.id);
    m.id = null;
  }
  function demarrer() {
    m.fin = Date.now() + m.reste;
    m.id = setInterval(() => {
      m.reste = m.fin - Date.now();
      if (m.reste <= 0) { bip(); suivant(); } else dessiner();
    }, 250);
    dessiner();
  }
  function suivant() {
    pause();
    if (m.i + 1 >= m.exos.length) {
      m.reste = 0;
      dessiner();
      $("m-exo").textContent = "Séance terminée 👏";
      $("m-pause").disabled = true;
      return;
    }
    m.i++;
    m.reste = m.exos[m.i].duree * 1000;
    demarrer();
  }
  async function ouvrir(exos) {
    pause();
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !m.audio) m.audio = new Audio();
    if (m.audio) m.audio.resume();
    Object.assign(m, { exos, i: 0, reste: exos[0].duree * 1000 });
    $("m-pause").disabled = false;
    $("minuteur").classList.remove("cache");
    demarrer();
    try { m.verrou = await navigator.wakeLock?.request("screen"); } catch { /* facultatif */ }
  }
  function fermer() {
    pause();
    $("minuteur").classList.add("cache");
    m.verrou?.release();
    m.verrou = null;
  }

  // ===== INITIALISATION =====
  document.addEventListener("DOMContentLoaded", () => {
    faites = new Set(lire(CLE_FAITES, []));
    const sauvegarde = lire(CLE_REGLAGES, null);
    if (sauvegarde) appliquerReglages(sauvegarde);
    majRepos();
    if (sauvegarde?.debut) afficher(sauvegarde);

    $("badminton").addEventListener("change", majRepos);
    $("generer").addEventListener("click", generer);
    $("m-pause").addEventListener("click", () => { m.id ? pause() : demarrer(); dessiner(); });
    $("m-passer").addEventListener("click", suivant);
    $("m-fermer").addEventListener("click", fermer);

    $("plan").addEventListener("click", e => {
      const b = e.target.closest(".lancer");
      if (b) ouvrir(planActuel[b.dataset.s].jours[b.dataset.j].exos);
    });
    $("plan").addEventListener("change", e => {
      const cle = e.target.dataset.cle;
      if (!cle) return;
      e.target.checked ? faites.add(cle) : faites.delete(cle);
      e.target.closest(".jour").classList.toggle("faite", e.target.checked);
      ecrire(CLE_FAITES, [...faites]);
      majProgression();
    });

    // Impression : ouvre toutes les séances, puis rétablit l'affichage
    let fermees = [];
    window.addEventListener("beforeprint", () => {
      fermees = [...document.querySelectorAll(".jour:not([open])")];
      fermees.forEach(d => d.open = true);
    });
    window.addEventListener("afterprint", () => fermees.forEach(d => d.open = false));
    $("imprimer").addEventListener("click", () => window.print());
  });
}

if (typeof module !== "undefined") module.exports = { calendrier, genererPlan, ecrireDate, ecartJours, indexJour };
