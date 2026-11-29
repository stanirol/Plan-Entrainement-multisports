/* Profils et plans conservés uniquement dans le stockage local de cet appareil. */
(() => {
  const $ = id => document.getElementById(id);
  const PROFILE_KEY = "multisportProfilsV1", ACTIVE_KEY = "multisportProfilActifV1";
  const EMPTY = () => ({cfg:null,journal:{},badSem:{},plan:[]});
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ready = () => window.planApp;
  let activeProfile = null, activePlanId = null, plansCache = [], restoring = false;
  const localProfiles = () => { try { const p=JSON.parse(localStorage.getItem(PROFILE_KEY)); return p&&typeof p==="object"&&!Array.isArray(p)?p:{}; } catch { return {}; } };
  const writeProfiles = p => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  const note = (text, error=false) => { $("compte-message").textContent=text; $("compte-message").classList.toggle("erreur",error); };
  const clone = x => JSON.parse(JSON.stringify(x));
  const currentData = () => ready()?.snapshot() || EMPTY();
  function loadProfileData(data) { restoring=true; try { ready().load(data||EMPTY()); } finally { restoring=false; } }
  function ensureProfile() {
    const profiles=localProfiles();
    let id=localStorage.getItem(ACTIVE_KEY);
    if (!id || !profiles[id]) {
      id="profil-"+Date.now().toString(36);
      // L'application a déjà chargé les anciennes clés locales : les intégrer au premier profil.
      profiles[id]={name:"Mon profil",data:currentData(),plans:[]};
      localStorage.setItem(ACTIVE_KEY,id); writeProfiles(profiles);
    } else {
      const p=profiles[id];
      // Migration non destructive des anciens réglages/journaux mono-profil.
      if (!p.data || typeof p.data!=="object") p.data=currentData();
      if (!p.data.cfg) {
        let legacyCfg=null;
        try { legacyCfg=JSON.parse(localStorage.getItem("planEntrainement")||"null"); } catch {}
        if (legacyCfg) p.data={...currentData(),...p.data,cfg:legacyCfg,
          journal:parseLegacy("planEntrainementJournal",p.data.journal),
          badSem:parseLegacy("planEntrainementBad",p.data.badSem),
          plan:Array.isArray(p.data.plan)?p.data.plan:currentData().plan};
      }
      if (!Array.isArray(p.plans)) p.plans=[];
      profiles[id]=p; writeProfiles(profiles);
    }
    activeProfile=id; refreshProfiles();
    const p=localProfiles()[id];
    if (p?.data) loadProfileData(p.data);
  }
  function parseLegacy(key, fallback) { try { return JSON.parse(localStorage.getItem(key)||"null") ?? fallback ?? {}; } catch { return fallback ?? {}; } }
  function refreshProfiles() {
    const select=$("profil-select"), profiles=localProfiles();
    select.innerHTML=Object.entries(profiles).map(([id,p])=>`<option value="${esc(id)}">${esc(p.name||"Profil")}</option>`).join("");
    if (activeProfile && profiles[activeProfile]) select.value=activeProfile;
  }
  function storeLocal() {
    if (!activeProfile || restoring) return;
    const profiles=localProfiles(); if (!profiles[activeProfile]) return;
    profiles[activeProfile].data=currentData(); writeProfiles(profiles);
  }
  function renderPlans() {
    const el=$("liste-plans");
    if (!plansCache.length) { el.innerHTML='<p class="gris">Aucun plan enregistré pour le moment.</p>'; return; }
    el.innerHTML=plansCache.map(p=>`<article class="plan-enregistre"><div><strong>${esc(p.nom||"Plan sans nom")}</strong><small>${esc(p.date_course?`Course : ${p.date_course}`:"Sans date de course")} · ${esc(new Date(p.updated_at||p.created_at||Date.now()).toLocaleDateString("fr-FR"))}</small></div><div class="actions-plan"><button type="button" data-plan-action="open" data-id="${esc(p.id)}" class="petit">Ouvrir</button><button type="button" data-plan-action="rename" data-id="${esc(p.id)}" class="petit">Renommer</button><button type="button" data-plan-action="delete" data-id="${esc(p.id)}" class="petit danger">Supprimer</button></div></article>`).join("");
  }
  function refreshPlanCache() { plansCache=localProfiles()[activeProfile]?.plans||[]; renderPlans(); }
  function savePlan() {
    const snap=currentData(); if (!snap.cfg) return note("Génère d'abord un plan avant de l'enregistrer.",true);
    let nom; try { nom=prompt("Nom du plan",`Plan ${new Date().toLocaleDateString("fr-FR")}`); } catch { nom=undefined; }
    if (nom===null) return;
    const profiles=localProfiles(), p=profiles[activeProfile]; if (!p) return note("Aucun profil local actif.",true);
    const now=new Date().toISOString(), record={id:"local-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nom:nom?.trim()||`Plan ${new Date().toLocaleDateString("fr-FR")}`,date_course:snap.cfg.course||null,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},created_at:now,updated_at:now};
    p.plans=[record,...(p.plans||[])].slice(0,50); profiles[activeProfile]=p; writeProfiles(profiles); activePlanId=record.id; refreshPlanCache(); note("Plan enregistré sur ce profil, sur cet appareil.");
  }
  function openPlan(p) {
    if (!p.parametres) return note("Ce plan n'a pas de réglages exploitables.",true);
    activePlanId=p.id; loadProfileData({cfg:p.parametres,journal:p.journal?.journal||{},badSem:p.journal?.badminton||{},plan:p.plan||[]});
    // Synchroniser immédiatement les données affichées au profil local.
    storeLocal(); note("Plan chargé, journal et réglages restaurés.");
    if ($("reglages")) $("reglages").open=false;
    window.scrollTo?.({top:0,behavior:"smooth"});
  }
  function planAction(e) {
    const b=e.target.closest("button[data-plan-action]"); if(!b)return;
    const id=b.dataset.id, action=b.dataset.planAction, p=plansCache.find(x=>String(x.id)===String(id)); if(!p)return;
    if(action==="open") return openPlan(p);
    const profiles=localProfiles(), lp=profiles[activeProfile]; if(!lp)return;
    if(action==="rename") {
      const nom=prompt("Nouveau nom",p.nom||""); if(nom===null||!nom.trim())return;
      lp.plans=(lp.plans||[]).map(x=>x.id===id?{...x,nom:nom.trim(),updated_at:new Date().toISOString()}:x); writeProfiles(profiles); refreshPlanCache(); note("Nom du plan modifié.");
    } else if(action==="delete") {
      if(!confirm(`Supprimer « ${p.nom||"ce plan"} » ?`))return;
      lp.plans=(lp.plans||[]).filter(x=>x.id!==id); writeProfiles(profiles); if(activePlanId===id)activePlanId=null; refreshPlanCache(); note("Plan supprimé.");
    }
  }
  function bind() {
    ensureProfile(); refreshPlanCache();
    $("profil-select").addEventListener("change",()=>switchProfile($("profil-select").value));
    $("profil-creer").addEventListener("click",()=>{
      const name=$("profil-nouveau-nom").value.trim(); if(!name)return note("Saisis un nom pour le profil.",true);
      storeLocal(); const profiles=localProfiles(), id="profil-"+Date.now().toString(36);
      profiles[id]={name,data:EMPTY(),plans:[]}; writeProfiles(profiles); localStorage.setItem(ACTIVE_KEY,id); activeProfile=id; activePlanId=null;
      refreshProfiles(); loadProfileData(EMPTY()); refreshPlanCache(); $("profil-nouveau-nom").value=""; note("Profil local créé.");
    });
    $("enregistrer-plan").addEventListener("click",savePlan); $("liste-plans").addEventListener("click",planAction);
    window.addEventListener("plan-data-changed",()=>{
      if(restoring)return;
      storeLocal();
      if(activePlanId && currentData().cfg) {
        const profiles=localProfiles(), lp=profiles[activeProfile], snap=currentData();
        if(lp?.plans) { lp.plans=lp.plans.map(p=>p.id===activePlanId?{...p,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},date_course:snap.cfg.course||null,updated_at:new Date().toISOString()}:p); writeProfiles(profiles); refreshPlanCache(); }
      }
    });
  }
  function switchProfile(id) {
    try { storeLocal(); const p=localProfiles()[id]; if(!p)return;
      activeProfile=id; activePlanId=null; localStorage.setItem(ACTIVE_KEY,id); loadProfileData(p.data||EMPTY()); refreshPlanCache(); note("Profil local activé.");
    } catch(e) { note("Impossible de changer de profil : "+(e.message||"stockage local indisponible."),true); }
  }
  document.addEventListener("DOMContentLoaded",bind);
})();
