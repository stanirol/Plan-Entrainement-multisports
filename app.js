// app.js — logique d'interface du plan d'entraînement
// Dépend de : plan.js (génération, utilitaires) et exercices.js (catalogue)

const CLE_REGLAGES = "plan-reglages";
const CLE_JOURNAL = "plan-journal";
const CLE_BAD = "plan-badminton";

const $ = id => document.getElementById(id);

// ---------- Stockage ----------
function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle);
    return v ? JSON.parse(v) : defaut;
  } catch {
    return defaut;
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch (err) {
    console.warn("Sauvegarde impossible :", err);
  }
}

// ---------- État ----------
let cfg = lire(CLE_REGLAGES, {
  objectif: "forme",
  semaines: 8,
  niveau: "intermediaire",
  dateCourse: "",
  allure: "",
  materiel: [],
  echanges: []
});
let journal = lire(CLE_JOURNAL, {});
let badSem = lire(CLE_BAD, {});
let plan = [];
let ouverts = new Set();

function sauverJournal() {
  ecrire(CLE_JOURNAL, journal);
}

function entree(cle) {
  return (journal[cle] ??= {});
}

// Retrouve le jour et la séance à partir d'un élément du DOM
function contexte(el) {
  const jourEl = el.closest("[data-cle]");
  const cle = jourEl.dataset.cle;
  const j = plan.flatMap(s => s.jours).find(x => x.cle === cle);
  return { jourEl, j };
}

// ---------- Rendu ----------
function htmlReglages() {
  const obj = Object.entries(OBJECTIFS)
    .map(([k, o]) => `<option value="${k}" ${cfg.objectif === k ? "selected" : ""}>${o.nom}</option>`)
    .join("");
  const niv = Object.entries(NIVEAUX)
    .map(([k, n]) => `<option value="${k}" ${cfg.niveau === k ? "selected" : ""}>${n.nom}</option>`)
    .join("");
  const mat = ["halteres", "elastiques", "barre", "rien"]
    .map(m => `<label><input type="checkbox" class="materiel" value="${m}" ${cfg.materiel.includes(m) ? "checked" : ""}> ${m}</label>`)
    .join(" ");

  return `
    <details id="reglages" ${plan.length ? "" : "open"}>
      <summary>⚙️ Mes réglages</summary>
      <label>Objectif <select id="objectif">${obj}</select></label>
      <label>Semaines <input id="semaines" type="number" min="2" max="24" value="${cfg.semaines}"></label>
      <label>Niveau <select id="niveau">${niv}</select></label>
      <label>Date de course <input id="dateCourse" type="date" value="${cfg.dateCourse}"></label>
      <label>Allure de référence (min/km) <input id="allure" type="text" placeholder="ex. 5:30" value="${cfg.allure}"></label>
      <fieldset><legend>Matériel</legend>${mat}</fieldset>
      <button id="generer">Générer le plan</button>
    </details>`;
}

function htmlSemaine(s) {
  const jours = s.jours.map(htmlJour).join("");
  return `
    <section class="semaine">
      <h2>Semaine ${s.numero}</h2>
      ${jours}
    </section>`;
}

function htmlJour(j) {
  const e = journal[j.cle] || {};
  const ouvert = ouverts.has(j.cle) ? "open" : "";
  const faite = e.fait ? "checked" : "";
  const detail = j.exercices ? htmlExercices(j) : "";
  const alts = j.exercices ? "" : "";
  return `
    <details class="jour" data-cle="${j.cle}" ${ouvert}>
      <summary>
        <input type="checkbox" class="seance-faite" ${faite}>
        ${j.date} — ${j.titre} (${j.duree} min)
      </summary>
      <p>${j.description || ""}</p>
      <p>Allure cible : ${j.allure ? formatAllure(j.allure) : "—"}</p>
      <label>Échanger avec
        <select class="echanger">
          <option value="">—</option>
          ${JOURS.map(d => `<option value="${d}">${d}</option>`).join("")}
        </select>
      </label>
      <label>Ressenti <input class="dplus" type="text" value="${e.dplus ?? ""}"></label>
      ${detail}
      ${alts}
    </details>`;
}

function htmlExercices(j) {
  return j.exercices.map(ex => {
    const saisie = (journal[j.cle]?.saisies || {})[ex.nom] || {};
    return `
      <div class="exo">
        <strong>${ex.nom}</strong> — ${ex.series} × ${ex.reps}
        <input data-champ="reps" data-k="${ex.nom}" type="text" placeholder="réalisé" value="${saisie.reps ?? ""}">
        <label><input data-champ="coche" data-k="${ex.nom}" type="checkbox" ${saisie.coche ? "checked" : ""}> fait</label>
        <button class="changer" data-exo="${ex.nom}">changer</button>
        <button class="lancer" data-exo="${ex.nom}">Lancer</button>
      </div>`;
  }).join("");
}

function afficher() {
  const navigation = `
    <nav>
      <button id="precedent">← précédent</button>
      <button id="aujourdhui">aujourd'hui</button>
      <button id="suivant">suivant →</button>
    </nav>`;
  $("plan").innerHTML = htmlReglages()
    + (plan.length ? navigation + plan.map(htmlSemaine).join("") : "");
}

// ---------- Génération ----------
function generer() {
  const materiel = [...document.querySelectorAll(".materiel:checked")].map(c => c.value);
  cfg = {
    ...cfg,
    objectif: $("objectif").value,
    semaines: Number($("semaines").value) || 8,
    niveau: $("niveau").value,
    dateCourse: $("dateCourse").value,
    allure: $("allure").value.trim(),
    materiel
  };
  ecrire(CLE_REGLAGES, cfg);

  const badminton = badSem;
  const dateCourse = cfg.dateCourse ? lireDate(cfg.dateCourse) : null;

  try {
    plan = genererPlan(cfg.semaines, cfg.niveau, badminton, dateCourse, cfg);
  } catch (err) {
    console.error("Erreur de génération :", err);
    alert("Impossible de générer le plan. Vérifie la console pour le détail.");
    return;
  }
  ouverts.clear();
  afficher();
}

// ---------- Navigation ----------
function semaineCourante() {
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  const idx = plan.findIndex(s => s.jours.some(j => {
    const d = lireDate(j.date_iso || j.dateIso || j.date);
    return d && ecartJours(d, aujourdhui) >= 0 && ecartJours(d, aujourdhui) < 7;
  }));
  return idx === -1 ? 0 : idx;
}

function defiler(delta) {
  const sections = [...document.querySelectorAll("#plan .semaine")];
  const cible = delta === 0
    ? sections[semaineCourante()]
    : sections[Math.max(0, Math.min(sections.length - 1, indexVisible() + delta))];
  cible?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function indexVisible() {
  const sections = [...document.querySelectorAll("#plan .semaine")];
  const haut = window.scrollY;
  let idx = 0;
  sections.forEach((s, i) => { if (s.offsetTop <= haut + 40) idx = i; });
  return idx;
}

// ---------- Démarrage ----------
document.addEventListener("DOMContentLoaded", () => {
  afficher();
  if (plan.length === 0 && cfg.objectif) {
    // Rien à régénérer automatiquement : l'utilisateur clique sur « Générer »
  }

  $("plan").addEventListener("click", e => {
    if (e.target.id === "generer") return generer();
    if (e.target.id === "precedent") return defiler(-1);
    if (e.target.id === "suivant") return defiler(1);
    if (e.target.id === "aujourdhui") return defiler(0);

    if (e.target.matches(".changer")) {
      const exoNom = e.target.dataset.exo;
      const { j } = contexte(e.target);
      const actuel = j.exercices.find(x => x.nom === exoNom);
      const options = alternatives(actuel, cfg.materiel, cfg.niveau);
      if (options.length) {
        actuel.nom = options[0].nom;
        ecrire(CLE_REGLAGES, cfg);
        afficher();
      }
      return;
    }

    if (e.target.matches(".lancer")) {
      const exoNom = e.target.dataset.exo;
      const { j } = contexte(e.target);
      const ex = j.exercices.find(x => x.nom === exoNom);
      lancerMinuteur(ex);
      return;
    }
  });

  $("plan").addEventListener("toggle", e => {
    if (e.target.matches(".jour")) {
      const cle = e.target.dataset.cle;
      e.target.open ? ouverts.add(cle) : ouverts.delete(cle);
    }
  }, true);

  $("plan").addEventListener("input", e => {
    if (e.target.matches(".dplus")) {
      entree(contexte(e.target).j.cle).dplus = e.target.value;
      sauverJournal();
      return;
    }
    const { champ, k } = e.target.dataset;
    if (!champ) return;
    const { j } = contexte(e.target);
    const v = ((entree(j.cle).saisies ??= {})[k] ??= {});
    v[champ] = champ === "coche" ? e.target.checked : e.target.value;
    sauverJournal();
  });

  $("plan").addEventListener("change", e => {
    if (e.target.matches(".seance-faite")) {
      const { j } = contexte(e.target);
      entree(j.cle).fait = e.target.checked;
      sauverJournal();
      afficher();
    }
    if (e.target.matches(".echanger") && e.target.value) {
      const { j } = contexte(e.target);
      cfg.echanges = [...(cfg.echanges || []), [ecrireDate(j.date), e.target.value]];
      ecrire(CLE_REGLAGES, cfg);
      afficher();
    }
    if (e.target.matches(".bad-semaine")) {
      badSem[e.target.dataset.lundi] = e.target.value;
      ecrire(CLE_BAD, badSem);
      afficher();
    }
  });

  // Impression : toutes les semaines, séances ouvertes, puis retour à l'affichage normal
  let avantImpression = null;
  window.addEventListener("beforeprint", () => {
    if (!plan.length) return;
    avantImpression = [...ouverts];
    $("plan").innerHTML = htmlReglages() + plan.map(htmlSemaine).join("");
    document.querySelectorAll("#plan .jour").forEach(d => d.open = true);
  });
  window.addEventListener("afterprint", () => {
    if (!avantImpression) return;
    const garder = avantImpression;
    avantImpression = null;
    ouverts.clear();
    garder.forEach(d => ouverts.add(d));
    afficher();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(err => console.warn("Échec SW :", err));
  }
});

// ---------- Minuteur ----------
function lancerMinuteur(ex) {
  const duree = ex.duree_s || 60;
  const fin = Date.now() + duree * 1000;
  const timer = setInterval(() => {
    const reste = Math.max(0, Math.round((fin - Date.now()) / 1000));
    console.log(`${ex.nom} : ${reste} s`);
    if (reste === 0) {
      clearInterval(timer);
      if (navigator.vibrate) navigator.vibrate(300);
    }
  }, 1000);
}
