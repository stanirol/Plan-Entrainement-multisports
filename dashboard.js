// ===== DASHBOARD KPI =====
(() => {
  const $ = id => document.getElementById(id);
  const fmtMin = m => {
    m = Math.round(m);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
  };
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const toDate = d => d instanceof Date ? d : (typeof d === "string" ? lireDate(d.slice(0, 10)) : new Date(d));
  const dateStr = d => ecrireDate(toDate(d));
  const debutSemaine = d => { const r = new Date(d); r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); r.setHours(0,0,0,0); return r; };
  const semainesEntre = (a, b) => Math.round((b - a) / (7 * 86400000)) + 1;

  function statutJour(j, journal) {
    const date = dateStr(j.date);
    const entrees = Object.entries(journal).filter(([k, v]) => k.startsWith(`${date}|`) && v && typeof v === "object");
    return entrees.find(([k]) => k === j.cle)?.[1]
        || entrees.find(([, v]) => v.fait || v.manquee)?.[1]
        || {};
  }

  function kpiSemaine(semaine, journal, planLength) {
    const seances = semaine.jours.filter(j => j.type !== "repos" && j.type !== "course");
    const faites = seances.filter(j => statutJour(j, journal).fait);
    const manquees = seances.filter(j => statutJour(j, journal).manquee);
    const prevu = seances.reduce((t, j) => t + j.exos.reduce((u, e) => u + e.duree, 0), 0);
    const realise = faites.reduce((t, j) => t + j.exos.reduce((u, e) => u + e.duree, 0), 0);
    const ressentis = { facile: 0, correct: 0, dur: 0 };
    faites.forEach(j => { const r = statutJour(j, journal).ressenti; if (r in ressentis) ressentis[r]++; });
    const parSport = {};
    seances.forEach(j => { parSport[j.type] = (parSport[j.type] || 0) + 1; });
    const faitesParSport = {};
    faites.forEach(j => { faitesParSport[j.type] = (faitesParSport[j.type] || 0) + 1; });
    const dplus = faites.filter(j => j.type === "sortie_longue").reduce((t, j) => t + (Number(statutJour(j, journal).dplus) || 0), 0);
    const etirementsFaits = semaine.jours.filter(j => {
      const d = dateStr(j.date);
      const e = (window.__journalEtirements || {})[d];
      return e?.fait === true;
    }).length;
    const nagesLibres = Object.entries(journal).filter(([k, v]) => {
      if (v?.sportLibre !== "natation") return false;
      const d = k.split("|")[1];
      return d >= dateStr(semaine.date) && d <= dateStr(ajouterJours(toDate(semaine.date), 6));
    });
    return {
      numero: semaine.numero, total: planLength,
      seances: seances.length, faites: faites.length, manquees: manquees.length,
      prevu, realise, ressentis, parSport, faitesParSport, dplus,
      etirementsFaits, nagesLibres: nagesLibres.length,
      dureeNages: nagesLibres.reduce((t, [, v]) => t + (Number(v.dureeMinutes) || 0), 0),
      allege: semaine.allege, affutage: semaine.affutage, estCourse: semaine.estCourse
    };
  }

  function kpiGlobal(plan, journal) {
    const semaines = plan.map(s => kpiSemaine(s, journal, plan.length));
    const totaux = semaines.reduce((t, s) => ({
      seances: t.seances + s.seances, faites: t.faites + s.faites, manquees: t.manquees + s.manquees,
      prevu: t.prevu + s.prevu, realise: t.realise + s.realise, dplus: t.dplus + s.dplus,
      etirementsFaits: t.etirementsFaits + s.etirementsFaits,
      nagesLibres: t.nagesLibres + s.nagesLibres, dureeNages: t.dureeNages + s.dureeNages,
      facile: t.facile + s.ressentis.facile, correct: t.correct + s.ressentis.correct, dur: t.dur + s.ressentis.dur
    }), { seances:0, faites:0, manquees:0, prevu:0, realise:0, dplus:0, etirementsFaits:0, nagesLibres:0, dureeNages:0, facile:0, correct:0, dur:0 });
    // Série actuelle de semaines consécutives avec >= 1 séance faite
    let serie = 0, serieMax = 0;
    semaines.forEach(s => { if (s.faites > 0) { serie++; serieMax = Math.max(serieMax, serie); } else serie = 0; });
    return { semaines, totaux, serieMax, serieActuelle: serie };
  }

  function barre(valeur, max, libelle) {
    const p = pct(valeur, max);
    return `<div class="kpi-barre" role="img" aria-label="${libelle} : ${p}%">
      <div class="kpi-barre-fill" style="width:${p}%"></div>
    </div>`;
  }

  function carteKpi(titre, valeur, sous, extra = "") {
    return `<article class="kpi-carte">
      <p class="kpi-titre">${titre}</p>
      <p class="kpi-valeur">${valeur}</p>
      <p class="kpi-sous">${sous || ""}</p>
      ${extra}
    </article>`;
  }

  function htmlSemaine(s) {
    const p = pct(s.faites, s.seances);
    const rMax = Math.max(1, s.ressentis.facile + s.ressentis.correct + s.ressentis.dur);
    return `<article class="kpi-semaine${s.allege ? " allege" : ""}${s.affutage ? " affutage" : ""}${s.estCourse ? " course" : ""}">
      <header class="kpi-semaine-entete">
        <strong>Semaine ${s.numero}${s.allege ? " · allégée" : ""}${s.affutage ? " · affûtage" : ""}${s.estCourse ? " · 🎯" : ""}</strong>
        <span class="kpi-badge ${p >= 80 ? "ok" : p >= 50 ? "moyen" : "faible"}">${p}%</span>
      </header>
      ${barre(s.faites, s.seances, "Séances faites")}
      <p class="kpi-ligne"><span>${s.faites}/${s.seances} séances</span><span>${fmtMin(s.realise / 60)} / ${fmtMin(s.prevu / 60)}</span></p>
      ${s.manquees ? `<p class="kpi-ligne manquee">${s.manquees} manquée(s)</p>` : ""}
      ${s.dplus ? `<p class="kpi-ligne">⛰️ ${s.dplus} m D+</p>` : ""}
      ${s.etirementsFaits ? `<p class="kpi-ligne">🧘 ${s.etirementsFaits} jour(s) d'étirements</p>` : ""}
      ${s.nagesLibres ? `<p class="kpi-ligne">🏊 ${s.nagesLibres} nage(s) libre(s) · ${fmtMin(s.dureeNages)}</p>` : ""}
      ${rMax > 1 ? `<div class="kpi-ressentis" aria-label="Ressenti">
        <span class="r-facile" style="flex:${s.ressentis.facile || 0.01}">${s.ressentis.facile || ""}</span>
        <span class="r-correct" style="flex:${s.ressentis.correct || 0.01}">${s.ressentis.correct || ""}</span>
        <span class="r-dur" style="flex:${s.ressentis.dur || 0.01}">${s.ressentis.dur || ""}</span>
      </div>` : ""}
    </article>`;
  }

  function htmlGlobal(g, plan) {
    const t = g.totaux;
    const regularite = pct(t.faites, t.seances);
    const volume = fmtMin(t.realise / 60);
    const prevu = fmtMin(t.prevu / 60);
    const semaineMoy = g.semaines.length ? fmtMin((t.realise / 60) / g.semaines.length) : "0 min";
    const rMax = Math.max(1, t.facile + t.correct + t.dur);
    const repartition = Object.entries(g.semaines.reduce((acc, s) => {
      Object.entries(s.faitesParSport).forEach(([k, v]) => { acc[k] = (acc[k] || 0) + v; });
      return acc;
    }, {})).sort((a, b) => b[1] - a[1]);
    const totalSports = repartition.reduce((t, [, v]) => t + v, 0) || 1;
    return `<div class="kpi-grille">
      ${carteKpi("Régularité", `${regularite}%`, `${t.faites} / ${t.seances} séances`, barre(t.faites, t.seances, "Régularité"))}
      ${carteKpi("Volume réalisé", volume, `sur ${prevu} prévues`, barre(t.realise, t.prevu || 1, "Volume"))}
      ${carteKpi("Moyenne / semaine", semaineMoy, `${g.semaines.length} semaines`)}
      ${carteKpi("Meilleure série", `${g.serieMax} sem.`, "semaines consécutives actives")}
      ${carteKpi("Séances manquées", t.manquees, t.manquees ? "pense aux reports" : "aucune, bravo")}
      ${carteKpi("Dénivelé cumulé", `${t.dplus} m`, "sur les sorties longues")}
      ${carteKpi("Étirements", `${t.etirementsFaits} j`, "jours validés")}
      ${carteKpi("Natation libre", `${t.nagesLibres} · ${fmtMin(t.dureeNages)}`, "séances hors plan")}
    </div>
    <div class="kpi-bloc">
      <h4>Ressenti global</h4>
      <div class="kpi-ressentis grand" aria-label="Répartition des ressentis">
        <span class="r-facile" style="flex:${t.facile || 0.01}">${t.facile ? `${t.facile} facile${t.facile>1?"s":""}` : ""}</span>
        <span class="r-correct" style="flex:${t.correct || 0.01}">${t.correct ? `${t.correct} correct${t.correct>1?"s":""}` : ""}</span>
        <span class="r-dur" style="flex:${t.dur || 0.01}">${t.dur ? `${t.dur} dur${t.dur>1?"s":""}` : ""}</span>
      </div>
    </div>
    <div class="kpi-bloc">
      <h4>Répartition par sport (séances faites)</h4>
      <ul class="kpi-sports">${repartition.length ? repartition.map(([k, v]) => {
        const info = (typeof TYPES !== "undefined" && TYPES[k]) || { nom: k };
        return `<li><span>${info.nom}</span>${barre(v, totalSports, info.nom)}<strong>${v}</strong></li>`;
      }).join("") : `<li class="gris">Aucune séance faite pour l'instant.</li>`}</ul>
    </div>`;
  }

  function htmlSemaines(g) {
    return `<div class="kpi-semaines">${g.semaines.map(htmlSemaine).join("")}</div>`;
  }

  function rendre() {
    if (!window.planApp) return;
    const snap = window.planApp.snapshot();
    const plan = snap.plan || [];
    if (!plan.length || !snap.cfg) {
      $("dashboard-contenu").innerHTML = `<p class="gris">Génère un plan pour voir tes indicateurs.</p>`;
      $("dashboard-sous-titre").textContent = "";
      return;
    }
    window.__journalEtirements = snap.etirements || {};
    const g = kpiGlobal(plan, snap.journal || {});
    $("dashboard-sous-titre").textContent = `${plan.length} semaines · ${g.totaux.faites}/${g.totaux.seances} séances faites`;
    $("dashboard-contenu").innerHTML = `
      <div class="dashboard-onglets" role="tablist">
        <button role="tab" data-dash="global" class="actif" aria-selected="true">Vue d'ensemble</button>
        <button role="tab" data-dash="semaines" aria-selected="false">Par semaine</button>
      </div>
      <div id="dash-panneau-global" class="dash-panneau">${htmlGlobal(g, plan)}</div>
      <div id="dash-panneau-semaines" class="dash-panneau cache">${htmlSemaines(g)}</div>`;
    $("dashboard-contenu").querySelectorAll("[data-dash]").forEach(b => {
      b.addEventListener("click", () => {
        $("dashboard-contenu").querySelectorAll("[data-dash]").forEach(x => {
          const on = x === b;
          x.classList.toggle("actif", on);
          x.setAttribute("aria-selected", String(on));
        });
        $("dash-panneau-global").classList.toggle("cache", b.dataset.dash !== "global");
        $("dash-panneau-semaines").classList.toggle("cache", b.dataset.dash !== "semaines");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    rendre();
    window.addEventListener("plan-data-changed", () => {
      clearTimeout(window.__dashT);
      window.__dashT = setTimeout(rendre, 250);
    });
  });
})();
