// ===== DASHBOARD KPI =====
(() => {
  const $ = id => document.getElementById(id);
  const escHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const fmtMin = m => {
    m = Math.round(m);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
  };
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const toDate = d => d instanceof Date ? d : (typeof d === "string" ? lireDate(d.slice(0, 10)) : new Date(d));
  const dateStr = d => ecrireDate(toDate(d));
  const dateFR = iso => { const [a,m,j] = iso.split("-"); return `${j}/${m}/${a}`; };

  function statutJour(j, journal) {
    const date = dateStr(j.date);
    const entrees = Object.entries(journal).filter(([k, v]) => k.startsWith(`${date}|`) && v && typeof v === "object");
    return entrees.find(([k]) => k === j.cle)?.[1]
        || entrees.find(([, v]) => v.fait || v.manquee)?.[1]
        || {};
  }

  const TYPES_COURSE_A_PIED = new Set(["endurance", "fractionne", "seuil", "sortie_longue", "cotes", "enchainement", "course"]);
  function dplusReel(data) { const n=Number(data?.dplus); return data?.dplus!=null&&Number.isInteger(n)&&n>=0&&n<=9999?n:0; }
  function kpiSemaine(semaine, journal, etirements, planLength) {
    const seances = semaine.jours.filter(j => j.type !== "repos" && j.type !== "course");
    const faites = seances.filter(j => statutJour(j, journal).fait);
    const manquees = seances.filter(j => statutJour(j, journal).manquee);
    const prevu = seances.reduce((t, j) => t + j.exos.reduce((u, e) => u + e.duree, 0), 0);
    const realise = faites.reduce((t, j) => {
      const data = statutJour(j, journal), n = Number(data.dureeReelleMinutes);
      return t + (data.dureeReelleMinutes != null && Number.isFinite(n) && n >= 0 && n <= 600
        ? n * 60 : j.exos.reduce((u, e) => u + e.duree, 0));
    }, 0);
    const ressentis = { facile: 0, correct: 0, dur: 0 };
    faites.forEach(j => { const r = statutJour(j, journal).ressenti; if (r in ressentis) ressentis[r]++; });
    const parSport = {};
    seances.forEach(j => { parSport[j.type] = (parSport[j.type] || 0) + 1; });
    const faitesParSport = {};
    faites.forEach(j => { faitesParSport[j.type] = (faitesParSport[j.type] || 0) + 1; });
    const dplus = semaine.jours.filter(j => TYPES_COURSE_A_PIED.has(j.type)).reduce((t, j) => t + dplusReel(statutJour(j, journal)), 0);
    const etirementsFaits = semaine.jours.filter(j => {
      const d = dateStr(j.date);
      const e = (etirements || {})[d];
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

  function kpiGlobal(plan, journal, etirements) {
    const semaines = plan.map(s => kpiSemaine(s, journal, etirements, plan.length));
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
      <div class="kpi-barre-fill kpi-width-${p}"></div>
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
      <p class="kpi-ligne"><span>${s.faites}/${s.seances} séances</span><span>${fmtMin(s.realise / 60)} réel (ou estimé) / ${fmtMin(s.prevu / 60)} prévus</span></p>
      ${s.manquees ? `<p class="kpi-ligne manquee">${s.manquees} manquée(s)</p>` : ""}
      ${s.dplus ? `<p class="kpi-ligne">⛰️ ${s.dplus} m <abbr title="Dénivelé positif cumulé">D+</abbr> réel saisi</p>` : ""}
      ${s.etirementsFaits ? `<p class="kpi-ligne">🧘 ${s.etirementsFaits} jour(s) d'étirements</p>` : ""}
      ${s.nagesLibres ? `<p class="kpi-ligne">🏊 ${s.nagesLibres} nage(s) libre(s) · ${fmtMin(s.dureeNages)}</p>` : ""}
      ${rMax > 1 ? `<div class="kpi-ressentis" aria-label="Ressenti">
        <span class="r-facile flex-poids-${Math.max(1,Math.min(100,Math.round((s.ressentis.facile || 0.01)*10)))}">${s.ressentis.facile || ""}</span>
        <span class="r-correct flex-poids-${Math.max(1,Math.min(100,Math.round((s.ressentis.correct || 0.01)*10)))}">${s.ressentis.correct || ""}</span>
        <span class="r-dur flex-poids-${Math.max(1,Math.min(100,Math.round((s.ressentis.dur || 0.01)*10)))}">${s.ressentis.dur || ""}</span>
      </div>` : ""}
    </article>`;
  }

  function moyenneParSemainePassees(weeks, plan, today = new Date()) {
    const now = toDate(today);
    const todayIso = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
    const finished = (Array.isArray(plan) ? plan : []).map((week, i) => {
      const dates = (week?.jours || []).map(day => typeof day.date === "string" ? day.date.slice(0,10) : dateStr(day.date));
      return { past: dates.length > 0 && dates.every(date => date < todayIso), minutes: (weeks[i]?.realise || 0) / 60 };
    }).filter(week => week.past);
    const count = finished.length;
    return { count, minutes: count ? Math.round(finished.reduce((sum, week) => sum + week.minutes, 0) / count) : 0 };
  }
  window.DashboardAverage = { calculate: moyenneParSemainePassees };
  window.DashboardKm = { distanceStats, targetProgression, formatKm: fmtKm, htmlTarget: htmlKmTarget };

  function distanceStats(journal, today = new Date()) {
    const now = toDate(today);
    const weekday = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekday, 12);
    const previousMonday = new Date(monday); previousMonday.setDate(previousMonday.getDate() - 7);
    const nextMonday = new Date(monday); nextMonday.setDate(nextMonday.getDate() + 7);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    let total = 0, current = 0, previous = 0;
    Object.entries(journal || {}).forEach(([key, data]) => {
      const n = Number(data?.distanceReelleKm);
      if (data?.distanceReelleKm == null || !Number.isFinite(n) || n < 0 || n > 999.9 || !Number.isInteger(n * 10)) return;
      const found = key.match(/^extra\|(\d{4}-\d{2}-\d{2})\|/)?.[1] ||
        (key.match(/(?:^|\|)(\d{4}-\d{2}-\d{2})(?:\||$)/) || [])[1];
      total += n;
      if (found && found >= iso(monday) && found < iso(nextMonday)) current += n;
      else if (found && found >= iso(previousMonday) && found < iso(monday)) previous += n;
    });
    return { total, current, previous, change: previous === 0 ? null : (current - previous) / previous * 100 };
  }

  function targetProgression(current, previous) {
    if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) return { status:"reference-absente" };
    const target = previous * 1.10;
    const remaining = Math.max(0, target - current);
    const atteint = current >= target - 1e-9;
    return { status:atteint ? (current > target + 1e-9 ? "depasse" : "atteint") : "reste", target, remaining:atteint ? 0 : remaining, excess:Math.max(0, current - target) };
  }
  function fmtKm(value) { return value.toFixed(1).replace(".", ","); }
  function htmlKmTarget(km) {
    const t = targetProgression(km.current, km.previous);
    if (t.status === "reference-absente") return `<div class="km-target" role="group" aria-label="Kilomètres restants : pas de référence. Aucun kilométrage la semaine précédente."><strong>—</strong><small>Pas de référence : aucun kilométrage la semaine précédente.</small></div>`;
    if (t.status === "reste") return `<div class="km-target" role="group" aria-label="Reste ${fmtKm(t.remaining)} kilomètres pour une hausse de 10 pour cent. Objectif +10 % : ${fmtKm(t.target)} kilomètres"><strong>Reste ${fmtKm(t.remaining)} km</strong><small>Objectif +10 % : ${fmtKm(t.target)} km</small></div>`;
    return `<div class="km-target" role="group" aria-label="Objectif +10 pour cent atteint${t.status === "depasse" ? `, dépassement ${fmtKm(t.excess)} kilomètres, ne pas augmenter davantage` : ""}. Objectif +10 % : ${fmtKm(t.target)} kilomètres"><strong>✓ Atteint</strong><small>Objectif +10 % : ${fmtKm(t.target)} km${t.status === "depasse" ? ` · Dépassement ${fmtKm(t.excess)} km` : ""}</small></div>`;
  }
  const htmlLegendeKm = () => `<ul class="km-gauge-legende" aria-label="Seuils de progression">
        <li><span class="km-gauge-pastille km-gauge-pastille-jaune" aria-hidden="true"></span><span>Jaune <strong>&lt; 7,5 %</strong></span></li>
        <li><span class="km-gauge-pastille km-gauge-pastille-verte" aria-hidden="true"></span><span>Vert <strong>7,5–12,5 %</strong></span></li>
        <li><span class="km-gauge-pastille km-gauge-pastille-rouge" aria-hidden="true"></span><span>Rouge <strong>&gt; 12,5 %</strong></span></li>
      </ul>`;

  function htmlProgressionGauge(km) {
    const change = km.change;
    if (change == null || !Number.isFinite(Number(change))) return `<section class="km-gauge km-gauge-indisponible" aria-label="Progression semaine sur semaine non calculable"><p class="kpi-titre km-gauge-titre">Progression semaine sur semaine</p><p class="kpi-valeur km-gauge-valeur">non calculable</p><p class="kpi-sous">Aucun kilométrage saisi la semaine précédente.</p><div class="km-gauge-bottom">${htmlLegendeKm()}${htmlKmTarget(km)}</div></section>`;
    const valeur = Number(change);
    // Échelle linéaire : -100 % à gauche, 0 % en haut, +100 % à droite.
    // Seule l'aiguille est bornée ; l'étiquette conserve la valeur réelle.
    const anglePourcentage = v => Math.max(-100, Math.min(100, v)) * 0.9;
    const angle = anglePourcentage(valeur);
    const label = `${valeur > 0 ? "+" : ""}${valeur.toFixed(1).replace(".", ",")} %`;
    const labelAccessible = label.replace("−", "moins ").replace("+", "plus ");
    const cx = 140, cy = 130, radius = 96;
    const arc = (from, to, r = radius) => {
      const arcPoint = degrees => {
        const radians = degrees * Math.PI / 180;
        return [cx + r * Math.cos(radians), cy + r * Math.sin(radians)];
      };
      const [x1, y1] = arcPoint(from), [x2, y2] = arcPoint(to);
      return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    };
    const angleAxe = v => 180 + (Math.max(-100, Math.min(100, v)) + 100) * 0.9;
    const angleSeuilBas = angleAxe(7.5);
    const angleSeuilHaut = angleAxe(12.5);
    return `<section class="km-gauge" aria-label="Progression semaine sur semaine">
      <p class="km-gauge-titre">Progression semaine sur semaine</p>
      <svg class="km-gauge-svg" viewBox="0 0 280 166" role="img" aria-label="Progression ${labelAccessible}. Aiguille bornée à moins 100 ou plus 100 pour cent. Seuils : jaune sous 7,5 %, vert de 7,5 à 12,5 %, rouge au-dessus de 12,5 %.">
        <path class="km-gauge-arc km-gauge-arc-jaune" d="${arc(180, angleSeuilBas)}" fill="none" stroke="#d4a71e" stroke-width="15" stroke-linecap="butt"/>
        <path class="km-gauge-arc km-gauge-arc-verte" d="${arc(angleSeuilBas, angleSeuilHaut)}" fill="none" stroke="#27834e" stroke-width="15" stroke-linecap="butt"/>
        <path class="km-gauge-arc km-gauge-arc-rouge" d="${arc(angleSeuilHaut, 360)}" fill="none" stroke="#a93132" stroke-width="15" stroke-linecap="butt"/>
        <path class="km-gauge-guide" d="${arc(180, 360, 79)}" fill="none" stroke="#81909a" stroke-width="2" stroke-linecap="round"/>
        <polygon class="km-gauge-aiguille" points="140,47 133,76 147,76" transform="rotate(${angle} 140 130)" fill="var(--km-aiguille, #172d3e)" stroke="var(--km-aiguille-contour, #ffffff)" stroke-width="1.5" stroke-linejoin="round"/>
        <circle class="km-gauge-pivot-anneau" cx="140" cy="130" r="7" fill="var(--km-pivot-anneau, #ffffff)" stroke="var(--km-pivot-contour, #172d3e)" stroke-width="2"/><circle class="km-gauge-pivot" cx="140" cy="130" r="2.5" fill="var(--km-pivot, #172d3e)"/>
      </svg>
      <p class="km-gauge-valeur">${label}</p>
      <div class="km-gauge-bottom">${htmlLegendeKm()}${htmlKmTarget(km)}</div>
    </section>`;
  }

  function htmlGlobal(g, plan, journal) {
    const t = g.totaux;
    const km = distanceStats(journal);
    // L'adhérence au planning ne porte que sur les séances dont la date est passée.
    const aujourdHui = dateStr(new Date());
    const seancesPassees = (Array.isArray(plan) ? plan : []).flatMap(semaine => semaine?.jours || [])
      .filter(j => j.type !== "repos" && j.type !== "course" && dateStr(j.date) < aujourdHui);
    const faitesPassees = seancesPassees.filter(j => statutJour(j, journal).fait).length;
    const regularite = pct(faitesPassees, seancesPassees.length);
    const volume = fmtMin(t.realise / 60);
    const prevu = fmtMin(t.prevu / 60);
    const moyennePassees = moyenneParSemainePassees(g.semaines, plan, new Date());
    const repartition = Object.entries(g.semaines.reduce((acc, s) => {
      Object.entries(s.faitesParSport).forEach(([k, v]) => { acc[k] = (acc[k] || 0) + v; });
      return acc;
    }, {})).sort((a, b) => b[1] - a[1]);
    const totalSports = repartition.reduce((t, [, v]) => t + v, 0) || 1;
    return `<div class="kpi-grille">
      ${carteKpi("Régularité", `${regularite}%`, `${faitesPassees} / ${seancesPassees.length} séances`, barre(faitesPassees, seancesPassees.length, "Régularité"))}
      ${carteKpi("Volume réalisé", volume, `durée réelle saisie, sinon estimée · ${prevu} prévues`, barre(t.realise, t.prevu || 1, "Volume"))}
      ${carteKpi("Moyenne par semaine", fmtMin(moyennePassees.minutes), moyennePassees.count ? `${moyennePassees.count} semaine(s) passée(s) du programme` : "Aucune semaine passée du programme")}
      ${carteKpi("Meilleure série", `${g.serieMax} sem.`, "semaines consécutives actives")}
      ${carteKpi("Séances manquées", t.manquees, t.manquees ? "pense aux reports" : "aucune, bravo")}
      ${carteKpi("Kilométrage total", `${km.total.toFixed(1).replace(".", ",")} km`, "somme des distances réelles saisies")}
      ${carteKpi("Kilométrage de la semaine", `${km.current.toFixed(1).replace(".", ",")} km`, "du lundi au dimanche")}
      ${htmlProgressionGauge(km)}
      ${carteKpi("Dénivelé cumulé", `${t.dplus} m`, "D+ réel saisi sur les sorties course à pied")}
      ${carteKpi("Étirements", `${t.etirementsFaits} j`, "jours validés")}
      ${carteKpi("Natation libre", `${t.nagesLibres} · ${fmtMin(t.dureeNages)}`, "séances hors plan")}
    </div>
    <div class="kpi-bloc">
      <h4>Ressenti global</h4>
      <div class="kpi-ressentis grand" aria-label="Répartition des ressentis">
        <span class="r-facile flex-poids-${Math.max(1,Math.min(100,Math.round((t.facile || 0.01)*10)))}">${t.facile ? `${t.facile} facile${t.facile>1?"s":""}` : ""}</span>
        <span class="r-correct flex-poids-${Math.max(1,Math.min(100,Math.round((t.correct || 0.01)*10)))}">${t.correct ? `${t.correct} correct${t.correct>1?"s":""}` : ""}</span>
        <span class="r-dur flex-poids-${Math.max(1,Math.min(100,Math.round((t.dur || 0.01)*10)))}">${t.dur ? `${t.dur} dur${t.dur>1?"s":""}` : ""}</span>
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
    const contenu = $("dashboard-contenu");
    if (!contenu) return;
    const snap = window.planApp.snapshot();
    const plan = snap.plan || [];
    if (!plan.length || !snap.cfg) {
      contenu.innerHTML = `<p class="gris">Génère un plan pour voir tes indicateurs.</p>`;
      $("dashboard-sous-titre").textContent = "";
      return;
    }
    const g = kpiGlobal(plan, snap.journal || {}, snap.etirements || {});
    const journal=snap.journal||{};
    const alertDouleur=typeof alerteDouleur==="function"?alerteDouleur(snap.douleurs||{}):null;
    const totRpe=[]; plan.forEach(s=>(s.jours||[]).forEach(j=>{const date=dateStr(j.date),c=Object.entries(journal).filter(([k])=>k.startsWith(date+"|")),e=journal[j.cle]||(c.find(([,v])=>v?.fait)||[null,{}])[1];if(e?.fait&&Number.isInteger(Number(e.rpe))&&Number(e.rpe)>=1&&Number(e.rpe)<=10)totRpe.push({rpe:Number(e.rpe),charge:window.chargeEntrainement.chargeSeance(j,e),date});}));
    const weeks=window.chargeEntrainement.chargeSemaine(plan,journal);
    const acute=window.chargeEntrainement.chargeAigue(plan,journal), chronic=window.chargeEntrainement.chargeChronique(plan,journal), ratio=window.chargeEntrainement.acwr(acute,chronic);
    const douleursTotal=Object.values(snap.douleurs||{}).reduce((n,x)=>n+(Array.isArray(x)?x.length:0),0);
    $("dashboard-sous-titre").textContent = `${plan.length} semaines · ${g.totaux.faites}/${g.totaux.seances} séances faites`;
    contenu.innerHTML = `
      ${alertDouleur?`<p class="alerte-douleur ${alertDouleur.niveau}" role="status" aria-live="polite">${escHTML(alertDouleur.message)}</p>`:""}
      <div class="charge-resume"><h3>Charge d’entraînement</h3><p class="aide-sport"><abbr title="Évaluation subjective de l’effort, de 1 à 10">RPE</abbr> : effort ressenti (1–10). <abbr title="Ratio de charge aiguë/chronique">ACWR</abbr> : comparaison descriptive entre périodes récentes et antérieures, pas un diagnostic ni une zone de sécurité; le repère 0,8–1,3 ne garantit rien individuellement. La charge est partielle : seuls les RPE saisis alimentent ce calcul, certaines activités libres/sports peuvent manquer.</p>${totRpe.length?`<div class="charge-cartes">${carteKpi("Charge aiguë · 7 jours",Math.round(acute),"minutes × RPE")}${carteKpi(`<abbr title="Ratio de charge aiguë/chronique">ACWR</abbr>`,ratio==null?"—":ratio.toFixed(2),ratio==null?"Historique insuffisant":window.chargeEntrainement.niveauAcwr(ratio))}</div><div class="charge-histogramme" role="img" aria-label="Charge hebdomadaire calculée avec RPE">${weeks.map(w=>`<div class="charge-colonne"><span>${Math.round(w.charge)}</span><i class="charge-height-${Math.max(3,Math.min(100,Math.round(w.charge/Math.max(1,...weeks.map(x=>x.charge))*100)))}"></i><small>${w.date.slice(8,10)}/${w.date.slice(5,7)}</small></div>`).join("")}</div>`:`<p class="gris">Aucun RPE renseigné pour les séances faites.</p>`}</div>
      <div class="carte-douleurs"><h3>Douleurs signalées</h3><strong>${douleursTotal}</strong><span>signalement(s) enregistré(s)</span></div>
      <div class="dashboard-onglets" role="tablist">
        <button role="tab" data-dash="global" class="actif" aria-selected="true">Vue d'ensemble</button>
        <button role="tab" data-dash="semaines" aria-selected="false">Par semaine</button>
      </div>
      <div id="dash-panneau-global" class="dash-panneau">${htmlGlobal(g, plan, journal)}</div>
      <div id="dash-panneau-semaines" class="dash-panneau cache">${htmlSemaines(g)}</div>`;
    contenu.querySelectorAll("[data-dash]").forEach(b => {
      b.addEventListener("click", () => {
        contenu.querySelectorAll("[data-dash]").forEach(x => {
          const on = x === b;
          x.classList.toggle("actif", on);
          x.setAttribute("aria-selected", String(on));
        });
        $("dash-panneau-global").classList.toggle("cache", b.dataset.dash !== "global");
        $("dash-panneau-semaines").classList.toggle("cache", b.dataset.dash !== "semaines");
      });
    });
  }

  let rolloverTimer;
  function programmerRollover() {
    clearTimeout(rolloverTimer);
    const now = new Date(), days = (8 - now.getDay()) % 7 || 7;
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 0, 0, 0, 50);
    rolloverTimer = setTimeout(() => { rendre(); programmerRollover(); }, Math.max(1000, next.getTime() - now.getTime()));
  }
  function actualiserAuRetour() { rendre(); programmerRollover(); }
  document.addEventListener("DOMContentLoaded", () => {
    rendre(); programmerRollover();
    window.addEventListener("pageshow", actualiserAuRetour);
    window.addEventListener("focus", actualiserAuRetour);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) actualiserAuRetour(); });
    window.addEventListener("plan-data-changed", () => {
      clearTimeout(window.__dashT);
      window.__dashT = setTimeout(rendre, 250);
    });
    window.addEventListener("dashboard-data-changed", () => {
      clearTimeout(window.__dashT);
      window.__dashT = setTimeout(rendre, 250);
    });
  });
})();
