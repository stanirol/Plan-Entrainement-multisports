/* Bibliothèque d'étirements et séances guidées, sans dépendance au plan sportif. */
(() => {
  const postures = [
    {id:"fente", nom:"Fente basse", duree:45, cotes:2, zone:"Hanches", consigne:"Pose un genou au sol, avance l’autre pied et bascule doucement le bassin vers l’avant. Garde le buste grand, sans cambrer. Respire lentement."},
    {id:"assis", nom:"Pli avant assis", duree:40, cotes:1, zone:"Ischio-jambiers", consigne:"Assieds-toi jambes allongées (genoux souples). Penche-toi depuis les hanches vers l’avant, sans tirer ni rebondir. Laisse la nuque détendue."},
    {id:"chat-vache", nom:"Chat-vache", duree:60, cotes:1, zone:"Dos", consigne:"À quatre pattes, alterne doucement dos rond en soufflant et poitrine ouverte en inspirant. Mobilise la colonne sans forcer la nuque."},
    {id:"bras", nom:"Bras en travers", duree:30, cotes:2, zone:"Épaules", consigne:"Amène un bras tendu devant la poitrine et rapproche-le avec l’autre avant-bras. Épaules basses, sans torsion douloureuse."},
    {id:"mollet", nom:"Mollet au mur", duree:30, cotes:2, zone:"Mollets", consigne:"Mains au mur, recule une jambe et garde son talon au sol, pointe vers l’avant. Plie légèrement la jambe avant et change de côté."},
    {id:"quadriceps", nom:"Quadriceps debout", duree:30, cotes:2, zone:"Quadriceps", consigne:"Debout près d’un appui, saisis la cheville derrière toi. Genoux proches, bassin neutre, sans tirer sur le genou."},
    {id:"poitrine", nom:"Ouverture de poitrine", duree:30, cotes:1, zone:"Poitrine", consigne:"Entrelace les mains derrière le dos ou pose les avant-bras sur un encadrement. Ouvre la poitrine doucement, épaules basses."},
    {id:"thoracique", nom:"Rotation thoracique", duree:60, cotes:2, zone:"Dos et thorax", consigne:"À quatre pattes ou allongé sur le côté, tourne le haut du dos en accompagnant le regard. Garde le bassin stable et reste dans une amplitude confortable."}
  ];
  const byId = Object.fromEntries(postures.map(p => [p.id,p]));
  // Chaque étape représente un côté distinct lorsque cotes vaut 2.
  const routine = (nom, objectif, ids, cibleSecondes, dynamique=false) => ({nom, objectif, ids, cibleSecondes, dynamique});
  const seances = [
    routine("Mobilité matinale",8,["chat-vache","thoracique","fente","mollet","quadriceps","bras"],480),
    routine("Après sortie",12,["fente","assis","mollet","quadriceps","thoracique","poitrine","bras"],720),
    routine("Après badminton",10,["fente","quadriceps","mollet","assis","bras","thoracique"],600),
    routine("Soir / récupération",10,["chat-vache","thoracique","assis","poitrine","fente","bras"],600),
    routine("Avant sport",5,["chat-vache","fente","bras","mollet"],300,true)
  ];
  const total = s => s.cibleSecondes;
  function etapes(s) {
    const steps=[];
    const postureSeconds=s.ids.reduce((n,id)=>n+byId[id].duree*byId[id].cotes,0);
    const transitions=Math.max(0,s.ids.length-1), pauseTotale=Math.max(0,s.cibleSecondes-postureSeconds);
    const base=transitions?Math.floor(pauseTotale/transitions):pauseTotale, reste=transitions?pauseTotale%transitions:pauseTotale;
    for (let index=0; index<s.ids.length; index++) {
      const p=byId[s.ids[index]];
      for (let side=0; side<p.cotes; side++) steps.push({id:p.id,nom:p.nom,zone:p.zone,consigne:p.consigne,duree:p.duree,cote:p.cotes===2?(side===0?"Côté gauche":"Côté droit"):"", dynamique:s.dynamique});
      if(index<transitions) steps.push({nom:"Transition et respiration",zone:"Changement de posture",consigne:"Installe-toi calmement dans la posture suivante et respire sans forcer.",duree:base+(index<reste?1:0),cote:"",dynamique:s.dynamique});
    }
    if(transitions===0 && pauseTotale) steps.push({nom:"Respiration calme",zone:"Récupération",consigne:"Respire tranquillement, sans forcer.",duree:pauseTotale,cote:"",dynamique:s.dynamique});
    return steps;
  }
  window.BibliothequeEtirements={postures,seances,total,etapes};
})();
