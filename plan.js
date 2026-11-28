function genererPlan(cfg, journal = {}, aujourdhui = new Date(), badSem = {}) {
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
    const affutage = course !== null && cfg.semaines - s <= (obj?.trail ? 2 : 1);
    const allege = !affutage && s % 4 === 0;
    let facteur = Math.min(1.4, 1 + 0.08 * montee);
    let longueSemaine = longue;
    if (allege || affutage) { facteur *= 0.7; longueSemaine *= 0.7; }
    else { montee++; longue = Math.min(longueMax, longue * 1.1); }

    // Badminton propre à la semaine, sinon réglage par défaut
    const bad = badSem[ecrireDate(lundi)] || cfg.badminton;
    const types = planSemaine({ ...cfg, badminton: bad }, s, allege, affutage);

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
          if (["fractionne", "seuil", "sortie_longue", "cotes", "enchainement"].includes(type)) type = "endurance";
          else if (["renfo", "pliometrie", "corde", "rameur"].includes(type)) type = "gainage";
          if (type === "badminton" && reste < 3) type = "repos";
        }
      }
      const cle = `${ecrireDate(date)}|${type}`;
      const a = ecrireDate(date) > ajd && !journal[cle]?.fait ? ajuste : 1;
      const exos = exercices(type, cfg, {
        facteur: (special ? 0.6 : facteur) * a, leger: leger || a < 1, longue: longueSemaine * a, trail: obj?.trail,
        finCourse: obj && !obj.trail && cfg.niveau !== "debutant" && !leger && !affutage && s % 2 === 1,
        remplacements: journal[cle]?.remplacements
      });
      const dplus = obj?.trail && type === "sortie_longue" && Number(cfg.denivele) > 0
        ? Math.round(Number(cfg.denivele) * 0.4 * Math.min(1, longueSemaine * a / longueMax) / 50) * 50 : 0;
      return { jour: JOURS[i], date, cle, type, exos, dplus };
    });
    plan.push({
      numero: s, date: lundi, allege, affutage,
      estCourse: jours.some(j => j.type === "course"),
      badminton: bad, jours
    });
  }
  return plan;
}
