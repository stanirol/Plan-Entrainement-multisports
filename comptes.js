/* Comptes Supabase et profils locaux — aucune donnée de compte ne quitte l'appareil en mode local. */
(() => {
  const $ = id => document.getElementById(id);
  const PROFILE_KEY = "multisportProfilsV1", ACTIVE_KEY = "multisportProfilActifV1";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ready = () => window.planApp;
  let client = null, user = null, activeProfile = null, cloudMode = false, activeCloudId = null, plansCache = [];
  let authUserId = null, restoringAccountData = false;
  const localProfiles = () => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) || {}; } catch { return {}; } };
  const writeProfiles = p => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  const note = (text, error=false) => { $("compte-message").textContent = text; $("compte-message").classList.toggle("erreur", error); };
  const mode = text => { $("mode-badge").textContent = text; $("mode-badge").className = "mode-badge" + (/local|hors ligne/i.test(text) ? " mode-local" : " mode-cloud"); };
  const clone = x => JSON.parse(JSON.stringify(x));
  function currentData() { return ready()?.snapshot() || {cfg:null,journal:{},badSem:{},plan:[]}; }
  function loadWithoutSavingLocal(data) { restoringAccountData = true; try { ready().load(data); } finally { restoringAccountData = false; } }
  function clearDisplayedAccountData() { loadWithoutSavingLocal({cfg:null,journal:{},badSem:{},plan:[]}); }
  function ensureProfile() {
    const profiles = localProfiles();
    let id = localStorage.getItem(ACTIVE_KEY);
    if (!id || !profiles[id]) {
      id = "profil-" + Date.now().toString(36);
      profiles[id] = {name:"Mon profil", data:currentData(), plans:[]};
      localStorage.setItem(ACTIVE_KEY, id); writeProfiles(profiles);
    } else if (!profiles[id].data?.cfg) {
      const oldCfg = localStorage.getItem("planEntrainement");
      if (oldCfg) profiles[id].data = {cfg:JSON.parse(oldCfg),journal:JSON.parse(localStorage.getItem("planEntrainementJournal")||"{}"),badSem:JSON.parse(localStorage.getItem("planEntrainementBad")||"{}"),plan:[]};
    }
    activeProfile = id; refreshProfiles();
    const saved = profiles[id]?.data;
    if (saved && ready()) ready().load(saved);
  }
  function refreshProfiles() {
    const select = $("profil-select"), profiles = localProfiles();
    select.innerHTML = Object.entries(profiles).map(([id,p])=>`<option value="${esc(id)}">${esc(p.name || "Profil")}</option>`).join("");
    if (activeProfile && profiles[activeProfile]) select.value = activeProfile;
  }
  function storeLocal() {
    if (!activeProfile) return;
    const profiles = localProfiles();
    if (!profiles[activeProfile]) return;
    profiles[activeProfile].data = currentData(); writeProfiles(profiles);
  }
  function saveCurrentLocal(name) {
    storeLocal(); const profiles=localProfiles(), p=profiles[activeProfile];
    if (!p) throw new Error("Aucun profil local actif.");
    const snap=currentData();
    const record={id:"local-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nom:name||`Plan ${new Date().toLocaleDateString("fr-FR")}`,date_course:snap.cfg?.course||null,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},created_at:new Date().toISOString(),updated_at:new Date().toISOString()};
    (p.plans ||= []).unshift(record); p.plans=p.plans.slice(0,50); profiles[activeProfile]=p; writeProfiles(profiles); plansCache=p.plans; activeCloudId=record.id; renderPlans(); note("Plan enregistré sur cet appareil.");
  }
  function renderPlans() {
    const el=$("liste-plans");
    if (!plansCache.length) { el.innerHTML='<p class="gris">Aucun plan enregistré pour le moment.</p>'; return; }
    el.innerHTML=plansCache.map(p=>`<article class="plan-enregistre"><div><strong>${esc(p.nom || "Plan sans nom")}</strong><small>${esc(p.date_course ? `Course : ${p.date_course}` : "Sans date de course")} · ${esc(new Date(p.updated_at || p.created_at || Date.now()).toLocaleDateString("fr-FR"))}</small></div><div class="actions-plan"><button type="button" data-plan-action="open" data-id="${esc(p.id)}" class="petit">Ouvrir</button><button type="button" data-plan-action="rename" data-id="${esc(p.id)}" class="petit">Renommer</button><button type="button" data-plan-action="delete" data-id="${esc(p.id)}" class="petit danger">Supprimer</button></div></article>`).join("");
  }
  function showAuth() {
    const recovery = String(location.hash || "").includes("type=recovery");
    $("reset-finish").classList.toggle("cache", !recovery);
    $("auth-form").classList.toggle("cache", !!user || recovery);
    $("connecte").classList.toggle("cache", !user || recovery);
    $("compte-identite").textContent=user?.email||"";
    $("profils-local").classList.toggle("cache", !!user && cloudMode);
  }
  async function listPlans() {
    if (user && cloudMode && client && navigator.onLine) {
      try { const {data,error}=await client.from("plans").select("*").order("updated_at",{ascending:false}); if(error) throw error; plansCache=data||[]; renderPlans(); return; }
      catch(e) { console.warn("Chargement cloud indisponible",e); mode("Hors ligne · local"); note("Service distant indisponible : affichage des plans locaux.",true); }
    }
    const p=localProfiles()[activeProfile]; plansCache=p?.plans||[]; renderPlans();
  }
  async function authAction(action) {
    const email=$("auth-email").value.trim(), password=$("auth-password").value;
    if (!client) return note(typeof window.SUPABASE_URL === "string" && window.SUPABASE_URL ? "Le service de compte ne s'est pas chargé. Vérifie ta connexion ou réessaie plus tard ; tes profils locaux restent disponibles." : "Supabase n'est pas configuré. Utilise les profils locaux sur cet appareil.",true);
    if (!navigator.onLine) return note("Connexion internet nécessaire pour gérer un compte Supabase.",true);
    if ((action === "login" || action === "signup") && password.length < 8) return note("Choisis un mot de passe d'au moins 8 caractères.",true);
    if ((action === "login" || action === "signup" || action === "reset") && !email) return note("Saisis ton adresse e-mail.",true);
    try {
      let result;
      if(action==="signup") result=await client.auth.signUp({email,password});
      if(action==="login") result=await client.auth.signInWithPassword({email,password});
      if(action==="reset") { if(!email) return note("Saisis ton adresse e-mail pour recevoir le lien.",true); result=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}); }
      if(result?.error) throw result.error;
      if(action==="signup") note(result.data?.session?"Compte créé et connecté.":"Compte créé. Vérifie tes e-mails pour confirmer l'adresse avant de te connecter.");
      else if(action==="reset") note("Si cette adresse correspond à un compte, un e-mail de réinitialisation a été envoyé.");
      else note("Connexion réussie.");
    } catch(e) { note("Erreur de compte : "+(e.message||"opération impossible."),true); }
  }
  async function savePlan() {
    if (!ready()?.snapshot().cfg) return note("Génère d'abord un plan avant de l'enregistrer.",true);
    if (user && cloudMode && client && navigator.onLine) {
      const snap=currentData(), nom=prompt("Nom du plan",`Plan ${new Date().toLocaleDateString("fr-FR")}`);
      if (nom===null) return;
      try {
        const record={user_id:user.id,nom:nom.trim()||"Mon plan",date_course:snap.cfg?.course||null,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},updated_at:new Date().toISOString()};
        const {data,error}=await client.from("plans").insert(record).select().single(); if(error) throw error;
        activeCloudId=data.id; note("Plan enregistré dans ton compte Supabase."); await listPlans(); return;
      } catch(e) { console.warn("Enregistrement cloud indisponible",e); note("Échec Supabase : sauvegarde locale effectuée. "+(e.message||""),true); try { saveCurrentLocal(nom.trim()||undefined); mode("Hors ligne · local"); } catch(localError) { note("Sauvegarde locale impossible : "+localError.message,true); } return; }
    }
    let nom;
    try { nom=prompt("Nom du plan",`Plan ${new Date().toLocaleDateString("fr-FR")}`); } catch {}
    if(nom===null) return;
    try { saveCurrentLocal(nom?.trim()||undefined); mode(navigator.onLine?"Mode local":"Hors ligne · local"); }
    catch(e) { note("Sauvegarde locale impossible : "+e.message,true); }
  }
  async function openPlan(p) {
    const j=p.journal||{};
    if(!p.parametres) return note("Ce plan n'a pas de réglages exploitables.",true);
    activeCloudId=p.id;
    ready().load({cfg:p.parametres,journal:j.journal||{},badSem:j.badminton||{}});
    note("Plan chargé, journal et réglages restaurés.");
    if($("reglages")) $("reglages").open=false;
    window.scrollTo({top:0,behavior:"smooth"});
  }
  async function planAction(e) {
    const b=e.target.closest("button[data-plan-action]"); if(!b)return;
    const id=b.dataset.id, action=b.dataset.planAction, p=plansCache.find(x=>String(x.id)===String(id)); if(!p)return;
    if(action==="open") return openPlan(p);
    if(action==="rename") {
      const nom=prompt("Nouveau nom",p.nom||""); if(nom===null||!nom.trim())return;
      try {
        if(user&&cloudMode&&!String(id).startsWith("local-")){const {error}=await client.from("plans").update({nom:nom.trim(),updated_at:new Date().toISOString()}).eq("id",id);if(error)throw error;}
        else {const profiles=localProfiles(), lp=profiles[activeProfile];lp.plans=lp.plans.map(x=>x.id===id?{...x,nom:nom.trim(),updated_at:new Date().toISOString()}:x);writeProfiles(profiles);}
        await listPlans(); note("Nom du plan modifié.");
      }catch(err){note("Impossible de renommer ce plan : "+err.message,true);} return;
    }
    if(action==="delete") {
      if(!confirm(`Supprimer « ${p.nom||"ce plan"} » ?`))return;
      try {
        if(user&&cloudMode&&!String(id).startsWith("local-")){const {error}=await client.from("plans").delete().eq("id",id);if(error)throw error;}
        else {const profiles=localProfiles(),lp=profiles[activeProfile];lp.plans=(lp.plans||[]).filter(x=>x.id!==id);writeProfiles(profiles);}
        if(activeCloudId===id)activeCloudId=null; await listPlans(); note("Plan supprimé.");
      }catch(err){note("Impossible de supprimer ce plan : "+err.message,true);} return;
    }
  }
  function bind() {
    ensureProfile();
    const configured=typeof window.SUPABASE_URL==="string"&&/^https:\/\/[\w.-]+\.supabase\.co\/?$/.test(window.SUPABASE_URL)&&typeof window.SUPABASE_ANON_KEY==="string"&&window.SUPABASE_ANON_KEY.length>20;
    if(configured&&window.supabase?.createClient) {
      try { client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}); }
      catch(e){console.warn("Initialisation Supabase impossible",e);}
    }
    cloudMode=!!client&&navigator.onLine; mode(cloudMode?"Supabase · prêt":client?"Hors ligne · local":"Mode local");
    showAuth(); listPlans();
    if (typeof window.SUPABASE_URL === "string" && window.SUPABASE_URL && !client) note("Supabase est configuré, mais son module n'a pas pu être chargé. Les profils locaux restent disponibles.", true);
    if (client) {
      const applySession = sessionUser => {
        const nextId = sessionUser?.id || null;
        const changed = nextId !== authUserId;
        user = sessionUser || null;
        authUserId = nextId;
        showAuth();
        if (changed) {
          activeCloudId = null;
          plansCache = [];
          clearDisplayedAccountData();
        }
        if (user) {
          cloudMode = navigator.onLine;
          mode(cloudMode ? "Compte en ligne" : "Hors ligne · local");
          if (cloudMode && changed) loadLatest();
          else if (!cloudMode) listPlans();
        } else {
          cloudMode = false;
          mode(navigator.onLine ? "Supabase · prêt" : "Hors ligne · local");
          const local = localProfiles()[activeProfile];
          loadWithoutSavingLocal(local?.data || {cfg:null,journal:{},badSem:{},plan:[]});
          plansCache = local?.plans || [];
          renderPlans();
        }
      };
      client.auth.onAuthStateChange((_event, session) => { setTimeout(() => applySession(session?.user || null), 0); });
      client.auth.getSession().then(({data,error})=>{ if(error) throw error; applySession(data.session?.user || null); })
        .catch(e=>{ console.warn("Lecture de session impossible",e); mode("Hors ligne · local"); note("Session du compte inaccessible : "+(e.message||"réessaie plus tard."),true); });
    }
    $("connexion").onclick=()=>authAction("login"); $("inscription").onclick=()=>authAction("signup"); $("oubli").onclick=()=>authAction("reset");
    $("save-new-password").onclick=async()=>{const password=$("auth-new-password").value;if(password.length<8)return note("Choisis un mot de passe d'au moins 8 caractères.",true);try{const {error}=await client.auth.updateUser({password});if(error)throw error;history.replaceState(null,"",location.pathname+location.search);showAuth();note("Mot de passe modifié.");}catch(e){note("Modification impossible : "+e.message,true);}};
    $("deconnexion").onclick=async()=>{if(!client)return;try{const {error}=await client.auth.signOut();if(error)throw error;}catch(e){note("Déconnexion impossible : "+e.message,true);}};
    $("enregistrer-plan").onclick=savePlan; $("liste-plans").addEventListener("click",planAction);
    $("profil-select").onchange=()=>switchProfile($("profil-select").value);
    $("profil-creer").onclick=()=>{const name=$("profil-nouveau-nom").value.trim();if(!name)return note("Saisis un nom pour le profil.",true);storeLocal();const profiles=localProfiles(),id="profil-"+Date.now().toString(36);profiles[id]={name,data:{cfg:null,journal:{},badSem:{},plan:[]},plans:[]};writeProfiles(profiles);localStorage.setItem(ACTIVE_KEY,id);activeProfile=id;refreshProfiles();ready().load({cfg:null,journal:{},badSem:{}});plansCache=[];renderPlans();$("profil-nouveau-nom").value="";note("Profil local créé.");};
    let cloudSaveTimer=null;
    window.addEventListener("plan-data-changed",()=>{
      if (!restoringAccountData) storeLocal();
      if(activeCloudId && ready()?.snapshot().cfg) {
        const profiles=localProfiles(), lp=profiles[activeProfile];
        if(String(activeCloudId).startsWith("local-")) {
          if(lp?.plans) { const snap=currentData(); lp.plans=lp.plans.map(p=>p.id===activeCloudId?{...p,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},date_course:snap.cfg?.course||null,updated_at:new Date().toISOString()}:p); writeProfiles(profiles); plansCache=lp.plans; }
        } else if(user&&client&&navigator.onLine) {
          clearTimeout(cloudSaveTimer); cloudSaveTimer=setTimeout(async()=>{try{const snap=currentData();const {error}=await client.from("plans").update({parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem},date_course:snap.cfg?.course||null,updated_at:new Date().toISOString()}).eq("id",activeCloudId);if(error)throw error;}catch(e){console.warn("Synchronisation du plan impossible",e);note("Plan non synchronisé : "+(e.message||"réessaie plus tard."),true);}},800);
        }
      }
    });
    window.addEventListener("online",()=>{if(client){mode(user?"Compte en ligne":"Supabase · prêt");if(user)loadLatest();}else mode("Mode local");});
    window.addEventListener("offline",()=>{cloudMode=false;mode("Hors ligne · local");listPlans();});
  }
  function switchProfile(id) {
    try {
      storeLocal(); const p=localProfiles()[id]; if(!p)return;
      activeProfile=id; activeCloudId=null; localStorage.setItem(ACTIVE_KEY,id);
      loadWithoutSavingLocal(p.data||{cfg:null,journal:{},badSem:{}});
      plansCache=p.plans||[];renderPlans();note("Profil local activé.");
    } catch(e) { note("Impossible de changer de profil : "+(e.message||"stockage local indisponible."),true); }
  }
  async function loadLatest() {
    try {const {data,error}=await client.from("plans").select("*").order("updated_at",{ascending:false}).limit(1);if(error)throw error; if(data?.length){plansCache=data;await openPlan(data[0]);note("Dernier plan chargé depuis ton compte.");} else {activeCloudId=null;clearDisplayedAccountData();plansCache=[];renderPlans();note("Compte prêt. Aucun plan enregistré : génère ou enregistre ton premier plan.");} await listPlans();}
    catch(e){console.warn("Chargement du dernier plan impossible",e);mode("Hors ligne · local");await listPlans();note("Le dernier plan Supabase n'a pas pu être chargé : "+(e.message||"connexion indisponible."),true);}
  }
  document.addEventListener("DOMContentLoaded",bind);
})();
