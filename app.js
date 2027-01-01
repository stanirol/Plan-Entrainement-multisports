// ===== INTERFACE =====
const CLE_REGLAGES = "planEntrainement";
const CLE_JOURNAL = "planEntrainementJournal";
const CLE_PLAN_HISTORIQUE = "planEntrainementHistoriqueSeancesV1";
const CLE_BAD = "planEntrainementBad";
const CLE_TOURNOIS = "planEntrainementTournoisV1";
const CLE_NAT = "planEntrainementNatation";
const CLE_NAT_JOURS = "planEntrainementNatationJours";
const CLE_HIIT = "planEntrainementHIIT"; const CLE_HIIT_JOURS = "planEntrainementHIITJours";
const CLE_ETIREMENTS = "planEntrainementEtirementsV1";
const CLE_FORME = "planEntrainementFormeJour";
const CLE_DOULEURS = "planEntrainementDouleurs";
const CLE_BILAN_MATIN = "planEntrainementCheckinMatinV1";
const $ = id => document.getElementById(id);

let cfg = null;      // réglages du plan affiché
let journal = {};    // séances faites/manquées, ressenti, saisies, remplacements
let badSem = {};     // badminton par semaine { "2026-11-30": "deux" }
let tournoisSem = {}; // tournois indexés par leur date réelle, conservés localement
const retoursDatesTournois = new Set();
const datesTournoisBrouillon = {};
const choixTournoisBrouillon = {};
let natSem = {};     // nombre de séances natation/semaine (anciens profils)
let natJoursSem = {}; // jours explicites par semaine, [] = aucun, absent = placement automatique
let hiitSem = {}, hiitJoursSem = {};
let journalEtirements = {}; // suivi isolé des étirements (jamais inclus au journal sportif)
let formeJour = {};
let bilanMatin = {};
let douleurs = {};
let calendarPrefs = { time: "09:00", alarm: "at", period: "full" };
let plan = [];
let planHistorique = {};
let hiitData = { reglages:{}, historique:[], custom:[] };
let semaineVue = 0;
let recalculEnAttente=null, raisonRecalcul="";
const ouverts = new Set();
const TYPES_COURSE_A_PIED = new Set(["endurance", "fractionne", "seuil", "sortie_longue", "cotes", "enchainement", "course"]);
window.planApp = {
  toast, ouvrirPrompt, ouvrirConfirm, flush,
  snapshot() { return { hiitData: JSON.parse(JSON.stringify(hiitData)), cfg: cfg ? JSON.parse(JSON.stringify(cfg)) : null, journal: JSON.parse(JSON.stringify(journal)), planHistorique: JSON.parse(JSON.stringify(planHistorique)), badSem: JSON.parse(JSON.stringify(badSem)), tournoisSem: JSON.parse(JSON.stringify(tournoisSem)), natSem: JSON.parse(JSON.stringify(natSem)), natJoursSem: JSON.parse(JSON.stringify(natJoursSem)), hiitSem: JSON.parse(JSON.stringify(hiitSem)), hiitJoursSem: JSON.parse(JSON.stringify(hiitJoursSem)), etirements: JSON.parse(JSON.stringify(journalEtirements)), formeJour: JSON.parse(JSON.stringify(formeJour)), douleurs: JSON.parse(JSON.stringify(douleurs)), bilanMatin: JSON.parse(JSON.stringify(bilanMatin)), calendarPrefs: { ...calendarPrefs }, plan: JSON.parse(JSON.stringify(plan)) }; },
  applyFormeJour, alerteDouleur,
  setHiitData(v) { hiitData = v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : {reglages:{},historique:[],custom:[]}; window.dispatchEvent(new Event("hiit-profile-updated")); window.dispatchEvent(new Event("plan-data-changed")); },
  load(data) {
    const d = copieSaine(data || {});
    hiitData = d.hiitData && typeof d.hiitData === "object" ? {reglages:{},historique:[],custom:[],...d.hiitData} : {reglages:{},historique:[],custom:[]};
    cfg = d.cfg ? configSaine(d.cfg) : null;
    // Migration ponctuelle : figer les repères déjà visibles dans un plan sauvegardé.
    // Le snapshot ne couvre que ses séances enregistrées; aucun repère n’est calculé pour l’avenir.
    if (cfg && !cfg.paceArchiveDone && Array.isArray(d.plan) && d.plan.length && cfg.chrono) {
      cfg.paceSnapshot = cfg.paceSnapshot || window.snapshotLegacyPaces?.(cfg, d.plan) || null;
      cfg.paceArchiveDone = true;
    }
    journal = lireJournalDepuis(d.journal);
    window.dispatchEvent(new Event("dashboard-data-changed"));
    badSem = objetSain(d.badSem);
    tournoisSem = objetSain(d.tournoisSem);
    natSem = objetSain(d.natSem);
    natJoursSem = objetSain(d.natJoursSem); hiitSem=objetSain(d.hiitSem); hiitJoursSem=objetSain(d.hiitJoursSem);
    journalEtirements = objetSain(d.etirements);
    formeJour = nettoyerFormeJour(objetSain(d.formeJour));
    bilanMatin = nettoyerBilanMatin(objetSain(d.bilanMatin));
    douleurs = nettoyerDouleurs(objetSain(d.douleurs));
    planHistorique = {};
    const pref = objetSain(d.calendarPrefs);
    calendarPrefs = { time: /^([01]\d|2[0-3]):[0-5]\d$/.test(pref.time || "") ? pref.time : "09:00", alarm: ["at", "30m", "1h", "veille20"].includes(pref.alarm) ? pref.alarm : "at", period: ["full", "current", "current-next"].includes(pref.period) ? pref.period : "full" };
    syncCalendarPreferences();
    appliquerReglages(cfg || {});
    afficherEtirements();
    semaineVue = 0; ouverts.clear();
    if (cfg) { appliquerReglages(cfg); $("reglages").open = false; $("onboarding").hidden = true; ecrirePreferenceLocale("multisportOnboardingDone", "true"); allerAujourdhui(); afficher(); }
    else { plan=[]; $("plan").innerHTML=""; $("export-calendrier").hidden=true; $("zone-progression").classList.add("cache"); $("navigation").classList.add("cache"); $("reglages").open=false; }
    window.dispatchEvent(new Event("plan-data-changed"));
    window.dispatchEvent(new CustomEvent("hiit-profile-loaded", {detail:hiitData}));
  }
};
function copieSaine(value) {
  if (Array.isArray(value)) return value.map(copieSaine);
  if (!value || typeof value !== "object") return value;
  const out = Object.create(null);
  Object.keys(value).forEach(key => {
    if (["__proto__", "constructor", "prototype"].includes(key)) return;
    out[key] = copieSaine(value[key]);
  });
  return out;
}

function lireJournalDepuis(source) {
  source = objetSain(source); const resultat=Object.create(null);
  Object.keys(source).forEach(k=>{if(["__proto__","constructor","prototype"].includes(k))return;const v=source[k]; resultat[k]=v&&typeof v==="object"&&!Array.isArray(v)?copieSaine(v):Object.create(null);});
  return resultat;
}

function nettoyerFormeJour(source) {
  const maintenant = new Date(); const limite = new Date(maintenant); limite.setDate(limite.getDate()-7);
  const resultat = {};
  Object.entries(source).forEach(([date, valeur]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !["fatigue","normal","forme"].includes(valeur)) return;
    const d = new Date(date+"T12:00:00"); if (d >= limite && d <= maintenant) resultat[date]=valeur;
  });
  return resultat;
}
function nettoyerBilanMatin(source) {
  const out = {};
  for (const [date,v] of Object.entries(source||{})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !v || typeof v!=="object" || Array.isArray(v)) continue;
    if (!["fatigue","normal","forme"].includes(v.forme) || !["bonne","mauvaise"].includes(v.sommeil) || typeof v.douleur!=="boolean") continue;
    out[date]={forme:v.forme,sommeil:v.sommeil,douleur:v.douleur,alleger:v.alleger===true};
  }
  return out;
}
function raisonsBilanMatin(b) {
  if (!b) return [];
  const reasons=[];
  if (b.forme==="fatigue") reasons.push("fatigue");
  if (b.sommeil==="mauvaise") reasons.push("mauvaise nuit");
  if (b.douleur) reasons.push("douleur signalée");
  return reasons;
}
function seanceVerrouilleePourMatin(jour,data) {
  if (data?.fait===true || data?.manquee===true || jour?.seanceVerrouillee) return true;
  const date=ecrireDate(jour.date);
  return Object.entries(journal).some(([k,v])=>k.startsWith(date+"|") && v && typeof v==="object" && Object.keys(v).some(key=>!['fait','manquee'].includes(key)&&v[key]!=null&&v[key]!==''&&v[key]!==false));
}
function appliquerAllegementMatin(jour,bilan) {
  if (!jour || !bilan?.alleger) return jour;
  if (["tournoi_simple","tournoi_double"].includes(jour.type)) return {...jour,type:"repos",exos:[],dplus:0,adaptationMatin:true};
  const copie=applyFormeJour(ecrireDate(jour.date),"fatigue",jour,false);
  return copie ? {...copie,adaptationMatin:true}:jour;
}
function sauverBilanMatin() { bilanMatin=nettoyerBilanMatin(bilanMatin); ecrire(CLE_BILAN_MATIN,bilanMatin); window.dispatchEvent(new Event("plan-data-changed")); }

function nettoyerDouleurs(source) {
  const out={};
  Object.entries(source).forEach(([cle, liste]) => {
    if (!Array.isArray(liste)) return;
    out[cle]=liste.filter(x=>x&&typeof x==="object"&&typeof x.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&typeof x.zone==="string"&&x.zone.length<=40&&Number.isInteger(Number(x.intensite))&&Number(x.intensite)>=1&&Number(x.intensite)<=10&&typeof x.note==="string"&&x.note.length<=200).map(x=>({date:x.date,zone:x.zone.trim().slice(0,40),intensite:Number(x.intensite),note:x.note.slice(0,200)}));
    if(!out[cle].length) delete out[cle];
  }); return out;
}
function applyFormeJour(date, forme, seance, enregistrer=true) {
  if (!date || !["fatigue","normal","forme"].includes(forme)) return seance;
  if(enregistrer){formeJour[date]=forme;ecrire(CLE_FORME,formeJour);}
  const original=seance || plan.flatMap(s=>s.jours).find(j=>ecrireDate(j.date)===date);
  if(!original) return null;
  const copie=JSON.parse(JSON.stringify(original));
  if(forme==="fatigue") copie.exos=copie.exos.map(e=>({...e,duree:Math.max(0,Math.round((Number(e.duree)||0)*0.8/60)*60)}));
  return copie;
}
function alerteDouleur(source= douleurs, aujourdhui=ecrireDate(new Date())) {
  const debut=new Date(aujourdhui+"T12:00:00"); debut.setDate(debut.getDate()-2); const min=debut.toISOString().slice(0,10);
  const rec=[]; Object.entries(source||{}).forEach(([cle,liste])=>(Array.isArray(liste)?liste:[]).forEach(x=>{if(x.date>=min&&x.date<=aujourdhui)rec.push({...x,cle});}));
  const zones={}; rec.forEach(x=>{const z=x.zone.toLocaleLowerCase("fr-FR"); (zones[z]??=[]).push(x);});
  const forte=Object.values(zones).some(a=>a.filter(x=>x.intensite>=5).length>=2);
  return rec.length ? {niveau:forte?"forte":"vigilance",message:forte?"Douleurs répétées et marquées : adapte ou interromps l’effort et adapte l’effort; demande conseil à un professionnel qualifié si la douleur persiste, s’aggrave ou si des signes inhabituels apparaissent.":"Douleur signalée récemment : reste attentif et adapte l’effort si besoin.",entrees:rec} : null;
}
function sauverFormeDouleurs(){ecrire(CLE_FORME,formeJour);ecrire(CLE_DOULEURS,douleurs);}
function douleurSignaleePourJour(date) { return Object.values(douleurs||{}).some(liste=>Array.isArray(liste)&&liste.some(x=>x&&x.date===date)); }
function avertissementDouleurHTML(date, adapte=false) { if(!douleurSignaleePourJour(date)&&!adapte)return ""; return `<p class="alerte-douleur vigilance" role="status" aria-live="polite"><strong>${douleurSignaleePourJour(date)?"Douleur signalée : à adapter, ne pas forcer.":"Volume réduit après douleurs signalées deux jours consécutifs."}</strong> Réduis ou arrête l’effort selon ton état. Pour une douleur ou des signes persistants, qui s’aggravent ou inhabituels, demande conseil à un professionnel qualifié.</p>`; }
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const formatDate = d => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
function formatDuree(s) {
  const m = Math.floor(s / 60), r = s % 60;
  return !m ? `${r} s` : r ? `${m} min ${r} s` : `${m} min`;
}
function syncCalendarPreferences() {
  const time = $("calendrier-heure"), alarm = $("calendrier-rappel"), period = $("calendrier-periode");
  if (time) time.value = calendarPrefs.time;
  if (alarm) alarm.value = calendarPrefs.alarm;
  if (period) period.value = calendarPrefs.period;
}
function lirePreferenceLocale(cle) { try { return localStorage.getItem(cle); } catch { return null; } }
function ecrirePreferenceLocale(cle, valeur) { try { localStorage.setItem(cle, valeur); return true; } catch { return false; } }
function supprimerPreferenceLocale(cle) { try { localStorage.removeItem(cle); return true; } catch { return false; } }
function lire(cle, defaut) {
  try {
    const valeur = JSON.parse(lirePreferenceLocale(cle));
    return valeur == null ? defaut : valeur;
  } catch (err) { return defaut; }
}
function objetSain(valeur) {
  return valeur && typeof valeur === "object" && !Array.isArray(valeur) ? valeur : {};
}
function lireJournal() {
  const source = objetSain(lire(CLE_JOURNAL, {})), resultat = Object.create(null);
  Object.keys(source).forEach(k => {
    if (["__proto__", "constructor", "prototype"].includes(k)) return;
    const v = source[k];
    resultat[k] = v && typeof v === "object" && !Array.isArray(v) ? copieSaine(v) : Object.create(null);
  });
  return resultat;
}
function configSaine(source) {
  source = objetSain(source);
  const niveaux = ["debutant", "intermediaire", "avance"];
  return {
    natation: Number.isInteger(Number(source.natation)) && Number(source.natation) >= 0 && Number(source.natation) <= 6 ? Number(source.natation) : 0,
    natationActive: typeof source.natationActive === "boolean" ? source.natationActive : null,
    hiit: Number.isInteger(Number(source.hiit))&&Number(source.hiit)>=0&&Number(source.hiit)<=2?Number(source.hiit):0, hiitActive:typeof source.hiitActive==="boolean"?source.hiitActive:null,
    semaines: Math.min(52, Math.max(1, parseInt(source.semaines, 10) || 8)),
    niveau: niveaux.indexOf(source.niveau) >= 0 ? source.niveau : "intermediaire",
    course: typeof source.course === "string" ? source.course : "",
    badminton: ["aucun", "mardi", "jeudi", "deux"].indexOf(source.badminton) >= 0 ? source.badminton : "aucun",
    repos: Number.isInteger(Number(source.repos)) && Number(source.repos) >= 0 && Number(source.repos) <= 6 ? Number(source.repos) : 4,
    distance: typeof source.distance === "string" ? source.distance : "",
    goalDistanceKm: Number.isFinite(Number(source.goalDistanceKm)) ? Number(source.goalDistanceKm) : ({"5":5,"10":10,"21.1":21.1,"42.195":42.195,trail60:60,trail80:80,trail100:100,trail130:130}[source.distance] || 0),
    raceType: source.raceType === "trail" || String(source.distance).startsWith("trail") ? "trail" : "route",
    frequenceCourse: ["2", "3", "4"].includes(String(source.frequenceCourse)) ? String(source.frequenceCourse) : "4",
    // Champs historiques conservés en mémoire pour importer les anciens plans et sauvegardes.
    distRef: typeof source.distRef === "string" ? source.distRef : "5",
    chrono: typeof source.chrono === "string" ? source.chrono : "",
    paceSnapshot: source.paceSnapshot && typeof source.paceSnapshot === "object" && !Array.isArray(source.paceSnapshot) ? source.paceSnapshot : null,
    paceArchiveDone: source.paceArchiveDone === true,
    denivele: source.denivele == null ? "" : String(source.denivele),
    // Les anciens champs ultraExperience/experienceKm/weeklyKm sont ignorés; le volume est déduit du journal.
    debut: typeof source.debut === "string" && /^\d{4}-\d{2}-\d{2}$/.test(source.debut) ? source.debut : "",
    trailMaxLongMinutes: Math.min(600,Math.max(60,Number(source.trailMaxLongMinutes)||240)), trailWeekdayCapMinutes:Math.min(90,Math.max(30,Number(source.trailWeekdayCapMinutes)||60)), trailRecovery:["normal","fatigue","sommeil","courbatures"].includes(source.trailRecovery)?source.trailRecovery:"normal",
    materiel: Array.isArray(source.materiel) ? source.materiel.filter(x => typeof x === "string") : ["velo", "rameur", "corde", "boite"],
    fcMax: validerFCMax(source.fcMax),
    echanges: Array.isArray(source.echanges) ? source.echanges.filter(x => Array.isArray(x) && x.length === 2) : []
  };
}
let toastTimer = null;
function toast(message, type = "info") {
  const el = $("toast"); if (!el) return;
  el.textContent = message; el.className = `toast toast-${type}`; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}
function ouvrirPrompt({ titre, message = "", valeur = "", placeholder = "" }) {
  return new Promise(resolve => {
    const dlg = $("dialog-prompt"); if (!dlg?.showModal) return resolve(null);
    $("dialog-prompt-titre").textContent = titre; $("dialog-prompt-message").textContent = message;
    const input = $("dialog-prompt-valeur"); input.value = valeur; input.placeholder = placeholder;
    const onClose = () => { dlg.removeEventListener("close", onClose); resolve(dlg.returnValue === "ok" ? input.value.trim() : null); };
    dlg.addEventListener("close", onClose); dlg.showModal(); setTimeout(() => input.focus(), 50);
  });
}
function ouvrirConfirm({ titre, message, danger = false }) {
  return new Promise(resolve => {
    const dlg = $("dialog-confirm"); if (!dlg?.showModal) return resolve(false);
    $("dialog-confirm-titre").textContent = titre; $("dialog-confirm-message").textContent = message;
    const ok = dlg.querySelector('button[value="ok"]'); if (ok) ok.className = danger ? "danger" : "";
    const onClose = () => { dlg.removeEventListener("close", onClose); resolve(dlg.returnValue === "ok"); };
    dlg.addEventListener("close", onClose); dlg.showModal();
  });
}
const ecrituresEnAttente = new Map();
let timerEcriture = null;
let erreurStockageAffichee = false;
function flush() {
  clearTimeout(timerEcriture); timerEcriture = null;
  if (!ecrituresEnAttente.size) return;
  const enAttente = [...ecrituresEnAttente];
  for (const [cle] of enAttente) ecrituresEnAttente.delete(cle);
  try {
    for (let i = 0; i < enAttente.length; i++) {
      const [cle, valeur] = enAttente[i];
      try { localStorage.setItem(cle, valeur); }
      catch (err) {
        for (const [cleEnAttente, valeurEnAttente] of enAttente.slice(i)) {
          if (!ecrituresEnAttente.has(cleEnAttente)) ecrituresEnAttente.set(cleEnAttente, valeurEnAttente);
        }
        throw err;
      }
    }
    if (erreurStockageAffichee && $("message").textContent === "Sauvegarde impossible sur cet appareil (navigation privée ?). Réessaie sans fermer l’onglet.") $("message").textContent = "";
    erreurStockageAffichee = false;
    window.dispatchEvent(new Event("plan-data-changed"));
  } catch {
    erreurStockageAffichee = true;
    $("message").textContent = "Sauvegarde impossible sur cet appareil (navigation privée ?). Réessaie sans fermer l’onglet.";
  }
}
function ecrire(cle, v) {
  ecrituresEnAttente.set(cle, JSON.stringify(v));
  clearTimeout(timerEcriture); timerEcriture = setTimeout(flush, 250);
}
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
const entree = cle => { if (!journal[cle] || typeof journal[cle] !== "object") journal[cle] = {}; return journal[cle]; };
const statutJour = j => {
  const date = ecrireDate(j.date);
  const candidats = Object.entries(journal).filter(([k, v]) => k.startsWith(`${date}|`) && v && typeof v === "object");
  return candidats.find(([k]) => k === j.cle)?.[1] || candidats.find(([, v]) => v.fait || v.manquee)?.[1] || {};
};
const entreeJour = j => {
  const date = ecrireDate(j.date);
  const cleExistante = Object.keys(journal).find(k => k.startsWith(`${date}|`) && (journal[k]?.fait || journal[k]?.manquee));
  return entree(cleExistante || j.cle);
};
const sauverJournal = () => { ecrire(CLE_JOURNAL, journal); window.dispatchEvent(new Event("dashboard-data-changed")); };

function majProgression() {
  const seances = []; plan.forEach(s => s.jours.forEach(j => { if (j.type !== "repos") seances.push(j); }));
  const n = seances.filter(j => statutJour(j).fait).length;
  const pct = seances.length ? Math.round(100 * n / seances.length) : 0;
  const barre = $("progress-fill"); barre.className = `progress-fill progress-pct-${pct}`;
  const a = ajustement(journal);
  $("progress-texte").textContent = `${n} / ${seances.length} séances faites (${pct} %)` +
    (a < 1 ? " · Séances à venir allégées selon ton ressenti" : a > 1 ? " · Séances à venir un peu renforcées" : "");
}

function conseilAllure(type, date) {
  // Afficher uniquement les repères figés des séances d'un ancien plan sauvegardé.
  // Les séances futures et les nouveaux plans ne reçoivent plus de calcul d'allure.
  return cfg?.paceSnapshot?.[date]?.[type] || "";
}

// Liste des exercices : un bloc par exercice, avec une ligne de saisie par tour
function htmlExercices(j) {
  const blocs = [], vus = new Map();
  j.exos.forEach(e => {
    if (!e.id) {
      if (!/^(Repos|Pause)/.test(e.nom)) blocs.push({ simple: e });
    } else if (vus.has(e.base)) vus.get(e.base).tours.push(e);
    else { const b = { ex: e, tours: [e] }; vus.set(e.base, b); blocs.push(b); }
  });
  return blocs.map(b => {
    if (b.simple) return `<li class="exo">${esc(b.simple.nom)} <span class="gris">(${formatDuree(b.simple.duree)})</span></li>`;
    const e = b.ex, lib = trouverExo(e.id);
    const saisies = journal[j.cle]?.saisies || {};
    const perf = dernierePerf(journal, e.id, j.cle.slice(0, 10));
    const lignes = b.tours.map(t => {
      const k = `${t.id}#${t.tour}`, v = saisies[k] || {};
      return `<div class="tour"><label><input type="checkbox" data-k="${k}" data-champ="coche" ${v.coche ? "checked" : ""}> Tour ${t.tour}</label>
        ${t.reps ? `<input type="number" min="0" inputmode="numeric" placeholder="rép." aria-label="Répétitions, tour ${t.tour}" data-k="${k}" data-champ="reps" value="${esc(v.reps)}">
        <input type="text" placeholder="charge" aria-label="Charge, tour ${t.tour}" data-k="${k}" data-champ="charge" value="${esc(v.charge)}">` : ""}</div>`;
    }).join("");
    return `<li class="exo"><strong>${esc(e.nom)}</strong> <span class="gris">${b.tours.length} × ${e.objectif}</span>
      <p class="consigne">${esc(lib.consigne)}</p>
      ${perf ? `<p class="perf">La fois précédente (${formatDate(lireDate(perf.date))}) : ${[perf.reps && esc(perf.reps) + " rép.", perf.charge && esc(perf.charge)].filter(Boolean).join(", ")}</p>` : ""}
      ${lignes}<button class="petit changer" data-base="${e.base}">🔄 Changer</button></li>`;
  }).join("");
}

function dureeReelle(data) {
  const n = Number(data?.dureeReelleMinutes);
  return data?.dureeReelleMinutes != null && Number.isFinite(n) && n >= 0 && n <= 999 ? n : null;
}
function dplusReel(data) {
  const n = Number(data?.dplus);
  return data?.dplus != null && Number.isInteger(n) && n >= 0 && n <= 9999 ? n : null;
}
function distanceReelle(data) {
  const n = Number(data?.distanceReelleKm);
  return data?.distanceReelleKm != null && Number.isFinite(n) && n >= 0 && n <= 999.9 && Number.isInteger(n * 10) ? n : null;
}
function htmlDureeReelle(j, data, prefix = "", distanceDesactivee = false) {
  const total = j.exos.reduce((t, e) => t + e.duree, 0);
  const estimee = Math.min(600, Math.max(0, Math.round(total / 60)));
  const reelle = dureeReelle(data), distance = distanceReelle(data), date = ecrireDate(j.date), courseAPied = TYPES_COURSE_A_PIED.has(j.type);
  const dplus = courseAPied ? dplusReel(data) : null;
  const prevu = courseAPied && Number.isInteger(Number(j.dplus)) && Number(j.dplus) > 0 ? Number(j.dplus) : null;
  return `<div class="duree-reelle"><label for="${prefix}duree-reelle-${date}">Durée réelle (min)</label><input id="${prefix}duree-reelle-${date}" class="duree-reelle-input" type="number" min="0" max="999" step="1" inputmode="numeric" data-date="${date}" value="${reelle == null ? "" : reelle}" placeholder="${estimee}" aria-label="Durée réelle en minutes">${reelle == null ? "" : `<span class="duree-reelle-affichee">Durée réelle : ${reelle} min</span>`}<button type="button" class="petit effacer-duree" data-date="${date}" ${reelle == null ? "disabled" : ""}>Effacer</button>${j.type === "tournoi_simple" || j.type === "tournoi_double" ? "" : `<label for="${prefix}distance-reelle-${date}">Kilométrage réalisé (km)</label><input id="${prefix}distance-reelle-${date}" class="distance-reelle-input" type="number" min="0" max="999.9" step="0.1" inputmode="decimal" data-date="${date}" value="${distance == null ? "" : distance}" aria-label="Kilométrage réalisé en kilomètres" ${distanceDesactivee ? "disabled" : ""}>${distance == null ? "" : `<span class="distance-reelle-affichee">${distance.toFixed(1).replace(".", ",")} km</span>`}<button type="button" class="petit effacer-distance" data-date="${date}" ${distance == null || distanceDesactivee ? "disabled" : ""}>Effacer</button>`}${courseAPied ? `<label for="${prefix}dplus-reel-${date}">Dénivelé positif réel (m)</label><input id="${prefix}dplus-reel-${date}" class="dplus dplus-reel-input" type="number" min="0" max="9999" step="1" inputmode="numeric" data-date="${date}" value="${dplus == null ? "" : dplus}" aria-label="Dénivelé positif réel en mètres" aria-describedby="${prefix}aide-dplus-${date}">${prevu == null ? "" : `<span class="dplus-prevu">D+ prévu : ${prevu} m</span>`}${dplus == null ? "" : `<span class="dplus-affiche">D+ réel : ${dplus} m</span>`}<small class="aide-dplus" id="${prefix}aide-dplus-${date}">D+ : dénivelé positif cumulé, soit la somme des montées. Valeur réelle optionnelle, entière, de 0 à 9 999 m.</small><button type="button" class="petit effacer-dplus" data-date="${date}" ${dplus == null ? "disabled" : ""}>Effacer</button>` : ""}</div>`;
}
function htmlZonesFC() { const fc=validerFCMax(cfg?.fcMax); if(!fc)return `<p class="aide-sport fc-zones">Zones d’effort indisponibles : saisis une FC max mesurée dans « Mes réglages ». Aucune valeur n’est estimée. Adapte l’effort et consulte un professionnel qualifié en cas de douleur persistante, aggravée ou inhabituelle.</p>`; return `<details class="fc-zones"><summary>Zones d’effort indicatives · FC max ${fc} bpm</summary><p>Repères en pourcentage de la FC max saisie; ce ne sont pas des objectifs obligatoires. Adapte l’effort à tes sensations.</p><ul>${zonesFCMax(fc).map(z=>`<li><strong>${z.nom} (${z.pourcentage})</strong> : ${z.minBpm}–${z.maxBpm} bpm</li>`).join("")}</ul><small>Ces repères ne constituent pas un avis médical. Consulte un professionnel qualifié en cas de douleur persistante, aggravée ou inhabituelle.</small></details>`; }
function htmlJour(j, semaine) {
  const info = TYPES[j.type], data = statutJour(j);
  const total = j.exos.reduce((t, e) => t + e.duree, 0);
  const date = ecrireDate(j.date), aujourdhui = date === ecrireDate(new Date());
  const allure = conseilAllure(j.type, date);
  let d = avertissementDouleurHTML(date, j.douleurAdapter || j.douleurRepetee) + `<p><em>${info.desc}</em>${info.effort ? `<br><span class="gris">Effort : ${info.effort}</span>` : ""}</p>`;
  if (j.douleurSignalee && j.seanceVerrouillee) d += `<p class="alerte-douleur vigilance"><strong>Séance conservée (verrouillée) : le signalement de douleur ne la reprogramme ni ne l’allège automatiquement.</strong> Adapte l’effort selon ton état; demande conseil à un professionnel qualifié si la douleur persiste, s’aggrave ou si des signes inhabituels apparaissent. L’adaptation automatique des séances futures est une règle logicielle heuristique, pas une validation médicale.</p>`;
  if (["endurance","fractionne","seuil","sortie_longue","cotes","enchainement","badminton","tournoi_simple","tournoi_double","natation","velo","rameur"].includes(j.type)) d += htmlZonesFC();
  if (j.type === "hiit") d += window.HIIT?.plannedCardHtml?.(hiitData,j) || `<article class="hiit-card"><strong>⚡ Séance HIIT validée</strong><p>Durée et cibles visibles dans le catalogue HIIT.</p></article>`;
  if (allure) d += `<p class="perf">${esc(allure)}</p>`;
  if (TYPES_COURSE_A_PIED.has(j.type) && Number.isInteger(Number(j.dplus)) && Number(j.dplus) > 0)
    d += `<p class="perf">D+ prévu : ${Number(j.dplus)} m <abbr title="Dénivelé positif cumulé">D+</abbr> <small>(heuristique progressive, pas un objectif validé)</small></p>`;
  if (j.type === "sortie_longue" && OBJECTIFS[cfg.distance]?.trail && !Number(cfg.denivele)) d += `<p class="aide-sport">D+ non renseigné : saisis le dénivelé de la course dans Mes réglages pour afficher un repère progressif. Aucun dénivelé n’est inventé.</p>`;
  if (TYPES_COURSE_A_PIED.has(j.type) && dplusReel(data) != null)
    d += `<p class="perf">D+ réel saisi : ${dplusReel(data)} m <abbr title="Dénivelé positif cumulé">D+</abbr></p>`;
  if (["sortie_longue", "enchainement"].includes(j.type) && total >= 5400)
    d += `<p class="consigne">🥤 Sortie de plus de 1 h 30 : emporte eau et ravitaillement, et teste ce que tu prendras le jour de la course. Vérifie aussi ton matériel (sac, chaussures, lampe).</p>`;
  if (j.exos.length) d += `<ol class="exos">${htmlExercices(j)}</ol>
    <p><strong>Durée estimée : ${formatDuree(Math.round(total / 60) * 60)}</strong>${dureeReelle(data) == null ? "" : ` · <strong>Durée réelle : ${dureeReelle(data)} min</strong>`}</p>
    ${htmlDureeReelle(j, data)}
    <button class="lancer">▶ Lancer le minuteur</button>`;
  else if (j.type !== "repos") d += htmlDureeReelle(j, data);
  if (j.type === "pliometrie") d += `<p class="alerte"><strong>⚠️ Sécurité :</strong> commence par la boîte la plus basse, vérifie sa stabilité, réceptionne en douceur et redescends en marchant.</p>`;
  if (j.type === "tournoi_simple" || j.type === "tournoi_double")
    d += `<button type="button" class="petit annuler-tournoi" data-annuler-tournoi="${date}" aria-label="Annuler le tournoi du ${date}">Annuler ce tournoi</button>`;
  if (j.type !== "repos") {
    d += `<label class="fait"><input type="checkbox" class="seance-faite" data-date="${date}" ${data.fait ? "checked" : ""}> Séance faite</label>
      <label class="manquee"><input type="checkbox" class="seance-manquee" data-date="${date}" ${data.manquee ? "checked" : ""}> Séance non réalisée</label>`;
    if (data.manquee) d += `<label class="raison-manquee">Raison<select class="raison" data-date="${date}">${["", "Fatigue", "Manque de temps", "Blessure / douleur", "Météo", "Autre"].map(r => `<option value="${esc(r)}" ${data.raison === r ? "selected" : ""}>${r || "—"}</option>`).join("")}</select></label>`;
    if (data.fait) d += `<label class="rpe-saisie"><abbr title="Évaluation subjective de l’effort, de 1 à 10">RPE (1–10)</abbr><input type="number" min="1" max="10" step="1" inputmode="numeric" class="saisie-rpe" data-date="${date}" value="${esc(data.rpe)}" aria-label="RPE de la séance, de 1 à 10" aria-describedby="aide-rpe-${date}"><small id="aide-rpe-${date}">Évalue l’effort ressenti de 1 (très facile) à 10 (maximal).</small></label><div class="ressenti" role="group" aria-label="Ressenti">Ressenti : ${["facile", "correct", "dur"].map(r =>
      `<button class="petit note" data-note="${r}" aria-pressed="${data.ressenti === r}">${r}</button>`).join("")}</div>
      <button class="petit partager">📤 Partager</button>`;
  }
  const deplacable = !data.fait && j.type !== "course" && !(cfg.course && ecartJours(j.date, lireDate(cfg.course)) <= 6);
  if (deplacable && j.type !== "natation") {
    const autres = semaine.jours.filter(x => x !== j && x.type !== "course" && x.type !== "natation" && !journal[x.cle]?.fait
      && !(cfg.course && ecartJours(x.date, lireDate(cfg.course)) <= 6));
    d += `<label class="deplacer">Échanger avec un autre jour<select class="echanger"><option value="">Choisir…</option>${autres.map(x =>
      `<option value="${ecrireDate(x.date)}">${x.jour} (${TYPES[x.type].nom})</option>`).join("")}</select></label>`;
  }
  const nages = Object.entries(journal).filter(([cle, v]) => v?.sportLibre === "natation" && cle.split("|")[1] === date);
  const detailsNages = nages.map(([cle, v]) => `<p class="nage-faite"><strong>🏊 Nage faite</strong> · ${esc(v.dureeMinutes)} min${Number(v.distanceMetres) > 0 ? ` · ${esc(v.distanceMetres)} m` : ""} <button type="button" class="petit" data-supprimer-nage="${esc(cle)}">Supprimer</button></p>`).join("");
  const hiits=Object.entries(journal).filter(([k,v])=>v?.sportLibre==="hiit"&&k.split("|")[1]===date);const hiitHtml=hiits.map(([k,v])=>`<p class="hiit-fait">⚡ HIIT · ${esc(v.sport)}${v.protocole?` · ${esc(v.protocole)}`:""} · ${esc(v.dureeMinutes)} min${v.rpe?` · RPE ${esc(v.rpe)}`:""} <button type="button" class="petit" data-supprimer-hiit="${esc(k)}">Supprimer</button></p>`).join("");
  d += `${detailsNages}${hiitHtml}<div class="actions-sport-jour"><button type="button" class="petit j-ai-nage" data-date-nage="${date}">🏊 J'ai nagé</button><button type="button" class="petit j-ai-hiit" data-date-hiit="${date}">⚡ J'ai fait du HIIT</button><button type="button" class="petit ouvrir-etirements" data-date-etirements="${date}" aria-controls="espace-etirements">🧘 Étirements</button></div>`;
  const douleursJour=douleurs[j.cle]||[];
  d += `<div class="douleurs-seance"><button type="button" class="petit signaler-douleur" data-cle="${esc(j.cle)}" data-date="${date}">Signaler une douleur</button>${douleursJour.map((x,i)=>`<p class="douleur-item">${esc(x.zone)} · ${x.intensite}/10${x.note?` · ${esc(x.note)}`:""} <button type="button" class="petit supprimer-douleur" data-cle="${esc(j.cle)}" data-index="${i}">Supprimer</button></p>`).join("")}</div>`;
  const etirementsFaits = journalEtirements[date]?.fait === true;
  return `<details class="jour type-${j.type}${data.fait ? " faite" : ""}${data.manquee ? " manquee" : ""}${etirementsFaits ? " etirements-faits" : ""}${aujourdhui ? " aujourdhui" : ""}" data-date="${date}" ${ouverts.has(date) ? "open" : ""}>
    <summary><strong>${j.jour} ${formatDate(j.date)}</strong> : ${info.nom}${etirementsFaits ? ' <span class="indicateur-etirements" title="Étirements faits">🧘✓</span>' : ""}</summary><div class="detail">${j.adaptationMatin?`<p class="matin-allegement"><strong>Allègement confirmé.</strong> ${esc(j.raisonMatin||"Séance adaptée aujourd’hui.")}</p>`:""}${d}</div></details>`;
}

// Alerte dès deux jours intenses consécutifs
function alerteIntensite(s) {
  let suite = 0;
  const joursCharge = new Set([...INTENSES, "sortie_longue", "enchainement", "pliometrie", "corde"]);
  return s.jours.some(j => (suite = joursCharge.has(j.type) ? suite + 1 : 0) >= 2)
    ? `<p class="alerte">⚠️ Deux jours intenses consécutifs : vérifie l’espacement et adapte selon ton état. Cette alerte heuristique n’évalue pas ton risque individuel. Les activités libres non enregistrées ne sont pas prises en compte.</p>` : "";
}

// Bilan de la semaine : prévu et réalisé
function bilan(s) {
  const seances = s.jours.filter(j => j.type !== "repos" && j.type !== "course");
  const faites = seances.filter(j => statutJour(j).fait);
  const minutes = liste => Math.round(liste.reduce((t, j) => {
    const data = statutJour(j), reelle = data.fait ? dureeReelle(data) : null;
    return t + (reelle == null ? j.exos.reduce((u, e) => u + e.duree, 0) / 60 : reelle);
  }, 0));
  const notes = ["facile", "correct", "dur"]
    .map(r => [r, faites.filter(j => statutJour(j).ressenti === r).length])
    .filter(([, n]) => n).map(([r, n]) => `${n} ${r}`);
  const dplusSemaine = s.jours.filter(j => TYPES_COURSE_A_PIED.has(j.type)).reduce((t, j) => t + (dplusReel(statutJour(j)) ?? 0), 0);
  const nNatation = s.jours.filter(j => j.type === "natation").length;
  const lundi = ecrireDate(s.date), dimanche = ecrireDate(ajouterJours(s.date, 6));
  const nagesLibres = Object.entries(journal).filter(([cle, v]) => v?.sportLibre === "natation" && cle.split("|")[1] >= lundi && cle.split("|")[1] <= dimanche).map(([, v]) => v);
  const dureeNages = nagesLibres.reduce((t, v) => t + (Number(v.dureeMinutes) || 0), 0);
  const hiitsLibres=Object.entries(journal).filter(([k,v])=>v?.sportLibre==="hiit"&&k.split("|")[1]>=lundi&&k.split("|")[1]<=dimanche).map(([,v])=>v); const dureeHiit=hiitsLibres.reduce((t,v)=>t+(Number(v.dureeMinutes)||0),0);
  return `<div class="bilan"><strong>Bilan de la semaine</strong>
    <progress max="${seances.length || 1}" value="${faites.length}" aria-label="Séances faites cette semaine"></progress>
    ${faites.length} / ${seances.length} séances · ${formatDuree(minutes(faites) * 60)} réalisées (réelle si saisie, sinon estimée) sur ${formatDuree(minutes(seances) * 60)} estimées
    ${dplusSemaine ? `<br>⛰️ D+ réel saisi cette semaine : ${dplusSemaine} m` : ""}
    ${nNatation ? `<br>🏊 Natation prévue : ${nNatation} séance(s)` : ""}
    ${nagesLibres.length ? `<br>🏊 Nage(s) enregistrée(s) : ${nagesLibres.length} · ${formatDuree(dureeNages * 60)}` : ""}
    ${hiitsLibres.length ? `<br>⚡ HIIT enregistré(s) : ${hiitsLibres.length} · ${formatDuree(dureeHiit*60)}` : ""}
    ${notes.length ? `<br>Ressenti : ${notes.join(", ")}` : ""}</div>`;
}

// Réévaluation hebdomadaire du badminton et de la natation
function htmlBadminton(s) {
  const lundi=ecrireDate(s.date),fin=ecrireDate(s.jours?.[6]?.date || s.date),entree=Object.entries(tournoisSem).find(([date])=>date>=lundi&&date<=fin),dateEnregistree=entree?.[0]||"",tournoi=entree?.[1]||{};
  const opt=(v,t,sel)=>`<option value="${v}" ${sel===v?"selected":""}>${t}</option>`;
  const date=datesTournoisBrouillon[lundi]??dateEnregistree;
  const type=choixTournoisBrouillon[lundi]??(tournoi.type||"");
  const duree=Number.isInteger(Number(tournoi.duree))?tournoi.duree:150;
  return `<label class="bad-semaine-wrap">🏸 Badminton cette semaine<select class="bad-semaine" data-lundi="${lundi}">${opt("aucun","Aucun",s.badminton)}${opt("mardi","Mardi",s.badminton)}${opt("jeudi","Jeudi",s.badminton)}${opt("deux","Mardi et jeudi",s.badminton)}</select></label><fieldset class="tournois-weekend"><legend>Tournoi de badminton — date libre</legend><label>Type<select class="tournoi-type" data-lundi="${lundi}">${opt("","Aucun tournoi",type)}${opt("simple","Simple",type)}${opt("double","Double",type)}</select></label><label>Date réelle<input class="tournoi-date" data-lundi="${lundi}" type="date" value="${date}" aria-label="Date réelle du tournoi"></label><label>Durée du tournoi (min)<input class="tournoi-duree" data-lundi="${lundi}" type="number" min="15" max="600" step="5" value="${duree}" aria-label="Durée du tournoi en minutes"></label><small>Choisis librement la date et le type Simple ou Double. Durée par défaut : 150 min, modifiable.</small><button type="button" class="petit enregistrer-tournois" data-lundi="${lundi}">Enregistrer</button><small class="tournoi-date-retour" role="status" aria-live="polite">${retoursDatesTournois.has(lundi)?"Tournoi enregistré.":""}</small></fieldset>`;
}

function htmlNatation(s) {
  const cle = ecrireDate(s.date), explicite = Object.prototype.hasOwnProperty.call(natJoursSem, cle);
  const joursAuto = s.jours.filter(j => j.type === "natation").map(j => j.date.getDay() === 0 ? 6 : j.date.getDay() - 1);
  const actuel = explicite ? (Array.isArray(natJoursSem[cle]) ? natJoursSem[cle] : []) : null;
  const noms = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const choix = [];
  for (let masque = 0; masque < 128; masque++) {
    const jours = noms.map((_, i) => i).filter(i => masque & (1 << i));
    if (!jours.length) continue;
    const libelle = jours.length === 1 ? noms[jours[0]] : jours.length === 2 ? `${noms[jours[0]]} et ${noms[jours[1]].toLowerCase()}` : jours.slice(0,-1).map(i=>noms[i]).join(", ") + " et " + noms[jours[jours.length-1]].toLowerCase();
    choix.push(`<option value="${jours.join(",")}" ${explicite && jours.join(",") === actuel.join(",") ? "selected" : ""}>${libelle}</option>`);
  }
  const autoSel = !explicite ? "selected" : "";
  const aucunSel = explicite && !actuel.length ? "selected" : "";
  const jourAutoLabel = joursAuto.length ? `Automatique (${joursAuto.length} séance${joursAuto.length>1?"s":""})` : "Automatique (aucune séance)";
  return `<label class="nat-semaine-wrap">🏊 Natation cette semaine
    <select class="nat-semaine" data-lundi="${cle}"><option value="auto" ${autoSel}>${jourAutoLabel}</option><option value="aucun" ${aucunSel}>Aucun jour</option>${choix.join("")}</select></label>`;
}

function natationActive() {
  if (cfg?.natationActive === true) return true;
  if (cfg?.natationActive === false) return false;
  return Number(cfg?.natation) > 0 || Object.values(natSem).some(n => Number(n) > 0);
}

function htmlHiit(s) {
  if (!hiitActif()) return "";
  const cle=ecrireDate(s.date), actual=s.jours.map((j,i)=>j.type==="hiit"?i:-1).filter(i=>i>=0);
  const requested=Math.max(0,Math.min(2,Number(hiitSem[cle]??cfg?.hiit??0)));
  const hist=[...hiitData.historique,...Object.values(journal).filter(v=>v?.sportLibre==="hiit")];
  const logged=hist.filter(x=>{const d=String(x.date||"").slice(0,10);return d>=cle&&d<=ecrireDate(ajouterJours(lireDate(cle),6));}).length;
  const remaining=Math.max(0,Math.min(2-actual.length,requested-actual.length,2-logged));
  let refused={};try{refused=JSON.parse(lirePreferenceLocale("hiitPropositionsRefuseesV1")||"{}");}catch{}
  const candidates=window.HIIT?.proposeSlots((s.hiitDisponibles||[]).filter(i=>!(refused[cle]||[]).includes(i)),remaining,actual,logged)||[];
  const proposals=candidates.map(i=>`<div class="hiit-proposition"><strong>Proposition HIIT : ${s.jours[i].jour} ${formatDate(s.jours[i].date)}</strong><button type="button" class="hiit-proposal-accept" data-lundi="${cle}" data-jour="${i}">Valider</button><button type="button" class="hiit-proposal-refuse" data-lundi="${cle}" data-jour="${i}">Autre jour</button></div>`).join("");
  const status=actual.length?`<p class="hiit-proposition hiit-confirmee">${actual.length} séance(s) HIIT validée(s) cette semaine.</p>`:logged?`<p class="hiit-proposition">Récupération : ${logged} séance HIIT déjà réalisée(s), maximum deux.</p>`:!candidates.length?`<p class="hiit-proposition">Aucun créneau compatible détecté avec les contraintes de récupération.</p>`:"";
  return `${status}${proposals}<label class="hiit-semaine-wrap">⚡ Séances HIIT souhaitées<select class="hiit-count-semaine" data-lundi="${cle}"><option value="0" ${requested===0?"selected":""}>0 séance</option><option value="1" ${requested===1?"selected":""}>1 séance</option><option value="2" ${requested===2?"selected":""}>2 séances</option></select></label>`;
}
function hiitActif(){return cfg?.hiitActive===true||(cfg?.hiitActive==null&&(Number(cfg?.hiit)>0||Object.values(hiitSem).some(n=>Number(n)>0)||Object.keys(hiitJoursSem).length>0));}

function htmlSemaine(s, i) {
  let titre = `Semaine ${s.numero} / ${plan.length}`;
  if (s.allege) titre += " (allégée)";
  if (s.affutage && !s.estCourse) titre += " (affûtage)";
  if (s.estCourse) titre += " 🎯";
  const toutOuvert = s.jours.length > 0 && s.jours.every(j => ouverts.has(ecrireDate(j.date)));
  return `<article class="semaine${s.estCourse ? " semaine-course" : ""}" data-s="${i}">
    <h3>${titre} <span class="gris">Dès le ${formatDate(s.date)}</span></h3>
    <button type="button" class="petit tout-deplier" aria-controls="jours-semaine-${i}" aria-expanded="${toutOuvert}">${toutOuvert ? "Tout replier" : "Tout déplier"}</button>
    <div class="legende-sports"><span class="leg-badminton">🏸 Badminton · intense</span>${natationActive() ? '<span class="leg-natation">🏊 Natation · cardio</span>' : ""}${hiitActif()?'<span class="leg-hiit">⚡ HIIT · intense</span>':""}</div>
    ${s.trailCharge ? `<p class="aide-sport">Trail · course ${Math.round(dureeSemaine(s)/60)} min · longue ${tempsTxt(dureeLongue(s))} · D+ ${dplusSemaine(s)} m. Enchaînement samedi-dimanche possible. Après très mauvaise nuit ou courbatures inhabituelles, réduire/supprimer intensité et valider une réduction; douleur croissante/persistante : arrêt et consulter un professionnel qualifié si cela persiste, s’aggrave ou s’accompagne de signes inhabituels.</p>` : ""}${s.ultra ? `<p class="aide-sport ultra-conseil">Progression ultra (heuristique, non une garantie) : volume visé ${s.ultra.cibleKm} km/semaine; plafond prudent affiché ${s.ultra.plafondKm} km${s.ultra.volumeDerive ? " (volume récent dérivé du journal)" : ""}. ${s.ultra.plafondKm < s.ultra.cibleKm ? "Objectif réduit : la charge récente ne soutient pas une hausse plus rapide; évite de rattraper les kilomètres." : ""} Sortie longue ${s.ultra.longMinutes ? Math.floor(s.ultra.longMinutes/60)+" h "+(s.ultra.longMinutes%60 ? (s.ultra.longMinutes%60)+" min" : "") : "repos avant course"}${s.ultra.secondMinutes ? ` + enchaînement samedi ${Math.floor(s.ultra.secondMinutes/60)} h ${s.ultra.secondMinutes%60 ? s.ultra.secondMinutes%60+" min" : ""}` : ""}. ${s.badmintonConseil ? "Conseil : en semaines de gros volume, limite le badminton à une séance si possible; ton choix hebdomadaire n’est pas modifié." : ""}${s.ultra.offset===-6 ? " Option facultative : un trail de préparation de 40–50 km entre fin janvier et mi-février, seulement si la récupération et la charge le permettent; ce n’est pas requis." : ""} ${s.ultra.secondMinutes && Number(s.frequenceCourseDemandee) > 0 && s.frequenceCourseObtenue > Number(s.frequenceCourseDemandee) ? `Pour conserver le week-end en deux sorties, ${s.frequenceCourseObtenue} séances course sont nécessaires cette semaine; cela dépasse la fréquence choisie (${s.frequenceCourseDemandee}).` : ""}${s.ultra.secondMinutes && s.frequenceCourseObtenue < 2 ? "Les jours verrouillés/contraintes empêchent de placer les deux sorties du week-end." : ""}</p>` : ""}${s.frequenceCourseDemandee !== "auto" && Number(s.frequenceCourseObtenue) !== Number(s.frequenceCourseDemandee) ? `<p class="alerte">Fréquence demandée : ${esc(s.frequenceCourseDemandee)} sorties; ${s.frequenceCourseObtenue} générée(s) en raison des séances verrouillées ou des contraintes de placement. Vérifie le plan avant de t’entraîner.</p>` : ""}${htmlBadminton(s)}${natationActive() ? htmlNatation(s) : ""}${hiitActif()?htmlHiit(s):""}${hiitActif()&&s.hiitDemandee>s.hiitJours.length?`<p class="alerte">HIIT : ${s.hiitJours.length} placé(s) sur ${s.hiitDemandee} demandé(s), récupération requise.</p>`:""}${natationActive() && s.natationDemandee > s.jours.filter(j => j.type === "natation").length ? `<p class="alerte">Natation : ${s.jours.filter(j => j.type === "natation").length} séance(s) placée(s) sur ${s.natationDemandee} demandée(s), faute de jours libres respectant repos et espacement des efforts.</p>` : ""}${alerteIntensite(s)}${bilan(s)}<div class="jours-semaine" id="jours-semaine-${i}">${s.jours.map(j => htmlJour(j, s)).join("")}</div></article>`;
}

function afficher() {
  if (!cfg) { $("export-calendrier").hidden = true; return; }
  const maintenant = new Date();
  const aujourdHui = ecrireDate(maintenant);
  const preservations = {};
  const aDesDonnees = v => !!v && typeof v === "object" && Object.keys(v).some(k => !["fait", "manquee"].includes(k) && v[k] != null && v[k] !== "" && v[k] !== false);
  // Garder en mémoire uniquement les séances faites ou avec des saisies réelles.
  // Les simples instantanés prévisionnels ne verrouillent jamais les futures séances.
  plan.flatMap(semaine => semaine.jours || []).forEach(j => {
    const date = ecrireDate(j.date), data = statutJour(j);
    if (data.fait === true || Object.entries(journal).some(([k,v]) => k.startsWith(`${date}|`) && aDesDonnees(v))) {
      preservations[date] = JSON.parse(JSON.stringify({ jour: j.jour, date: j.date, cle: j.cle, type: j.type, exos: j.exos, dplus: j.dplus }));
    }
  });
  planHistorique = preservations;
  ecrire(CLE_PLAN_HISTORIQUE, planHistorique);
  plan = genererPlan(cfg, journal, maintenant, badSem, natSem, natJoursSem, hiitSem, hiitJoursSem, hiitData.historique, true, planHistorique, douleurs, tournoisSem);
  if (!plan.length) { $("export-calendrier").hidden = true; return; }
  $("export-calendrier").hidden = false;
  semaineVue = Math.min(Math.max(0, semaineVue), plan.length - 1);
  const semaineVueAffichee=JSON.parse(JSON.stringify(plan[semaineVue]));
  semaineVueAffichee.jours=semaineVueAffichee.jours.map(j=>{const date=ecrireDate(j.date),b=bilanMatin[date];if(b?.alleger&&!seanceVerrouilleePourMatin(j,statutJour(j))){const out=appliquerAllegementMatin(j,b);out.raisonMatin=b.raison||`Séance adaptée après ${raisonsBilanMatin(b).join(", ")}.`;return out;}return j;});
  $("plan").innerHTML = htmlSemaine(semaineVueAffichee, semaineVue);
  ["zone-progression", "navigation"].forEach(id => $(id).classList.remove("cache"));
  $("prec").disabled = semaineVue === 0;
  $("suiv").disabled = semaineVue === plan.length - 1;
  majProgression();
  afficherAujourdhui();
}

function annulerTournoi(date) {
  const jour = plan.flatMap(semaine => semaine.jours || []).find(j => ecrireDate(j.date) === date);
  if (!jour || !["tournoi_simple", "tournoi_double"].includes(jour.type) || !Object.hasOwn(tournoisSem, date)) return false;
  const data = statutJour(jour);
  const consigne = Object.entries(journal).some(([cle, valeur]) => cle.startsWith(`${date}|`) && valeur && typeof valeur === "object" && Object.keys(valeur).some(k => !["fait", "manquee"].includes(k) && valeur[k] != null && valeur[k] !== "" && valeur[k] !== false));
  if (jour.seanceVerrouillee || data.fait === true || consigne) {
    toast("Ce tournoi est déjà réalisé ou consigné; il est verrouillé et ne peut pas être annulé. Le journal est conservé.", "info");
    return false;
  }
  delete tournoisSem[date];
  for(const [lundi,brouillon] of Object.entries(datesTournoisBrouillon)) if(brouillon===date)delete datesTournoisBrouillon[lundi];
  ecrire(CLE_TOURNOIS,tournoisSem);
  return true;
}

function afficherAujourdhui() {
  const contenu = $("auj-contenu"), titre = $("titre-auj"); if (!contenu || !titre) return;
  if (!cfg || !plan.length) { titre.textContent = "Aucun plan en cours"; contenu.innerHTML = `<p class="gris">Choisis un objectif et génère un plan pour commencer.</p>`; return; }
  const date = ecrireDate(new Date()), jour = plan.flatMap(s => s.jours).find(j => ecrireDate(j.date) === date);
  if (!jour) { titre.textContent = "Pas de séance aujourd'hui"; contenu.innerHTML = `<p class="gris">Repose-toi, la prochaine séance arrive bientôt.</p>`; return; }
  const info = TYPES[jour.type], data = statutJour(jour);
  titre.innerHTML = `${esc(info.nom)} <span class="gris">· ${esc(jour.jour)} ${esc(formatDate(jour.date))}</span>`;
  const objectif=$("mon-objectif");
  if (objectif) {
    const courseObjectif=plan.flatMap(s=>s.jours||[]).find(j=>j.type==="course");
    if (courseObjectif) {
      const d=ecrireDate(courseObjectif.date), reste=ecartJours(lireDate(ecrireDate(new Date())),lireDate(d));
      const km=Number(cfg.goalDistanceKm)||0, nom=km===5?"5 km":km===10?"10 km":km===21.1?"Semi-marathon":km===42.195?"Marathon":km>0?`${km} km${cfg.raceType==="trail"?" trail":""}`:"Forme générale";
      objectif.hidden=false; objectif.textContent=`🎯 ${nom} · ${formatDate(courseObjectif.date)} · J-${Math.max(0,reste)}`;
    } else { objectif.hidden=true; objectif.textContent=""; }
  }
  const bilan=bilanMatin[date]||{forme:formeJour[date]||"normal",sommeil:"bonne",douleur:false,alleger:false};
  const raisons=raisonsBilanMatin(bilan), adaptationPossible=jour.type!=="repos"&&jour.type!=="course"&&!seanceVerrouilleePourMatin(jour,data);
  const allegementActif=bilan.alleger&&!seanceVerrouilleePourMatin(jour,data);
  const jourAffiche=allegementActif?appliquerAllegementMatin(jour,bilan):jour;
  const infoAffiche=TYPES[jourAffiche.type]||info;
  titre.innerHTML = `${esc(infoAffiche.nom)} <span class="gris">· ${esc(jour.jour)} ${esc(formatDate(jour.date))}</span>`;
  const detailAllegement=allegementActif?`<p class="matin-allegement" role="status"><strong>Allègement confirmé.</strong> ${esc(bilan.raison||`Proposition liée à ${raisons.join(", ")}.`)} <button type="button" class="petit" id="matin-annuler-allegement">Annuler l’allègement</button></p>`:bilan.alleger?'<p class="matin-allegement" role="status">Séance déjà réalisée, consignée ou verrouillée : l’adaptation ne s’applique plus.</p>':"";
  const checkinHtml=`<section class="forme-jour checkin-matin" aria-labelledby="titre-checkin"><div><strong id="titre-checkin">Comment te sens-tu ce matin ?</strong><small>Quelques repères, sans score ni diagnostic.</small></div><div class="checkin-groupe" role="group" aria-label="État général"><button type="button" class="petit choix-forme ${bilan.forme==="forme"?"actif":""}" data-matin-forme="forme" aria-pressed="${bilan.forme==="forme"}">En forme</button><button type="button" class="petit choix-forme ${bilan.forme==="normal"?"actif":""}" data-matin-forme="normal" aria-pressed="${bilan.forme==="normal"}">Ça va</button><button type="button" class="petit choix-forme ${bilan.forme==="fatigue"?"actif":""}" data-matin-forme="fatigue" aria-pressed="${bilan.forme==="fatigue"}">Fatigué·e</button></div><div class="checkin-groupe" role="group" aria-label="Sommeil"><span>Sommeil</span><button type="button" class="petit ${bilan.sommeil==="bonne"?"actif":""}" data-matin-sommeil="bonne" aria-pressed="${bilan.sommeil==="bonne"}">Correct</button><button type="button" class="petit ${bilan.sommeil==="mauvaise"?"actif":""}" data-matin-sommeil="mauvaise" aria-pressed="${bilan.sommeil==="mauvaise"}">Mauvaise nuit</button></div><div class="checkin-groupe" role="group" aria-label="Douleur"><span>Douleur</span><button type="button" class="petit ${!bilan.douleur?"actif":""}" data-matin-douleur="false" aria-pressed="${!bilan.douleur}">Non</button><button type="button" class="petit ${bilan.douleur?"actif":""}" data-matin-douleur="true" aria-pressed="${bilan.douleur}">Oui</button></div><small class="checkin-conseil">Adapte l’effort. Pour une douleur persistante ou qui s’aggrave, ou des signes inhabituels, demande conseil à un professionnel qualifié.</small>${raisons.length?`<p class="checkin-proposition">${adaptationPossible?`Un allègement peut être proposé aujourd’hui (${esc(raisons.join(", "))}).`:`Aucun changement proposé : la séance du jour est déjà consignée, verrouillée ou non modifiable.`}</p>`:""}${raisons.length&&adaptationPossible&&!bilan.alleger?'<button type="button" class="petit" id="matin-proposer">Proposer une séance plus légère</button>':""}</section>`;
  contenu.innerHTML = `${checkinHtml}${detailAllegement}${avertissementDouleurHTML(date, jour.douleurAdapter || jour.douleurRepetee)}${douleursAlert?`<p class="alerte-douleur ${douleursAlert.niveau}" role="status" aria-live="polite">${esc(douleursAlert.message)}</p>`:""}<div class="forme-jour" role="group" aria-label="Séance du jour">${allegementActif?'<span class="badge-forme">Séance allégée</span>':""}</div><p>${infoAffiche.desc}</p>${infoAffiche.effort ? `<p class="gris">Effort : ${infoAffiche.effort}</p>` : ""}${TYPES_COURSE_A_PIED.has(jourAffiche.type) && Number.isInteger(Number(jourAffiche.dplus)) && Number(jourAffiche.dplus)>0 ? `<p class="perf">D+ prévu : ${Number(jourAffiche.dplus)} m <abbr title="Dénivelé positif cumulé">D+</abbr></p>` : ""}${jourAffiche.exos.length ? `<p><strong>${jourAffiche.exos.length} étapes · durée estimée ${formatDuree(jourAffiche.exos.reduce((t,e)=>t+e.duree,0))}${dureeReelle(data)==null?"":` · durée réelle ${dureeReelle(data)} min`}</strong></p>${htmlDureeReelle(jour,data,"auj-",jourAffiche.type === "tournoi_simple" || jourAffiche.type === "tournoi_double")}${jourAffiche.type === "tournoi_simple" || jourAffiche.type === "tournoi_double" ? '<small class="aide-sport">Le kilométrage n’est pas suivi pour un tournoi.</small>' : ""}` : (jourAffiche.type !== "repos" ? htmlDureeReelle(jour,data,"auj-") : "")}${jourAffiche.type === "hiit" && hiitActif() ? `${window.HIIT?.plannedCardHtml?.(hiitData,jourAffiche)||"<p>⚡ Séance HIIT validée aujourd’hui.</p>"}` : ""}<div class="aujourdhui-boutons">${jourAffiche.exos.length ? `<button type="button" class="petit" id="auj-lancer">▶ Lancer la séance</button>` : ""}${jour.type === "tournoi_simple" || jour.type === "tournoi_double" ? (allegementActif?"":`<button type="button" class="petit annuler-tournoi" id="auj-annuler-tournoi" aria-label="Annuler le tournoi du ${date}">Annuler ce tournoi</button>`) : ""}${jourAffiche.type !== "repos" ? `<button type="button" class="petit" id="auj-fait" ${data.fait ? "disabled" : ""}>${data.fait ? "✓ Faite" : "Marquer faite"}</button><button type="button" class="petit" id="auj-manquee" aria-pressed="${data.manquee === true}">${data.manquee ? "Annuler « Séance non réalisée »" : "Séance non réalisée"}</button>` : ""}<button type="button" class="petit" id="auj-etirements">🧘 Étirements${journalEtirements[date]?.fait ? " ✓" : ""}</button><button type="button" class="petit" id="auj-nage">🏊 J'ai nagé</button><button type="button" class="petit" id="auj-hiit">⚡ J'ai fait du HIIT</button><button type="button" class="petit signaler-douleur" id="auj-douleur">Signaler une douleur</button></div>${data.manquee ? `<label class="raison-manquee">Raison<select class="raison-auj" data-date="${date}">${["", "Fatigue", "Manque de temps", "Blessure / douleur", "Météo", "Autre"].map(r => `<option value="${esc(r)}" ${data.raison === r ? "selected" : ""}>${r || "—"}</option>`).join("")}</select></label>` : ""}${data.fait?`<label class="rpe-saisie"><abbr title="Évaluation subjective de l’effort, de 1 à 10">RPE (1–10)</abbr><input type="number" min="1" max="10" step="1" inputmode="numeric" class="saisie-rpe" data-date="${date}" value="${esc(data.rpe)}" aria-label="RPE de la séance, de 1 à 10" aria-describedby="aide-rpe-${date}"><small id="aide-rpe-${date}">Évalue l’effort ressenti de 1 (très facile) à 10 (maximal).</small></label>`:""}${douleursAuj.map((x,i)=>`<p class="douleur-item">${esc(x.zone)} · ${x.intensite}/10${x.note?` · ${esc(x.note)}`:""} <button type="button" class="petit" data-auj-douleur-supprimer="${i}">Supprimer</button></p>`).join("")}${nages.length ? `<p class="nage-faite">🏊 ${nages.length} nage(s) enregistrée(s) aujourd'hui</p>` : ""}${hiitsAuj.map(([k,v])=>`<p class="hiit-fait">⚡ HIIT · ${esc(v.sport)} · ${esc(v.dureeMinutes)} min${v.rpe?` · RPE ${esc(v.rpe)}`:""} <button class="petit" data-supprimer-hiit="${esc(k)}">Supprimer</button></p>`).join("")}`;
  const nages = Object.entries(journal).filter(([k,v]) => v?.sportLibre === "natation" && k.split("|")[1] === date);
  const hiitsAuj=Object.entries(journal).filter(([k,v])=>v?.sportLibre==="hiit"&&k.split("|")[1]===date);
  const forme=formeJour[date]||"normal"; const jourForme=applyFormeJour(date,forme,jour,false); const douleursAlert=alerteDouleur();
  const douleursAuj=douleurs[jour.cle]||[];
  contenu.innerHTML = `${avertissementDouleurHTML(date, jour.douleurAdapter || jour.douleurRepetee)}${douleursAlert?`<p class="alerte-douleur ${douleursAlert.niveau}" role="status" aria-live="polite">${esc(douleursAlert.message)}</p>`:""}<div class="forme-jour" role="group" aria-label="Forme du jour"><strong>Forme du jour</strong>${[["fatigue","Fatigué"],["normal","Normal"],["forme","En forme"]].map(([v,l])=>`<button type="button" class="petit choix-forme ${forme===v?"actif":""}" data-forme="${v}" aria-pressed="${forme===v}">${l}</button>`).join("")}<button type="button" class="petit" id="forme-reset">Réinitialiser</button>${forme==="fatigue"?'<span class="badge-forme">Séance allégée</span>':""}</div><p>${info.desc}</p>${info.effort ? `<p class="gris">Effort : ${info.effort}</p>` : ""}${TYPES_COURSE_A_PIED.has(jour.type) && Number.isInteger(Number(jour.dplus)) && Number(jour.dplus)>0 ? `<p class="perf">D+ prévu : ${Number(jour.dplus)} m <abbr title="Dénivelé positif cumulé">D+</abbr></p>` : ""}${jour.exos.length ? `<p><strong>${jour.exos.length} étapes · durée estimée ${formatDuree(jourForme.exos.reduce((t,e)=>t+e.duree,0))}${dureeReelle(data)==null?"":` · durée réelle ${dureeReelle(data)} min`}</strong></p>${htmlDureeReelle(jour,data,"auj-",jour.type === "tournoi_simple" || jour.type === "tournoi_double")}${jour.type === "tournoi_simple" || jour.type === "tournoi_double" ? '<small class="aide-sport">Le kilométrage n’est pas suivi pour un tournoi.</small>' : ""}` : (jour.type !== "repos" ? htmlDureeReelle(jour,data,"auj-") : "")}${jour.type === "hiit" && hiitActif() ? `${window.HIIT?.plannedCardHtml?.(hiitData,jour)||"<p>⚡ Séance HIIT validée aujourd’hui.</p>"}` : ""}<div class="aujourdhui-boutons">${jour.exos.length ? `<button type="button" class="petit" id="auj-lancer">▶ Lancer la séance</button>` : ""}${jour.type === "tournoi_simple" || jour.type === "tournoi_double" ? `<button type="button" class="petit annuler-tournoi" id="auj-annuler-tournoi" aria-label="Annuler le tournoi du ${date}">Annuler ce tournoi</button>` : ""}${jour.type !== "repos" ? `<button type="button" class="petit" id="auj-fait" ${data.fait ? "disabled" : ""}>${data.fait ? "✓ Faite" : "Marquer faite"}</button><button type="button" class="petit" id="auj-manquee" aria-pressed="${data.manquee === true}">${data.manquee ? "Annuler « Séance non réalisée »" : "Séance non réalisée"}</button>` : ""}<button type="button" class="petit" id="auj-etirements">🧘 Étirements${journalEtirements[date]?.fait ? " ✓" : ""}</button><button type="button" class="petit" id="auj-nage">🏊 J'ai nagé</button><button type="button" class="petit" id="auj-hiit">⚡ J'ai fait du HIIT</button><button type="button" class="petit signaler-douleur" id="auj-douleur">Signaler une douleur</button></div>${data.manquee ? `<label class="raison-manquee">Raison<select class="raison-auj" data-date="${date}">${["", "Fatigue", "Manque de temps", "Blessure / douleur", "Météo", "Autre"].map(r => `<option value="${esc(r)}" ${data.raison === r ? "selected" : ""}>${r || "—"}</option>`).join("")}</select></label>` : ""}${data.fait?`<label class="rpe-saisie"><abbr title="Évaluation subjective de l’effort, de 1 à 10">RPE (1–10)</abbr><input type="number" min="1" max="10" step="1" inputmode="numeric" class="saisie-rpe" data-date="${date}" value="${esc(data.rpe)}" aria-label="RPE de la séance, de 1 à 10" aria-describedby="aide-rpe-${date}"><small id="aide-rpe-${date}">Évalue l’effort ressenti de 1 (très facile) à 10 (maximal).</small></label>`:""}${douleursAuj.map((x,i)=>`<p class="douleur-item">${esc(x.zone)} · ${x.intensite}/10${x.note?` · ${esc(x.note)}`:""} <button type="button" class="petit" data-auj-douleur-supprimer="${i}">Supprimer</button></p>`).join("")}${nages.length ? `<p class="nage-faite">🏊 ${nages.length} nage(s) enregistrée(s) aujourd'hui</p>` : ""}${hiitsAuj.map(([k,v])=>`<p class="hiit-fait">⚡ HIIT · ${esc(v.sport)} · ${esc(v.dureeMinutes)} min${v.rpe?` · RPE ${esc(v.rpe)}`:""} <button class="petit" data-supprimer-hiit="${esc(k)}">Supprimer</button></p>`).join("")}`;
  $("auj-lancer")?.addEventListener("click",()=>ouvrir(jourAffiche.exos,jour));
  contenu.querySelectorAll("[data-matin-forme]").forEach(b=>b.addEventListener("click",()=>{const x={...(bilanMatin[date]||bilan),forme:b.dataset.matinForme};bilanMatin[date]=x;sauverBilanMatin();afficherAujourdhui();}));
  contenu.querySelectorAll("[data-matin-sommeil]").forEach(b=>b.addEventListener("click",()=>{bilanMatin[date]={...(bilanMatin[date]||bilan),sommeil:b.dataset.matinSommeil};sauverBilanMatin();afficherAujourdhui();}));
  contenu.querySelectorAll("[data-matin-douleur]").forEach(b=>b.addEventListener("click",()=>{bilanMatin[date]={...(bilanMatin[date]||bilan),douleur:b.dataset.matinDouleur==="true"};sauverBilanMatin();afficherAujourdhui();}));
  $("matin-proposer")?.addEventListener("click",async()=>{
    const current=bilanMatin[date]||bilan, why=raisonsBilanMatin(current).join(", ");
    if(seanceVerrouilleePourMatin(jour,statutJour(jour))) {toast("Séance déjà réalisée, consignée ou verrouillée : aucun changement appliqué.","info");afficher();return;}
    const tournament=["tournoi_simple","tournoi_double"].includes(jour.type);
    const description=tournament?"Le tournoi prévu aujourd’hui serait remplacé par du repos; aucun autre jour ne change.":"La séance d’aujourd’hui serait allégée (durées réduites d’environ 20 %); le reste du plan ne change pas.";
    const ok=await ouvrirConfirm({titre:"Proposition pour aujourd’hui",message:`Tu as indiqué ${why}. ${description} Rien ne change sans confirmation. Tu pourras annuler l’allègement.`});
    if(!ok)return;
    if(seanceVerrouilleePourMatin(jour,statutJour(jour))) {toast("La séance a été consignée entre-temps; proposition annulée.","info");return;}
    bilanMatin[date]={...current,alleger:true,raison:`Séance adaptée après ${why}.`};sauverBilanMatin();afficher();toast("Allègement appliqué à la séance d’aujourd’hui.","ok");
  });
  $("matin-annuler-allegement")?.addEventListener("click",()=>{if(seanceVerrouilleePourMatin(jour,statutJour(jour))){toast("Séance consignée : l’adaptation reste verrouillée.","info");return;}bilanMatin[date]={...(bilanMatin[date]||bilan),alleger:false};delete bilanMatin[date].raison;sauverBilanMatin();afficher();toast("Allègement annulé; la séance initiale est rétablie.","ok");});
  $("auj-annuler-tournoi")?.addEventListener("click",()=>{
    if(annulerTournoi(date)){afficher();toast("Tournoi annulé; la séance prévue est rétablie.","ok");}
  });
  contenu.querySelectorAll(".choix-forme").forEach(b=>b.addEventListener("click",()=>{applyFormeJour(date,b.dataset.forme,jour);afficherAujourdhui();}));
  $("forme-reset")?.addEventListener("click",()=>{delete formeJour[date];sauverFormeDouleurs();afficherAujourdhui();});
  contenu.querySelectorAll(".supprimer-douleur").forEach(b=>b.addEventListener("click",()=>supprimerDouleur(b.dataset.cle,Number(b.dataset.index))));
  $("auj-fait")?.addEventListener("click",()=>{const e=entreeJour(jour); e.fait=true; e.manquee=false; sauverJournal(); toast("Séance marquée comme faite ✓","ok"); afficher();});
  $("auj-manquee")?.addEventListener("click",()=>{const e=entreeJour(jour), annuler=e.manquee===true; e.manquee=!annuler; if(!annuler)e.fait=false; sauverJournal(); toast(annuler?"Statut « non réalisée » annulé.":"Séance marquée non réalisée.","info"); afficher();});
  contenu.addEventListener("change",e=>{if(e.target.matches(".raison-auj")){const entree=entreeJour(jour);entree.raison=e.target.value;sauverJournal();}});
  $("auj-etirements")?.addEventListener("click",()=>{$("espace-etirements").hidden=false; $("espace-etirements").open=true; $("espace-etirements").scrollIntoView({behavior:"smooth"});});
  $("auj-nage")?.addEventListener("click",()=>{$("nage-date").value=date; $("dialog-nage").showModal();});
  $("auj-hiit")?.addEventListener("click",()=>ouvrirHiitForm(date));
  $("auj-douleur")?.addEventListener("click",()=>ouvrirDialogDouleur(jour.cle,date));
  contenu.querySelectorAll("[data-auj-douleur-supprimer]").forEach(b=>b.addEventListener("click",()=>supprimerDouleur(jour.cle,Number(b.dataset.aujDouleurSupprimer))));
}
function ouvrirDialogDouleur(cle,date){const dlg=$("dialog-douleur"); if(!dlg?.showModal)return; $("douleur-cle").value=cle; $("douleur-date").value=date; $("douleur-note").value=""; dlg.showModal();}
function supprimerDouleur(cle,index){if(!Array.isArray(douleurs[cle]))return; douleurs[cle].splice(index,1); if(!douleurs[cle].length)delete douleurs[cle]; sauverFormeDouleurs(); afficher();}
function configTabs() {
  document.querySelectorAll("#tabs [data-tab]").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("#tabs [data-tab]").forEach(x=>{x.classList.toggle("actif",x===b);x.setAttribute("aria-current",x===b?"page":"false");});
    const cible={auj:"vue-aujourdhui",semaine:"plan",dashboard:"dashboard",comptes:"comptes",hiit:"vue-hiit"}[b.dataset.tab];
    if(b.dataset.tab==="comptes") $("comptes").open=true; if(b.dataset.tab==="dashboard") $("dashboard").open=true;
    document.getElementById(cible)?.scrollIntoView({behavior:"smooth",block:"start"});
    if(b.dataset.tab==="hiit") window.HIITUI?.renderEntryCards?.();
  }));
  $("auj-aller-semaine")?.addEventListener("click",()=>{allerAujourdhui();ouverts.add(ecrireDate(new Date()));afficher();document.querySelector('#tabs [data-tab="semaine"]')?.click();});
  $("auj-ouvrir-reglages")?.addEventListener("click",()=>{$("reglages").open=true;$("reglages").scrollIntoView({behavior:"smooth"});});
}
function configEtirementsNavigation() {
  const maj=()=>{const lundi=debutSemaineEtirements(),dim=new Date(lundi);dim.setDate(dim.getDate()+6);$("etire-semaine-label").textContent=`${formatDate(lundi)} → ${formatDate(dim)}`;};
  $("etire-semaine-prec")?.addEventListener("click",()=>{const d=lireDate(dateFocusEtirements);d.setDate(d.getDate()-7);dateFocusEtirements=ecrireDate(d);afficherEtirements();maj();});
  $("etire-semaine-suiv")?.addEventListener("click",()=>{const d=lireDate(dateFocusEtirements);d.setDate(d.getDate()+7);dateFocusEtirements=ecrireDate(d);afficherEtirements();maj();}); maj();
}

// ===== PARTAGE =====
async function partager(j) {
  const reelle = dureeReelle(statutJour(j));
  const texte = `Séance faite : ${TYPES[j.type].nom}, le ${formatDate(j.date)}${reelle == null ? "" : ` · durée réelle ${reelle} min`} 💪`;
  try {
    if (navigator.share) await navigator.share({ text: texte });
    else { await navigator.clipboard.writeText(texte); toast("Texte copié : colle-le dans un message.", "ok"); }
  } catch (err) {
    if (err.name !== "AbortError") toast("Partage impossible sur cet appareil.", "erreur");
  }
}

function allerAujourdhui() {
  if (!cfg?.debut) return;
  const jours = ecartJours(lireDate(cfg.debut), lireDate(ecrireDate(new Date())));
  semaineVue = Math.max(0, Math.floor(jours / 7));
}

// ===== RÉGLAGES =====
const CHAMPS = ["semaines", "niveau", "course", "badminton", "repos", "distance", "denivele", "frequenceCourse", "trailMaxLongMinutes", "trailWeekdayCapMinutes", "trailRecovery"];
function appliquerReglages(r) {
  CHAMPS.forEach(id => { if (r[id] !== undefined && $(id)) $(id).value = id === "distance" && r[id] === "" ? "general" : r[id]; });
  if ($("goalDistanceKm")) $("goalDistanceKm").value = Number(r.goalDistanceKm) > 0 ? String(r.goalDistanceKm) : "";
  $("trailMaxLongMinutes").value=String(r.trailMaxLongMinutes||240);$("trailWeekdayCapMinutes").value=String(r.trailWeekdayCapMinutes||60);if($("trailRecovery"))$("trailRecovery").value=r.trailRecovery||"normal";
  if ($("raceType")) $("raceType").value = r.raceType === "trail" ? "trail" : "route";
  majDplusCourse();
  if ($("fcMax")) $("fcMax").value = validerFCMax(r.fcMax) ?? "";
  if ($("frequenceCourse")) $("frequenceCourse").value = r.frequenceCourse || "4";
  majBadminton();
  $("natationActive").checked = r.natationActive === true || (r.natationActive == null && (Number(r.natation) > 0 || Object.values(natSem).some(n => Number(n) > 0)));
  $("hiitActive").checked=r.hiitActive===true||(r.hiitActive==null&&(Number(r.hiit)>0||Object.values(hiitSem).some(n=>Number(n)>0)));$("hiit-nb").value=String(r.hiit||0);majHiit();
  if (Array.isArray(r.materiel)) document.querySelectorAll("[name=materiel]").forEach(c => c.checked = r.materiel.includes(c.value));
  const module=$("vue-hiit"); if(module) module.hidden=false;
}
function majBadminton() {
  majRepos();
}
function majDplusCourse() { const trail = $("raceType")?.value === "trail"; const wrap = $("goal-denivele-wrap"); if (wrap) wrap.hidden = !trail; }
function majHiit(){const on=$("hiitActive").checked;$("hiit-nb").disabled=!on;$("hiit-wrap").hidden=!on;document.querySelectorAll(".hiit-semaine-wrap").forEach(w=>{w.hidden=!on;});const module=$("vue-hiit");if(module)module.hidden=false;document.querySelectorAll("[data-hiit-enable]").forEach(b=>b.hidden=on);window.HIITUI?.renderEntryCards?.();}
function majRepos() {
  const pris = ({ mardi: [1], jeudi: [3], deux: [1, 3], aucun: [] }[$("badminton").value] || []);
  [...$("repos").options].forEach(o => o.disabled = pris.includes(Number(o.value)));
  if (pris.includes(Number($("repos").value))) $("repos").value = "4";
}
function dureeSemaine(s){return(s?.jours||[]).filter(j=>TYPES_COURSE_A_PIED.has(j.type)&&j.type!=="course").reduce((a,j)=>a+(j.exos||[]).reduce((b,e)=>b+(Number(e.duree)||0),0),0)}
function dureeLongue(s){const j=(s?.jours||[]).find(x=>x.type==="sortie_longue");return(j?.exos||[]).reduce((a,e)=>a+(Number(e.duree)||0),0)}
function dplusSemaine(s){return(s?.jours||[]).filter(j=>TYPES_COURSE_A_PIED.has(j.type)).reduce((a,j)=>a+(Number(j.dplus)||0),0)}
function tempsTxt(sec){let m=Math.round((Number(sec)||0)/60);return m?`${Math.floor(m/60)} h ${String(m%60).padStart(2,"0")}`:"—"}
function avertissementLongueTrail(planPropose){const longs=Object.entries(journal||{}).filter(([k,v])=>k.split("|")[1]==="sortie_longue"&&Number(v?.distanceReelleKm)>0&&/^\d{4}-\d{2}-\d{2}$/.test(String(v.date||k.slice(0,10)).slice(0,10))&&((new Date().getTime()-new Date(String(v.date||k.slice(0,10)).slice(0,10)+"T12:00:00").getTime())/86400000)<=30).map(([,v])=>Number(v.distanceReelleKm));const recent=longs.length?Math.max(...longs):0;const first=planPropose?.flatMap(w=>w.jours||[]).find(j=>j.type==="sortie_longue"&&!j.seanceVerrouillee);if(!recent||!first)return "";const mins=(first.exos||[]).reduce((a,e)=>a+(Number(e.duree)||0),0)/60;const allRuns=Object.entries(journal||{}).filter(([k,v])=>k.split("|")[1]==="sortie_longue"&&Number(v?.distanceReelleKm)>0&&Number(v?.dureeReelleMinutes)>0&&((new Date().getTime()-new Date(String(v.date||k.slice(0,10)).slice(0,10)+"T12:00:00").getTime())/86400000)<=30);const pace=allRuns.length?allRuns.reduce((a,[,v])=>a+Number(v.distanceReelleKm)/Number(v.dureeReelleMinutes),0)/allRuns.length:0;const projected=mins*pace;if(projected>recent*1.1)return `Alerte de départ : longue proposée estimée à ${projected.toFixed(1)} km contre ${recent.toFixed(1)} km, soit plus de 10 % au-dessus du plus long journalisé sur 30 jours. Vérifie l’ajustement avant d’accepter; rien n’est appliqué sans ton accord.`;return ""}
function afficherApercuRecalcul(){const c=recalculEnAttente;if(!c)return;const next=genererPlan(c.cfg,journal,new Date(),badSem,natSem,natJoursSem,hiitSem,hiitJoursSem,hiitData.historique,true,planHistorique,douleurs,tournoisSem);c.plan=next;const hausseLongue=avertissementLongueTrail(next);const recovery=c.cfg.trailRecovery&&c.cfg.trailRecovery!=="normal"?"Signal de récupération sélectionné : la proposition de semaine allégée est un repère logiciel, pas un avis médical.":"";$("recalcul-raison").textContent=c.reason+" "+c.avis.join(" ")+(recovery?" "+recovery:"")+(hausseLongue?" "+hausseLongue:"");$("recalcul-diff").innerHTML=`<p>Avant → proposé · minutes course / longue / D+ hebdomadaire</p><div class="recalcul-table-wrap"><table class="recalcul-table"><thead><tr><th>Semaine</th><th>Course</th><th>Longue</th><th>D+</th></tr></thead><tbody>${next.map((n,i)=>`<tr><td>${esc(formatDate(n.date))}</td><td>${plan[i]?tempsTxt(dureeSemaine(plan[i])):"—"} → ${tempsTxt(dureeSemaine(n))}</td><td>${plan[i]?tempsTxt(dureeLongue(plan[i])):"—"} → ${tempsTxt(dureeLongue(n))}</td><td>${plan[i]?dplusSemaine(plan[i]):"—"} → ${dplusSemaine(n)} m</td></tr>`).join("")}</tbody></table></div><p>Les séances consignées sont préservées. Refuser conserve l’ancien plan.</p>`;$("dialog-recalcul").showModal()}
function accepterRecalcul(){if(!recalculEnAttente)return;cfg=recalculEnAttente.cfg;ecrire(CLE_REGLAGES,cfg);flush();appliquerReglages(cfg);$("dialog-recalcul").close();recalculEnAttente=null;raisonRecalcul="";allerAujourdhui();afficher();$("message").textContent="Plan accepté; séances consignées conservées.";$("reglages").open=false;requestAnimationFrame(()=>$("plan").scrollIntoView?.({behavior:"smooth",block:"start"}))}
function refuserRecalcul(){if($("dialog-recalcul").open)$("dialog-recalcul").close();recalculEnAttente=null;raisonRecalcul="";if(cfg)appliquerReglages(cfg);$("message").textContent="Recalcul refusé : ancien plan conservé."}
function generer() {
  const boutonGenerer = $("generer");
  try {
  boutonGenerer?.setAttribute("aria-busy", "true");
  const r = {}; CHAMPS.forEach(id => { if ($(id)) r[id] = $(id).value; });
  r.goalDistanceKm = Number($("goalDistanceKm").value.replace(",", ".")) || 0; r.raceType = $("raceType").value;
  if (r.distance === "general" && !r.goalDistanceKm) r.goalDistanceKm = 0;
  if (r.goalDistanceKm && (!Number.isFinite(r.goalDistanceKm) || r.goalDistanceKm < 1 || r.goalDistanceKm > 180)) { $("message").textContent = "La distance doit être comprise entre 1 et 180 km."; $("goalDistanceKm").focus(); return; }
  r.denivele = $("denivele").value === "" ? 0 : Number($("denivele").value);
  r.trailMaxLongMinutes=Number($("trailMaxLongMinutes").value)||240;r.trailWeekdayCapMinutes=Number($("trailWeekdayCapMinutes").value)||60;r.trailRecovery=$("trailRecovery").value||"normal";
  if (!Number.isInteger(r.denivele) || r.denivele < 0 || r.denivele > 30000) { $("message").textContent = "Le D+ doit être un entier de 0 à 30 000 m."; $("denivele").focus(); return; }
  if (r.raceType === "trail" && r.goalDistanceKm && r.denivele > r.goalDistanceKm * 150) { $("message").textContent = `Pour un objectif de ${r.goalDistanceKm} km, le D+ ne peut dépasser ${Math.floor(r.goalDistanceKm * 150)} m (limite de 150 m/km). Réduis la valeur; elle n’a pas été enregistrée.`; $("denivele").focus(); return; }
  r.distance = r.goalDistanceKm ? String(r.goalDistanceKm) : "general";
  if (!r.distance || !["debutant", "intermediaire", "avance"].includes(r.niveau) || (!r.course && !String(r.semaines).trim())) {
    $("message").textContent = "Choisis un objectif (y compris Forme générale), un niveau et une date de course ou une durée avant de générer.";
    return;
  }
  if (r.distance === "general") { r.distance = ""; r.goalDistanceKm = 0; }
  r.natationActive = $("natationActive").checked; r.hiitActive=$("hiitActive").checked; r.hiit=r.hiitActive?Math.min(2,Number($("hiit-nb").value)||0):0;
  // Le nouveau plan n’hérite jamais de repères d’allure archivés.
  r.paceSnapshot = null;
  r.paceArchiveDone = true;
  // Garder les clés historiques sans les exposer ni les utiliser (tolérance aux sauvegardes).
  r.chrono = typeof cfg?.chrono === "string" ? cfg.chrono : "";
  r.distRef = typeof cfg?.distRef === "string" ? cfg.distRef : "5";
  const cal = calendrier(parseInt(r.semaines, 10), r.course, new Date(), $("recommencer").checked ? null : cfg?.debut);
  if (cal.erreur) { $("message").textContent = cal.erreur; return; }
  const avis = [];
  if (!r.course && String(cal.semaines) !== r.semaines.trim())
    avis.push(`Durée ajustée à ${cal.semaines} semaines : choisis un nombre entre 1 et 52.`);
  const obj = objectifPour({ distance:r.distance, goalDistanceKm:r.goalDistanceKm, raceType:r.raceType, denivele:r.denivele });
  if (obj && cal.semaines < obj.semaines) avis.push(`Pour cette distance et ce profil, environ ${obj.semaines} semaines sont conseillées. Avec moins, reste prudent et envisage de reporter l'objectif.`);
  if (obj && obj.km >= 80 && cal.semaines < obj.semaines) avis.push("Préparation courte pour cette distance : progression prudente recommandée; envisage de reporter l’objectif si la charge ou la récupération ne suivent pas.");
  if ((obj?.km >= 42 || obj?.trail) && r.niveau === "debutant") avis.push("Cette distance en niveau débutant est très exigeante : adapte l’effort et demande conseil à un professionnel qualifié si une douleur ou des signes persistent, s’aggravent ou sont inhabituels.");
  if (obj?.trail) avis.push(r.denivele > 0 ? "Trail : le D+ saisi sera utilisé comme repère de progression. Prépare montées, descentes et marche active; ce repère est un choix de coaching, pas une norme scientifique." : "D+ non renseigné : aucune cible de dénivelé ne sera prescrite. Saisis le D+ de course pour obtenir des repères de montée; ce sont des choix de coaching, pas une norme scientifique.");
  $("semaines").value=cal.semaines; const debut=ecrireDate(cal.debut);
  const memeRepartition=cfg&&["niveau","badminton","natationActive","hiitActive","hiit","repos","distance","frequenceCourse","goalDistanceKm","raceType","denivele","trailMaxLongMinutes","trailWeekdayCapMinutes","trailRecovery"].every(k=>String(cfg[k])===r[k])&&cfg.debut===debut;
  r.fcMax = $("fcMax").value===""?null:validerFCMax(Number($("fcMax").value)); if($("fcMax").value!==""&&r.fcMax===null){$("message").textContent="Saisis une FC max entière comprise entre 80 et 240 bpm, ou laisse le champ vide.";$("fcMax").focus();return;}
  const proposedCfg={...r,semaines:cal.semaines,repos:Number(r.repos),debut,materiel:[...document.querySelectorAll("[name=materiel]:checked")].map(c=>c.value),echanges:memeRepartition?cfg.echanges||[]:[]};
  recalculEnAttente={cfg:proposedCfg,avis,reason:raisonRecalcul||(cfg?"Réglages modifiés : vérifie avant remplacement.":"Premier plan : vérifie séances et repères.")}; afficherApercuRecalcul();
  } catch (err) {
    console.error("Erreur lors de la génération du plan.");
    const code = "GEN-99";
    const message = $("message");
    if (message) { message.textContent = `Erreur ${code} · v106 — Génération impossible. Vérifie les réglages et réessaie; tes séances enregistrées sont conservées.`; message.setAttribute("role", "alert"); message.tabIndex = -1; try { message.focus({preventScroll:true}); } catch {} }
  } finally {
    boutonGenerer?.removeAttribute("aria-busy");
  }
}

// ===== MINUTEUR =====
const m = { exos: [], i: 0, reste: 0, fin: 0, id: null, audioCtx: null, verrou: null, debutSession: 0, seance: null, declencheur: null };
function bip() {
  navigator.vibrate?.(200);
  if (!m.audioCtx) return;
  const t = m.audioCtx.currentTime, o = m.audioCtx.createOscillator(), g = m.audioCtx.createGain();
  o.connect(g); g.connect(m.audioCtx.destination); o.frequency.value = 880;
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.start(); o.stop(t + 0.26);
}
function dessiner() {
  const e = m.exos[m.i], s = m.exos[m.i + 1];
  if (!e) return;
  const r = Math.max(0, Math.ceil(m.reste / 1000));
  $("m-temps").textContent = e.manuel ? e.objectif : `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`;
  $("m-exo").textContent = e.nom + (e.tour ? ` (tour ${e.tour})` : "");
  $("m-info").textContent = !e.manuel && e.objectif?.includes("côté") ? "Change de côté à mi-temps" : "";
  $("m-suivant").textContent = s ? `Ensuite : ${s.nom}` : "Dernière étape";
  $("m-pause").textContent = m.id ? "Pause" : "Reprendre";
  $("m-pause").hidden = !!e.manuel;
  $("m-passer").textContent = e.manuel ? "Terminé ✓" : "Passer";
}
function pause() {
  if (m.id) m.reste = m.fin - Date.now();
  clearInterval(m.id); m.id = null;
}
function demarrer() {
  if (!m.exos[m.i] || m.exos[m.i].manuel) { dessiner(); return; }
  m.fin = Date.now() + m.reste;
  m.id = setInterval(() => {
    m.reste = m.fin - Date.now();
    if (m.reste <= 0) { bip(); suivant(); } else dessiner();
  }, 250);
  dessiner();
}
function enregistrerTempsMinuteur() {
  if (!m.debutSession || !m.seance) return;
  const data = entreeJour(m.seance);
  if (data.dureeReelleManuelle !== true) {
    data.dureeReelleMinutes = Math.min(600, Math.max(0, Math.round((Date.now() - m.debutSession) / 60000)));
    sauverJournal();
  }
  m.debutSession = 0;
}
function suivant() {
  pause();
  if (m.i + 1 >= m.exos.length) {
    enregistrerTempsMinuteur();
    afficher();
    $("m-exo").textContent = "Séance terminée 👏";
    ["m-temps", "m-info", "m-suivant"].forEach(id => $(id).textContent = "");
    $("m-pause").hidden = $("m-passer").hidden = true;
    return;
  }
  m.i++; m.reste = m.exos[m.i].duree * 1000; demarrer();
}
async function verrouiller() {
  try { m.verrou = await navigator.wakeLock?.request("screen"); } catch { /* facultatif */ }
}
function ouvrir(exos, seance = null) {
  if (seance && ["fractionne","seuil","cotes","hiit"].includes(seance.type) && !window.confirm("Adapte l’effort à ton état. Pour une douleur ou des signes persistants, qui s’aggravent ou inhabituels, demande conseil à un professionnel qualifié. Continuer ?")) return;
  pause();
  m.declencheur = document.activeElement;
  m.seance = seance;
  m.debutSession = Date.now();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx && !m.audioCtx) m.audioCtx = new Ctx();
  m.audioCtx?.resume();
  Object.assign(m, { exos, i: 0, reste: exos[0].duree * 1000 });
  $("m-passer").hidden = false;
  $("minuteur").classList.remove("cache");
  $("minuteur").focus();
  demarrer(); verrouiller();
}
function fermer() {
  pause(); enregistrerTempsMinuteur(); $("minuteur").classList.add("cache");
  m.verrou?.release(); m.verrou = null;
  if (m.declencheur?.isConnected) m.declencheur.focus();
  m.declencheur = null;
}

function afficherNagesLibres() {
  const el = $("nage-libre-liste"); if (!el) return;
  const items = Object.entries(journal).filter(([, v]) => v && v.sportLibre === "natation").sort(([a], [b]) => b.localeCompare(a));
  el.innerHTML = items.length ? `<ul class="nage-libre-items">${items.map(([cle, v]) => {
    const date = cle.split("|")[1];
    const distance = Number(v.distanceMetres) > 0 ? ` · ${esc(v.distanceMetres)} m` : "";
    return `<li><span><strong>${esc(formatDate(lireDate(date)))}</strong> · ${esc(v.dureeMinutes)} min${distance}</span><button type="button" class="petit" data-supprimer-nage="${esc(cle)}" aria-label="Supprimer la séance du ${esc(formatDate(lireDate(date)))}">Supprimer</button></li>`;
  }).join("")}</ul>` : `<p class="gris">Aucune séance de natation libre enregistrée.</p>`;
}

// ===== ÉTIREMENTS (suivi et minuteur indépendants du sport) =====
let dateFocusEtirements = ecrireDate(new Date());
function debutSemaineEtirements(dateStr = dateFocusEtirements) {
  const d=lireDate(dateStr); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d;
}
function afficherEtirements() {
  const zone=$("espace-etirements"); if(!zone)return;
  $("etirements-objectif").textContent="Choisis une séance (durée et zone), lance le guidage puis coche « Fait » pour la date sélectionnée.";
  const lundi=debutSemaineEtirements(dateFocusEtirements), noms=["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"], lib=window.BibliothequeEtirements;
  $("etirements-semaine").innerHTML=noms.map((nom,i)=>{
    const date=new Date(lundi); date.setDate(date.getDate()+i); const cle=ecrireDate(date), r=journalEtirements[cle]||{}, options=lib.seances.map((s,k)=>{const zones=[...new Set(lib.postures.filter(p=>s.ids.includes(p.id)).map(p=>p.zone))].join(", ");return `<option value="${k}" ${String(r.seance??0)===String(k)?"selected":""}>${esc(s.nom)} · ${Math.round(lib.total(s)/60)} min · ${esc(zones)}</option>`;}).join("");
    return `<article class="etirement-jour" data-date="${cle}"><h3>${nom} <small>${formatDate(date)}</small></h3><label>Séance<select class="etirement-type" data-date="${cle}">${options}</select></label><button class="petit lancer-etirements" type="button" data-date="${cle}">▶ Démarrer guidage</button><label class="ligne etirement-fait"><input type="checkbox" class="etirement-coche" data-date="${cle}" ${r.fait?"checked":""}> Fait</label><label>Durée réelle (minutes)<input class="etirement-duree" type="number" min="0" max="240" step="1" inputmode="numeric" value="${r.dureeMinutes==null?"":esc(r.dureeMinutes)}" data-date="${cle}" placeholder="ex. 10"></label></article>`;
  }).join("");
}
function enregistrerEtirement(date, patch) {
  const old=journalEtirements[date]&&typeof journalEtirements[date]==="object"?journalEtirements[date]:{};
  journalEtirements[date]={...old,...patch};
  ecrire(CLE_ETIREMENTS,journalEtirements);
}
const minuteurEtirements={steps:[],i:0,left:0,timer:null,declencheur:null};
function afficherEtapeEtirement() {
  const st=minuteurEtirements.steps[minuteurEtirements.i]; if(!st){fermerMinuteurEtirement();return;}
  $("etire-titre").textContent=`${st.nom}${st.cote?" — "+st.cote:""}`;
  $("etire-zone").textContent=st.zone;
  $("etire-consigne").textContent=st.consigne+(st.dynamique?" Mouvement doux et continu, sans maintien forcé.":"");
  $("etire-temps").textContent=`${Math.floor(minuteurEtirements.left/60)}:${String(minuteurEtirements.left%60).padStart(2,"0")}`;
  $("etire-etape").textContent=`Étape ${minuteurEtirements.i+1} / ${minuteurEtirements.steps.length}`;
  $("etire-pause").textContent=minuteurEtirements.timer?"Pause":"Reprendre";
}
function lancerMinuteurEtirement(steps) { clearInterval(minuteurEtirements.timer); minuteurEtirements.declencheur=document.activeElement; Object.assign(minuteurEtirements,{steps,i:0,left:steps[0]?.duree||0,timer:null}); $("minuteur-etirements").hidden=false; $("minuteur-etirements").focus(); document.body.classList.add("etirement-en-cours"); afficherEtapeEtirement(); minuteurEtirements.timer=setInterval(()=>{if(--minuteurEtirements.left<=0){if(++minuteurEtirements.i>=minuteurEtirements.steps.length)fermerMinuteurEtirement();else minuteurEtirements.left=minuteurEtirements.steps[minuteurEtirements.i].duree;} if(!$("minuteur-etirements").hidden)afficherEtapeEtirement();},1000); afficherEtapeEtirement(); }
function fermerMinuteurEtirement(){clearInterval(minuteurEtirements.timer);minuteurEtirements.timer=null;$("minuteur-etirements").hidden=true;document.body.classList.remove("etirement-en-cours");if(minuteurEtirements.declencheur?.isConnected)minuteurEtirements.declencheur.focus();minuteurEtirements.declencheur=null;}
function configEtirementsUI() {
  $("etirements-semaine").addEventListener("change",e=>{
    const date=e.target.dataset.date; if(!date)return;
    if(e.target.matches(".etirement-type")) enregistrerEtirement(date,{seance:Number(e.target.value)});
    if(e.target.matches(".etirement-coche")) { enregistrerEtirement(date,{fait:e.target.checked}); requestAnimationFrame(() => { afficher(); afficherEtirements(); }); }
  });
  $("etirements-semaine").addEventListener("input",e=>{if(e.target.matches(".etirement-duree")){const v=e.target.value; if(v===""||(+v>=0&&+v<=240))enregistrerEtirement(e.target.dataset.date,{dureeMinutes:v===""?null:Number(v)});}});
  $("etirements-semaine").addEventListener("click",e=>{const b=e.target.closest(".lancer-etirements");if(!b)return;const sel=document.querySelector(`.etirement-type[data-date="${b.dataset.date}"]`), routine=window.BibliothequeEtirements.seances[Number(sel.value)];lancerMinuteurEtirement(window.BibliothequeEtirements.etapes(routine));});
  $("etire-pause").addEventListener("click",()=>{if(minuteurEtirements.timer){clearInterval(minuteurEtirements.timer);minuteurEtirements.timer=null;}else minuteurEtirements.timer=setInterval(()=>{if(--minuteurEtirements.left<=0){if(++minuteurEtirements.i>=minuteurEtirements.steps.length)fermerMinuteurEtirement();else minuteurEtirements.left=minuteurEtirements.steps[minuteurEtirements.i].duree;}if(!$("minuteur-etirements").hidden)afficherEtapeEtirement();},1000);afficherEtapeEtirement();});
  $("etire-suivant").addEventListener("click",()=>{if(++minuteurEtirements.i>=minuteurEtirements.steps.length)fermerMinuteurEtirement();else{minuteurEtirements.left=minuteurEtirements.steps[minuteurEtirements.i].duree;afficherEtapeEtirement();}});
  $("etire-fermer").addEventListener("click",fermerMinuteurEtirement);
}

function initialiserVueSimplifiee(toggle) {
  if (!toggle) return;
  const prefKey="multisportVueSimplifieeV1";
  let simple=lirePreferenceLocale(prefKey);
  if(simple===null){
    const legacy=lirePreferenceLocale("multisportVueSimpleV1");
    if(legacy==="true"||legacy==="false"){simple=legacy;ecrirePreferenceLocale(prefKey,simple);}
    else {const existing=["multisportProfilsV1","planEntrainement","planEntrainementJournal","planEntrainementBad","planEntrainementNatation","planEntrainementHIIT"].some(key=>lirePreferenceLocale(key)!==null);simple=existing?"false":"true";}
  }
  const appliquerVue=()=>{const active=simple==="true";document.body.classList.toggle("vue-simplifiee",active);toggle.setAttribute("aria-pressed",String(active));toggle.textContent=active?"Vue simplifiée · activée":"Vue complète · activée";};
  appliquerVue();toggle.addEventListener("click",()=>{simple=simple==="true"?"false":"true";ecrirePreferenceLocale(prefKey,simple);appliquerVue();});
}

// ===== INITIALISATION =====
document.addEventListener("DOMContentLoaded", () => {
  initialiserVueSimplifiee($("vue-toggle"));

  journal = lireJournal();
  planHistorique = objetSain(lire(CLE_PLAN_HISTORIQUE, {}));
  formeJour=nettoyerFormeJour(objetSain(lire(CLE_FORME,{})));
  ecrire(CLE_FORME,formeJour);
  bilanMatin=nettoyerBilanMatin(objetSain(lire(CLE_BILAN_MATIN,{})));
  ecrire(CLE_BILAN_MATIN,bilanMatin);
  douleurs=nettoyerDouleurs(objetSain(lire(CLE_DOULEURS,{})));
  if (!Object.keys(journal).length) { // reprend les séances cochées de l'ancienne version
    const anciennes = lire("planEntrainementFaites", []);
    if (Array.isArray(anciennes)) anciennes.forEach(c => { journal[c] = { fait: true }; });
  }
  badSem = objetSain(lire(CLE_BAD, {}));
  tournoisSem = objetSain(lire(CLE_TOURNOIS, {}));
  if(Object.keys(tournoisSem).some(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)===false)){
    const migre={};
    for(const [lundi,ancien] of Object.entries(tournoisSem)) for(const [jour,format,offset] of [["samedi","simple",5],["dimanche","double",6]]){
      if(ancien?.[jour]!==format)continue;
      const date=ancien.dates?.[jour]||ecrireDate(ajouterJours(lireDate(lundi),offset));
      if(validerDateTournoi(date))migre[date]={type:format,duree:Number(ancien.durees?.[jour])||150};
    }
    tournoisSem=migre;ecrire(CLE_TOURNOIS,tournoisSem);
  }
  natSem = objetSain(lire(CLE_NAT, {}));
  natJoursSem = objetSain(lire(CLE_NAT_JOURS, {})); hiitSem=objetSain(lire(CLE_HIIT,{}));hiitJoursSem=objetSain(lire(CLE_HIIT_JOURS,{}));
  journalEtirements = objetSain(lire(CLE_ETIREMENTS, {}));

  const sauvegarde = lire(CLE_REGLAGES, null);
  const onboardingDone = lirePreferenceLocale("multisportOnboardingDone") === "true";
  const afficherAide = !sauvegarde && !onboardingDone;
  if (sauvegarde && !onboardingDone) ecrirePreferenceLocale("multisportOnboardingDone", "true");
  const aide = $("onboarding");
  if (aide) aide.hidden = !afficherAide;
  if (sauvegarde) appliquerReglages(configSaine(sauvegarde));
  majRepos();
  if (sauvegarde && configSaine(sauvegarde).debut) {
    cfg = configSaine(sauvegarde);
    $("reglages").open = false;
    allerAujourdhui(); afficher();
  }

  const onboardingEtapes = [$("onboarding-etape-1"), $("onboarding-etape-2"), $("onboarding-etape-3"), $("onboarding-etape-sante")];
  function allerEtapeAide(index) {
    onboardingEtapes.forEach((el,i)=>el.hidden=i!==index);
    $("onboarding-etape").textContent=`Étape ${index+1} sur 4 · ${["Choisis ton objectif.","Choisis ton niveau.","Indique ton échéance ou la durée.","Précautions de santé avant de commencer."][index]}`;
  }
  function fermerAide(markDone=true) { $("onboarding").hidden=true; if(markDone)ecrirePreferenceLocale("multisportOnboardingDone","true"); }
  $("onboarding-suivant-1").addEventListener("click",()=>{const v=$("onboarding-objectif").value;if(!v){$("onboarding-objectif").focus();return;} $("distance").value=v==="general"?"general":v;$("goalDistanceKm").value=v==="general"?"":({"5":5,"10":10,"21.1":21.1,"42.195":42.195,trail60:60,trail80:80,trail100:100,trail130:130}[v]||"");$("raceType").value=String(v).startsWith("trail")?"trail":"route";majDplusCourse();allerEtapeAide(1);$("onboarding-niveau").focus();});
  $("onboarding-retour-2").addEventListener("click",()=>allerEtapeAide(0));
  $("onboarding-suivant-2").addEventListener("click",()=>{const v=$("onboarding-niveau").value;if(!v){$("onboarding-niveau").focus();return;} $("niveau").value=v;allerEtapeAide(2);$("onboarding-echeance").focus();});
  $("onboarding-retour-3").addEventListener("click",()=>allerEtapeAide(1));
  $("onboarding-echeance").addEventListener("change",()=>{$("course").value=$("onboarding-echeance").value;});
  $("onboarding-semaines").addEventListener("input",()=>{$("semaines").value=$("onboarding-semaines").value;});
  $("onboarding-generer").addEventListener("click",()=>{
    const obj=$("onboarding-objectif").value, lvl=$("onboarding-niveau").value, course=$("onboarding-echeance").value, sem=$("onboarding-semaines").value.trim();
    if(!obj||!lvl||(!course&&!sem)){ $("onboarding-etape").textContent="Complète les trois étapes, puis indique une date ou une durée avant la génération.";return; }
    $("distance").value=obj==="general"?"general":obj;$("goalDistanceKm").value=obj==="general"?"":({"5":5,"10":10,"21.1":21.1,"42.195":42.195,trail60:60,trail80:80,trail100:100,trail130:130}[obj]||"");$("raceType").value=String(obj).startsWith("trail")?"trail":"route";majDplusCourse(); $("niveau").value=lvl; $("course").value=course;
    if(sem)$("semaines").value=sem;
    allerEtapeAide(3); $("onboarding-generer-sante").focus();
  });
  $("onboarding-retour-sante").addEventListener("click",()=>allerEtapeAide(2));
  $("onboarding-generer-sante").addEventListener("click",()=>{fermerAide();$("reglages").open=true;generer();});
  $("onboarding-fermer").addEventListener("click",()=>fermerAide());
  $("relancer-aide").addEventListener("click",()=>{fermerAide(false); supprimerPreferenceLocale("multisportOnboardingDone");$("onboarding").hidden=false;allerEtapeAide(0);$("onboarding-objectif").focus();});
  $("raceType").addEventListener("change",majDplusCourse);
  document.addEventListener("keydown",e=>{
    const min=$("minuteur"), etire=$("minuteur-etirements");
    if(e.key==="Escape") {
      if(!min.classList.contains("cache")) { e.preventDefault(); fermer(); }
      else if(!etire.hidden) { e.preventDefault(); fermerMinuteurEtirement(); }
      return;
    }
    if(e.key!=="Tab")return;
    const modal=!min.classList.contains("cache")?min:(!etire.hidden?etire:null);
    if(!modal)return;
    const focusableSelector = 'button:not(:disabled):not([hidden]), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
    const controls = [...modal.querySelectorAll(focusableSelector)].filter(x => x.getClientRects().length > 0);
    if(!controls.length){e.preventDefault();modal.focus();return;}
    const first=controls[0],last=controls[controls.length-1];
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===modal)){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===modal)){e.preventDefault();first.focus();}
  });
  $("badminton").addEventListener("change", majRepos);
  configEtirementsUI();
  $("douleur-annuler").addEventListener("click",()=>$("dialog-douleur").close());
  $("dialog-douleur-form").addEventListener("submit",e=>{e.preventDefault();const dlg=$("dialog-douleur"),cle=$("douleur-cle").value,date=$("douleur-date").value,zone=$("douleur-zone").value,intensite=Number($("douleur-intensite").value),note=$("douleur-note").value.trim();if(!zone||!Number.isInteger(intensite)||intensite<1||intensite>10||note.length>200)return; (douleurs[cle]??=[]).push({date,zone,intensite,note});sauverFormeDouleurs();dlg.close();raisonRecalcul="Douleur déclarée : adaptations proposées à valider.";if(cfg)generer();else{afficher();afficherAujourdhui();}});
  [$("plan"),$("auj-contenu")].filter(Boolean).forEach(zone=>zone.addEventListener("change",e=>{if(!e.target.matches(".saisie-rpe"))return;const j=plan.flatMap(s=>s.jours).find(x=>ecrireDate(x.date)===e.target.dataset.date);if(!j)return;const n=Number(e.target.value);if(e.target.value==="")delete entreeJour(j).rpe;else if(Number.isInteger(n)&&n>=1&&n<=10)entreeJour(j).rpe=n;sauverJournal();window.dispatchEvent(new Event("plan-data-changed"));}));
  configTabs(); configEtirementsNavigation(); afficherAujourdhui(); document.querySelectorAll('[data-hiit-enable]').forEach(b=>b.hidden=cfg?.hiitActive===true);
  window.addEventListener("plan-data-changed",()=>{clearTimeout(window.__aujT);window.__aujT=setTimeout(afficherAujourdhui,200);});
  [$("comptes"), $("reglages"), $("espace-etirements"), $("hiit-catalogue-compte"), $("dashboard")].forEach(section => {
    const titre = section?.querySelector(":scope > summary");
    if (!titre) return;
    const synchroniser = () => titre.setAttribute("aria-expanded", String(section.open));
    synchroniser();
    section.addEventListener("toggle", synchroniser);
  });
  $("hiitActive").addEventListener("change",majHiit);
  document.querySelectorAll("[data-hiit-log]").forEach(b=>b.addEventListener("click",()=>ouvrirHiitForm(ecrireDate(new Date()))));
  document.querySelectorAll("[data-hiit-enable]").forEach(b=>b.addEventListener("click",()=>{if(!$('hiitActive'))return;$('hiitActive').checked=true;majHiit();if(cfg){cfg.hiitActive=true;ecrire(CLE_REGLAGES,cfg);}else{$('reglages').open=true;$('reglages').scrollIntoView({behavior:'smooth'});}document.querySelectorAll('[data-hiit-enable]').forEach(x=>x.hidden=true);window.dispatchEvent(new Event('plan-data-changed'));}));
  $("generer").addEventListener("click",()=>{raisonRecalcul=cfg?"Nouveau calcul demandé.":"Premier calcul.";generer()}); $("recalcul-accepter").addEventListener("click",accepterRecalcul); $("recalcul-refuser").addEventListener("click",refuserRecalcul);
  $("prec").addEventListener("click", () => { semaineVue--; afficher(); });
  $("suiv").addEventListener("click", () => { semaineVue++; afficher(); });
  $("auj").addEventListener("click", () => { allerAujourdhui(); afficher(); });
  $("imprimer").addEventListener("click", () => window.print());
  $("m-pause").addEventListener("click", () => { if (m.id) { pause(); dessiner(); } else demarrer(); });
  $("m-passer").addEventListener("click", suivant);
  $("m-fermer").addEventListener("click", fermer);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !$("minuteur").classList.contains("cache")) verrouiller();
  });

  const contexte = el => {
    const bloc = el.closest(".jour");
    const s = plan[semaineVue];
    if (!bloc || !s) return { s: null, j: null };
    return { s, j: s.jours.find(j => ecrireDate(j.date) === bloc.dataset.date) };
  };

  $("plan").addEventListener("toggle", e => {
    const d = e.target.dataset?.date;
    if (d) { e.target.open ? ouverts.add(d) : ouverts.delete(d); mettreAJourBoutonsTout(); }
  }, true);
  function mettreAJourBoutonsTout() {
    document.querySelectorAll("#plan .semaine").forEach(article=>{
      const jours=[...article.querySelectorAll(".jour")], tous=jours.length>0&&jours.every(j=>j.open), bouton=article.querySelector(".tout-deplier");
      if(bouton){bouton.textContent=tous?"Tout replier":"Tout déplier";bouton.setAttribute("aria-expanded",String(tous));}
    });
  }

  $("plan").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches(".tout-deplier")) {
      const groupe=$(b.getAttribute("aria-controls")), jours=[...(groupe?.querySelectorAll(".jour")||[])], ouvrir=!(jours.length&&jours.every(j=>j.open));
      jours.forEach(j=>{j.open=ouvrir;const date=j.dataset.date;if(ouvrir)ouverts.add(date);else ouverts.delete(date);});
      b.textContent=ouvrir?"Tout replier":"Tout déplier";b.setAttribute("aria-expanded",String(ouvrir));return;
    }
    if (b.matches(".signaler-douleur")) { ouvrirDialogDouleur(b.dataset.cle,b.dataset.date); return; }
    if (b.matches(".supprimer-douleur")) { supprimerDouleur(b.dataset.cle,Number(b.dataset.index)); return; }
    if (b.matches("[data-supprimer-nage]")) { delete journal[b.dataset.supprimerNage]; sauverJournal(); afficher(); afficherNagesLibres(); return; }
    if(b.matches(".hiit-proposal-accept")){const k=b.dataset.lundi,i=Number(b.dataset.jour),current=hiitJoursSem[k]||[];if(current.length<2&&!current.includes(i)&&!current.some(x=>Math.abs(x-i)<=1))hiitJoursSem[k]=[...current,i].sort((a,c)=>a-c);else if(!Object.prototype.hasOwnProperty.call(hiitJoursSem,k))hiitJoursSem[k]=[i];ecrire(CLE_HIIT_JOURS,hiitJoursSem);window.dispatchEvent(new Event("plan-data-changed"));afficher();return;} if(b.matches(".hiit-proposal-refuse")){const k=b.dataset.lundi,i=Number(b.dataset.jour);let rejected={};try{rejected=JSON.parse(lirePreferenceLocale("hiitPropositionsRefuseesV1")||"{}");}catch{}rejected[k]=[...(rejected[k]||[]),i];ecrirePreferenceLocale("hiitPropositionsRefuseesV1",JSON.stringify(rejected));afficher();return;} if(b.matches("[data-supprimer-hiit]")){delete journal[b.dataset.supprimerHiit];sauverJournal();afficher();return;} if(b.matches(".j-ai-hiit")){ouvrirHiitForm(b.dataset.dateHiit);return;}
    if (b.matches(".ouvrir-etirements")) {
      dateFocusEtirements = b.dataset.dateEtirements;
      const zone = $("espace-etirements"); zone.hidden = false; zone.open = true; afficherEtirements();
      requestAnimationFrame(() => document.querySelector(`.etirement-jour[data-date="${dateFocusEtirements}"]`)?.scrollIntoView({behavior:"smooth",block:"center"}));
      return;
    }
    if (b.matches(".j-ai-nage")) {
      const form = $("form-nage-libre"), dateInput = $("nage-date");
      dateInput.value = b.dataset.dateNage; $("nage-duree").value = ""; $("nage-distance").value = "";
      const modal = $("dialog-nage");
      if (modal?.showModal) modal.showModal(); else { modal?.setAttribute("open", ""); form?.scrollIntoView({behavior:"smooth",block:"center"}); $("nage-duree").focus(); }
      return;
    }
    const { j } = contexte(b);
    if (!j) return;
    if (b.matches(".lancer")) { const d=ecrireDate(j.date),bilan=bilanMatin[d]; const session=bilan?.alleger&&!seanceVerrouilleePourMatin(j,statutJour(j))?appliquerAllegementMatin(j,bilan):j; ouvrir(session.exos,session); }
    if (b.matches(".partager")) partager(j);
    if (b.matches(".note")) { entreeJour(j).ressenti = b.dataset.note; sauverJournal(); afficher(); }
    if (b.matches(".changer")) {
      const base = b.dataset.base;
      const presents = j.exos.filter(x => x.id && x.base !== base).map(x => x.id);
      const actuel = j.exos.find(x => x.base === base)?.id;
      const origine = trouverExo(base);
      const liste = [origine, ...alternatives(origine, cfg.materiel, NIVEAUX[cfg.niveau].max)]
        .filter(x => !presents.includes(x.id));
      if (liste.length < 2) { toast("Aucune autre alternative avec ton matériel et ton niveau.", "erreur"); return; }
      const suivantExo = liste[(liste.findIndex(x => x.id === actuel) + 1) % liste.length];
      (entree(j.cle).remplacements ??= {})[base] = suivantExo.id;
      sauverJournal(); afficher();
    }
  });

  function enregistrerDureeManuelle(input, rafraichir = true) {
    const date = input.dataset.date;
    const j = plan.flatMap(s => s.jours).find(x => ecrireDate(x.date) === date);
    if (!j) return;
    const raw = input.value.trim(), data = entreeJour(j); input.setCustomValidity("");
    if (raw === "") { delete data.dureeReelleMinutes; delete data.dureeReelleManuelle; }
    else {
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0 || n > 999) {
        input.setCustomValidity("Saisis une durée entière de 0 à 999 minutes."); input.reportValidity(); return;
      }
      input.setCustomValidity(""); data.dureeReelleMinutes = n; data.dureeReelleManuelle = true;
    }
    sauverJournal(); window.dispatchEvent(new Event("dashboard-data-changed"));
    if (rafraichir) { window.dispatchEvent(new Event("plan-data-changed")); requestAnimationFrame(() => afficher()); }
  }
  function enregistrerDplusManuel(input, rafraichir = true) {
    const date = input.dataset.date, j = plan.flatMap(s => s.jours).find(x => ecrireDate(x.date) === date);
    if (!j || !TYPES_COURSE_A_PIED.has(j.type)) return;
    const raw = input.value.trim(), data = entreeJour(j); input.setCustomValidity("");
    if (raw === "") delete data.dplus;
    else {
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0 || n > 9999) {
        input.setCustomValidity("Saisis un nombre entier de 0 à 9 999 mètres."); input.reportValidity(); return;
      }
      input.setCustomValidity(""); data.dplus = n;
    }
    sauverJournal(); window.dispatchEvent(new Event("dashboard-data-changed"));
    if (rafraichir) { window.dispatchEvent(new Event("plan-data-changed")); requestAnimationFrame(() => afficher()); }
  }
  function enregistrerDistanceManuelle(input, rafraichir = true) {
    const date = input.dataset.date, j = plan.flatMap(s => s.jours).find(x => ecrireDate(x.date) === date);
    if (!j || j.type === "repos") return;
    const raw = input.value.trim(), data = entreeJour(j); input.setCustomValidity("");
    if (raw === "") delete data.distanceReelleKm;
    else { const n = Number(raw); if (!Number.isFinite(n) || n < 0 || n > 999.9 || !Number.isInteger(n * 10)) { input.setCustomValidity("Saisis une distance à une décimale, de 0 à 999,9 km."); input.reportValidity(); return; } input.setCustomValidity(""); data.distanceReelleKm = n; }
    sauverJournal(); window.dispatchEvent(new Event("dashboard-data-changed"));
    if (rafraichir) { window.dispatchEvent(new Event("plan-data-changed")); requestAnimationFrame(() => afficher()); }
  }
  [$("plan"), $("auj-contenu")].filter(Boolean).forEach(zone => {
    zone.addEventListener("click", e => {
      const b = e.target.closest(".effacer-duree,.effacer-dplus,.effacer-distance"); if (!b) return;
      const estDplus = b.matches(".effacer-dplus"), estDistance = b.matches(".effacer-distance");
      const sel = estDplus ? ".dplus-reel-input" : estDistance ? ".distance-reelle-input" : ".duree-reelle-input";
      const input = zone.querySelector(`${sel}[data-date="${b.dataset.date}"]`); if (!input) return;
      input.value = "";
      if (estDplus) enregistrerDplusManuel(input); else if (estDistance) enregistrerDistanceManuelle(input); else enregistrerDureeManuelle(input);
    });
    const autosaveReel = (e, repaint) => {
      const input = e.target;
      if (input.matches(".duree-reelle-input")) enregistrerDureeManuelle(input, repaint);
      else if (input.matches(".dplus-reel-input")) enregistrerDplusManuel(input, repaint);
      else if (input.matches(".distance-reelle-input")) enregistrerDistanceManuelle(input, repaint);
    };
    zone.addEventListener("change", e => autosaveReel(e, true));
    zone.addEventListener("focusout", e => autosaveReel(e, true));
  });

  $("plan").addEventListener("click", e => {
    const annulation=e.target.closest("[data-annuler-tournoi]");
    if(annulation){const date=annulation.dataset.annulerTournoi;if(annulerTournoi(date)){afficher();toast("Tournoi annulé; la séance prévue est rétablie.","ok");}return;}
    const bouton=e.target.closest(".enregistrer-tournois"); if(!bouton)return;
    const lundi=bouton.dataset.lundi,fieldset=bouton.closest(".tournois-weekend");if(!lundi||!fieldset)return;
    const type=fieldset.querySelector(".tournoi-type")?.value||"",date=fieldset.querySelector(".tournoi-date")?.value||"",retour=fieldset.querySelector(".tournoi-date-retour");
    const ancienne=Object.entries(tournoisSem).find(([d])=>d>=lundi&&d<=ecrireDate(ajouterJours(lireDate(lundi),6)));
    if(type&&!validerChoixTournoi(type)){retour&&(retour.textContent="Choisis Simple ou Double.");return;}
    if(type&&!validerDateTournoi(date)){fieldset.querySelector(".tournoi-date")?.setCustomValidity("Choisis une date réelle valide.");fieldset.querySelector(".tournoi-date")?.reportValidity();retour&&(retour.textContent="Date invalide.");return;}
    fieldset.querySelector(".tournoi-date")?.setCustomValidity("");
    const propose={...tournoisSem};if(ancienne)delete propose[ancienne[0]];
    if(type){const duree=Number(fieldset.querySelector(".tournoi-duree")?.value);if(!Number.isInteger(duree)||duree<15||duree>600){fieldset.querySelector(".tournoi-duree")?.setCustomValidity("Saisis une durée entière entre 15 et 600 minutes.");fieldset.querySelector(".tournoi-duree")?.reportValidity();return;}
      const entree={type,duree};propose[date]=entree;
      if(!autoriserTournoi(plan,date,propose,()=>window.confirm("Cette semaine glissante dépasserait deux séances très intenses (tournois inclus). Veux-tu quand même ajouter ce tournoi ?")))return;
    }
    tournoisSem=propose;delete datesTournoisBrouillon[lundi];delete choixTournoisBrouillon[lundi];ecrire(CLE_TOURNOIS,tournoisSem);retoursDatesTournois.add(lundi);afficher();
  });

  $("plan").addEventListener("input", e => {
    if (e.target.matches(".dplus-reel-input")) { enregistrerDplusManuel(e.target, false); return; }
    const { champ, k } = e.target.dataset;
    if (!champ) return;
    const { j } = contexte(e.target);
    if (!j) return;
    const v = ((entree(j.cle).saisies ??= {})[k] ??= {});
    v[champ] = champ === "coche" ? e.target.checked : e.target.value;
    sauverJournal();
  });

  $("plan").addEventListener("change", e => {
    if (e.target.matches(".raison")) { const date=e.target.dataset.date; const cle=Object.keys(journal).find(k=>k.startsWith(`${date}|`)&&(journal[k]?.manquee||journal[k]?.fait)); if(cle){journal[cle]={...journal[cle],raison:e.target.value};sauverJournal();} }
    if (e.target.matches(".seance-faite,.seance-manquee")) {
      // Les contrôles sont traités uniquement sur change (pas aussi sur click) : le label
      // natif reste responsable du basculement, notamment sur iOS/tactile.
      const { j } = contexte(e.target);
      if (!j) return;
      const data = entreeJour(j);
      if (e.target.matches(".seance-faite")) {
        data.fait = e.target.checked;
        if (e.target.checked) data.manquee = false;
      } else {
        data.manquee = e.target.checked;
        if (e.target.checked) data.fait = false;
      }
      sauverJournal();
      if(e.target.matches(".seance-manquee")&&e.target.checked){raisonRecalcul="Séance manquée : pas de rattrapage, adaptations à vérifier.";generer();}
      // Le remplacement du DOM pendant l'activation native d'un label peut faire
      // perdre l'état visuel du contrôle sur Safari iOS. Enregistrer d'abord, repeindre
      // à la frame suivante, après la fin de l'activation native.
      requestAnimationFrame(() => afficher());
    }
    if (e.target.matches(".echanger") && e.target.value) {
      const { j } = contexte(e.target);
      if (!j) return;
      cfg.echanges = [...(cfg.echanges || []), [ecrireDate(j.date), e.target.value]];
      ecrire(CLE_REGLAGES, cfg); afficher();
    }
    if (e.target.matches(".tournoi-type")) {const cle=e.target.dataset.lundi;choixTournoisBrouillon[cle]=e.target.value;retoursDatesTournois.delete(cle);return;}
    if(e.target.matches(".tournoi-date")){const cle=e.target.dataset.lundi;datesTournoisBrouillon[cle]=e.target.value;retoursDatesTournois.delete(cle);return;}
    if (e.target.matches(".tournoi-duree")) {
      const n=Number(e.target.value);if(Number.isInteger(n)&&n>=15&&n<=600)e.target.setCustomValidity("");
    }
    if (e.target.matches(".bad-semaine")) {
      badSem[e.target.dataset.lundi] = e.target.value;
      ecrire(CLE_BAD, badSem);
      afficher();
    }
    if (e.target.matches(".nat-semaine")) { const cle=e.target.dataset.lundi,valeur=e.target.value;if(valeur==="auto")delete natJoursSem[cle];else natJoursSem[cle]=valeur==="aucun"?[]:valeur.split(",").map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6);ecrire(CLE_NAT_JOURS,natJoursSem);afficher(); }
    if(e.target.matches(".hiit-count-semaine")){hiitSem[e.target.dataset.lundi]=Number(e.target.value)||0;ecrire(CLE_HIIT,hiitSem);afficher();}

    window.dispatchEvent(new Event("plan-data-changed"));
  });

  // Impression : toutes les semaines, séances ouvertes, puis retour à l'affichage normal
  let avantImpression = null;
  window.addEventListener("beforeprint", () => {
    if (!plan.length) return;
    avantImpression = [...ouverts];
    $("plan").innerHTML = plan.map(htmlSemaine).join("");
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

  function ouvrirHiitForm(date,protocole=""){if(window.HIITUI?.openLog)window.HIITUI.openLog(date,protocole);else{$("hiit-log-date").value=date;$("dialog-hiit-log").showModal();}$("hiit-log-sport").value="course";$("hiit-log-protocole").value=protocole;$("hiit-log-duree").value="";$("hiit-log-rpe").value="";if(protocole)$("hiit-log-protocole").dispatchEvent(new Event("change",{bubbles:true}));}
  $("hiit-log-protocole")?.addEventListener("change",e=>{const session=[...(window.HIIT?.catalogue||[]),...(window.planApp?.snapshot?.().hiitData?.custom||[])].find(x=>x.id===window.HIIT?.resolveId?.(e.target.value)||x.id===e.target.value);if(session){$("hiit-log-sport").value=session.sport;$("hiit-log-duree").value=Math.max(1,Math.round(session.duree_totale/60));}});
  $("fermer-dialog-hiit")?.addEventListener("click",()=>$("dialog-hiit-log").close());$("form-hiit-log")?.addEventListener("submit",e=>{e.preventDefault();const date=$("hiit-log-date").value,dur=Number($("hiit-log-duree").value),rs=$("hiit-log-rpe").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(dur)||dur<1||dur>1440||(rs!==""&&(!Number.isInteger(Number(rs))||Number(rs)<1||Number(rs)>10)))return;const cle=`extra|${date}|hiit|${Date.now()}`;journal[cle]={fait:true,sportLibre:"hiit",date,sport:$("hiit-log-sport").value,protocole:(()=>{const id=$("hiit-log-protocole").value;return [...(window.HIIT?.catalogue||[]),...(window.planApp?.snapshot?.().hiitData?.custom||[])].find(x=>x.id===window.HIIT?.resolveId?.(id)||x.id===id)?.nom||""})(),dureeMinutes:dur,rpe:rs===""?null:Number(rs)};sauverJournal();$("dialog-hiit-log").close();afficher();});
  // Natation libre : journalisée dans le même stockage que les autres séances, sans toucher au plan.
  const dateNage = $("nage-date");
  if (dateNage) dateNage.value = ecrireDate(new Date());
  const fermerNage = () => { const modal = $("dialog-nage"); if (modal?.open) { if (modal.close) modal.close(); else modal.removeAttribute("open"); } };
  $("fermer-dialog-nage")?.addEventListener("click", fermerNage);
  $("ajouter-nage-libre")?.addEventListener("click", () => {
    dateNage.value = ecrireDate(new Date()); $("nage-duree").value = ""; $("nage-distance").value = "";
    const modal = $("dialog-nage"); if (modal?.showModal) modal.showModal(); else { modal?.setAttribute("open", ""); $("nage-duree").focus(); }
  });
  $("dialog-nage")?.addEventListener("click", e => { if (e.target === e.currentTarget) fermerNage(); });
  afficherNagesLibres();
  window.addEventListener("plan-data-changed", afficherNagesLibres);
  $("form-nage-libre").addEventListener("submit", e => {
    e.preventDefault();
    const date = dateNage.value, duree = Number($("nage-duree").value), distance = $("nage-distance").value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(duree) || duree < 1 || duree > 1440 || (distance !== "" && (!Number.isFinite(Number(distance)) || Number(distance) < 0))) return;
    const cle = `extra|${date}|natation|${Date.now()}`;
    journal[cle] = { fait: true, sportLibre: "natation", dureeMinutes: duree, distanceMetres: distance === "" ? null : Number(distance) };
    sauverJournal(); $("nage-duree").value = ""; $("nage-distance").value = ""; fermerNage(); afficherNagesLibres(); afficher();
  });
  $("nage-libre-liste").addEventListener("click", e => {
    const b = e.target.closest("button[data-supprimer-nage]"); if (!b) return;
    delete journal[b.dataset.supprimerNage]; sauverJournal(); afficherNagesLibres();
  });

  syncCalendarPreferences();
  const calendarDetails = $("export-calendrier");
  if (calendarDetails) {
    try { calendarDetails.open = localStorage.getItem("multisportCalendrierReplie") === "false"; } catch { calendarDetails.open = false; }
    calendarDetails.addEventListener("toggle", () => {
      try { localStorage.setItem("multisportCalendrierReplie", String(!calendarDetails.open)); } catch {}
    });
  }
  let calendarObjectUrl = null;
  const zoneAbonnement = $("abonnement-calendrier-zone");
  // L’endpoint déclare l’abonnement indisponible tant que le magasin de jetons n’est pas configuré.
  if (zoneAbonnement) zoneAbonnement.hidden = false;
  const boutonAbonnement = $("abonner-calendrier");
  if (boutonAbonnement) boutonAbonnement.hidden = true;
  const statutAbonnement = $("calendrier-abonnement-message");
  if (statutAbonnement) { statutAbonnement.hidden = false; statutAbonnement.textContent = "Abonnement distant indisponible. Aucun plan n’est envoyé dans une URL ; utilise l’export local .ics, enregistré sur ton appareil."; }
  window.addEventListener("pagehide", () => { if (calendarObjectUrl) URL.revokeObjectURL(calendarObjectUrl); });
  $("calendrier-periode")?.addEventListener("change", () => {
    calendarPrefs.period = ["full", "current", "current-next"].includes($("calendrier-periode").value) ? $("calendrier-periode").value : "full";
    window.dispatchEvent(new Event("plan-data-changed"));
  });
  $("calendrier-heure")?.addEventListener("change", () => {
    calendarPrefs.time = /^([01]\d|2[0-3]):[0-5]\d$/.test($("calendrier-heure").value) ? $("calendrier-heure").value : "09:00";
    window.dispatchEvent(new Event("plan-data-changed"));
  });
  $("calendrier-rappel")?.addEventListener("change", () => {
    calendarPrefs.alarm = ["at", "30m", "1h", "veille20"].includes($("calendrier-rappel").value) ? $("calendrier-rappel").value : "at";
    window.dispatchEvent(new Event("plan-data-changed"));
  });
  $("exporter-calendrier")?.addEventListener("click", async () => {
    if (!cfg || !plan.length || !window.CalendarExport) return;
    if (!window.confirm("Exporter le calendrier de tes séances ? Le fichier contient le programme d’entraînement. Continuer ?")) return;
    const now = new Date();
    let exportPlan = genererPlan(cfg, journal, now, badSem, natSem, natJoursSem, hiitSem, hiitJoursSem, hiitData.historique, false, {}, douleurs, tournoisSem);
    const text = window.CalendarExport.buildICalendar(exportPlan, journal, {
      time: $("calendrier-heure").value || "09:00",
      alarm: $("calendrier-rappel").value || "at",
      period: $("calendrier-periode").value || "full"
    }, now);
    const blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
    const fileName = "mes-seances.ics";
    const fallback = $("calendrier-fallback"), openLink = $("ouvrir-ics");
    if (fallback) fallback.hidden = true;
    if (calendarObjectUrl) { URL.revokeObjectURL(calendarObjectUrl); calendarObjectUrl = null; }
    try {
      const file = new File([blob], fileName, { type: "text/calendar;charset=utf-8", lastModified: Date.now() });
      if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: "Mes séances d’entraînement" }); return; }
        catch (err) { if (err && err.name === "AbortError") return; }
      }
    } catch { /* Partage de fichiers indisponible : lien Blob ci-dessous. */ }
    try {
      calendarObjectUrl = URL.createObjectURL(blob);
      if (openLink) { openLink.href = calendarObjectUrl; openLink.download = fileName; }
      if (fallback) fallback.hidden = false;
      fallback?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch {
      if (fallback) {
        fallback.hidden = false;
        const p = fallback.querySelector("p");
        if (p) p.textContent = "Impossible de préparer le fichier localement. Réessaie l’export ou contacte l’assistance.";
        if (openLink) openLink.hidden = true;
      }
    }
  });
  $("abonner-calendrier")?.addEventListener("click", async () => {
    const message = $("calendrier-abonnement-message");
    if (message) { message.textContent = "L’abonnement distant est désactivé : aucun lien ne transmet les données du plan dans une URL. Utilise l’export local .ics."; message.hidden = false; }
    return;
    /* Ancienne génération de lien conservée ci-dessous comme référence, jamais exécutée. */
    if (!cfg || !plan.length || !window.CalendarExport) return;
    const now = new Date();
    let exportPlan = genererPlan(cfg, journal, now, badSem, natSem, natJoursSem, hiitSem, hiitJoursSem, hiitData.historique, false, {}, douleurs, tournoisSem);
    const text = window.CalendarExport.buildICalendar(exportPlan, journal, {
      time: $("calendrier-heure").value || "09:00",
      alarm: $("calendrier-rappel").value || "at",
      period: $("calendrier-periode").value || "full"
    }, now);
    const bytes = new TextEncoder().encode(text);
    let data;
    // gzip réduit souvent le contenu .ics ; garder le format brut si CompressionStream n'existe pas.
    if (typeof CompressionStream === "function") {
      try {
        const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
        const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
        let binary = "";
        for (let i = 0; i < compressed.length; i++) binary += String.fromCharCode(compressed[i]);
        data = "g" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
      } catch { /* Compression non prise en charge par ce navigateur. */ }
    }
    if (!data) {
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      data = "r" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    }
    const url = `webcal://${location.host}/calendrier.ics?data=${data}`; // webcal correspond au transport HTTPS sécurisé.
    if (url.length > 2000) {
      if (message) {
        message.textContent = `Le lien d’abonnement fait ${url.length} caractères, au-delà de la limite de prudence (~2 000). Utilisez l’export fichier .ics ci-dessous comme solution de secours.`;
        message.hidden = false;
      }
      const fallback = $("calendrier-fallback"), openLink = $("ouvrir-ics");
      if (calendarObjectUrl) URL.revokeObjectURL(calendarObjectUrl);
      calendarObjectUrl = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
      if (openLink) openLink.href = calendarObjectUrl;
      if (fallback) fallback.hidden = false;
      fallback?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    if (message) {
      message.textContent = "Ouverture de l’abonnement Calendrier en lecture seule. Le lien contient le plan actuel ; les changements futurs du profil ne sont pas synchronisés automatiquement.";
      message.hidden = false;
    }
    window.location.href = url;
  });
  window.addEventListener("error", event => {
    const out = $("message");
    if (out && !out.textContent.includes("GEN-99")) { out.textContent = `Erreur APP-99 · v106 — Une erreur inattendue est survenue. Recharge l’application; les données déjà enregistrées restent locales.`; out.setAttribute("role", "alert"); }
    console.error("APP-99");
  });
  window.addEventListener("unhandledrejection", event => {
    const out = $("message");
    if (out) { out.textContent = `Erreur ASYNC-99 · v106 — Une opération a échoué. Réessaie; les données déjà enregistrées restent locales.`; out.setAttribute("role", "alert"); }
    console.error("ASYNC-99");
  });
  document.querySelectorAll("#niveau,#goalDistanceKm,#raceType,#course,#semaines,#frequenceCourse,#badminton,#repos,#denivele,#trailMaxLongMinutes,#trailWeekdayCapMinutes,#trailRecovery").forEach(field=>field.addEventListener("change",()=>{if(cfg){raisonRecalcul="Réglage modifié.";generer()}}));
  $("fcMax")?.addEventListener("change",()=>{const v=$("fcMax").value===""?null:validerFCMax(Number($("fcMax").value));if($("fcMax").value!==""&&v===null){$("message").textContent="Saisis une FC max entière comprise entre 80 et 240 bpm, ou laisse le champ vide.";$("fcMax").focus();return;}if(cfg){cfg={...cfg,fcMax:v};ecrire(CLE_REGLAGES,cfg);flush();afficher();}window.dispatchEvent(new Event("plan-data-changed"));});
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(reg => {
      // Vérifie le script du worker à l’ouverture et au retour au premier plan.
      const verifier = () => reg.update().catch(() => {});
      verifier();
      window.addEventListener("pageshow", verifier);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) verifier(); });
      let rechargementEnCours = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (rechargementEnCours) return;
        rechargementEnCours = true;
        window.location.reload();
      });
    }).catch(() => console.warn("Échec de mise à jour du service worker."));
  }
});
