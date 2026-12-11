/* Profils et plans conservés uniquement dans le stockage local de cet appareil. */
(() => {
  const $ = id => document.getElementById(id);
  const PROFILE_KEY = "multisportProfilsV1", ACTIVE_KEY = "multisportProfilActifV1";
  const SHARE_FORMAT = "multisport-plan-partage", SHARE_VERSION = 1, MAX_IMPORT_BYTES = 5 * 1024 * 1024;
  const EMPTY = () => ({cfg:null,journal:{},badSem:{},natSem:{},natJoursSem:{},hiitSem:{},hiitJoursSem:{},hiitData:{reglages:{},historique:[],custom:[]},etirements:{},formeJour:{},douleurs:{},calendarPrefs:{time:"09:00",alarm:"at",period:"full"},plan:[]});
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ready = () => window.planApp;
  let activeProfile = null, activePlanId = null, plansCache = [], restoring = false;
  const localProfiles = () => { try { const p=JSON.parse(localStorage.getItem(PROFILE_KEY)); return p&&typeof p==="object"&&!Array.isArray(p)?p:{}; } catch { return {}; } };
  const writeProfiles = p => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  const note = (text, error=false) => { $("compte-message").textContent=text; $("compte-message").classList.toggle("erreur",error); window.planApp?.toast?.(text,error?"erreur":"info"); };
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
      delete p["syn"+"cMeta"]; // Ignore les métadonnées obsolètes présentes dans d’anciens profils locaux.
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
    activeProfile=id; activePlanId=profiles[id]?.activePlanId || null; refreshProfiles();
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
    window.planApp?.flush?.();
    if (!activeProfile || restoring) return;
    const profiles=localProfiles(); if (!profiles[activeProfile]) return;
    profiles[activeProfile].data=currentData(); profiles[activeProfile].activePlanId=activePlanId; writeProfiles(profiles);
  }
  function renderPlans() {
    const el=$("liste-plans");
    if (!plansCache.length) { el.innerHTML='<p class="gris">Aucun plan enregistré pour le moment.</p>'; return; }
    el.innerHTML=plansCache.map(p=>{const actif=p.id===activePlanId;return `<article class="plan-enregistre${actif?" plan-actif":""}"><div><strong>${esc(p.nom||"Plan sans nom")}${actif?' <span class="badge-actif">actif</span>':""}</strong><small>${esc(p.date_course?`Course : ${p.date_course}`:"Sans date de course")} · ${esc(new Date(p.updated_at||p.created_at||Date.now()).toLocaleDateString("fr-FR"))}</small></div><div class="actions-plan"><button type="button" data-plan-action="open" data-id="${esc(p.id)}" class="petit">Ouvrir</button><button type="button" data-plan-action="rename" data-id="${esc(p.id)}" class="petit">Renommer</button><button type="button" data-plan-action="delete" data-id="${esc(p.id)}" class="petit danger">Supprimer</button></div></article>`;}).join("");
  }
  function refreshPlanCache() { plansCache=localProfiles()[activeProfile]?.plans||[]; renderPlans(); }
  async function savePlan() {
    const snap=currentData(); if (!snap.cfg) return note("Génère d'abord un plan avant de l'enregistrer.",true);
    const nom=await ouvrirPrompt({titre:"Nom du plan",valeur:`Plan ${new Date().toLocaleDateString("fr-FR")}`}); if(nom===null)return;
    const profiles=localProfiles(), p=profiles[activeProfile]; if (!p) return note("Aucun profil local actif.",true);
    const now=new Date().toISOString(), record={id:"local-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nom:nom?.trim()||`Plan ${new Date().toLocaleDateString("fr-FR")}`,date_course:snap.cfg.course||null,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem,natation:snap.natSem,natation_jours:snap.natJoursSem,hiit:snap.hiitSem,hiit_jours:snap.hiitJoursSem},hiitData:snap.hiitData,etirements:snap.etirements||{},formeJour:snap.formeJour||{},douleurs:snap.douleurs||{},calendarPrefs:snap.calendarPrefs||{time:"09:00",alarm:"at",period:"full"},created_at:now,updated_at:now};
    p.plans=[record,...(p.plans||[])].slice(0,50); profiles[activeProfile]=p; activePlanId=record.id; p.activePlanId=activePlanId; writeProfiles(profiles); refreshPlanCache(); note("Plan enregistré sur ce profil, sur cet appareil.");
  }
  function openPlan(p) {
    if (!p.parametres) return note("Ce plan n'a pas de réglages exploitables.",true);
    activePlanId=p.id; loadProfileData({cfg:p.parametres,journal:p.journal?.journal||{},badSem:p.journal?.badminton||{},natSem:p.journal?.natation||{},natJoursSem:p.journal?.natation_jours||{},hiitSem:p.journal?.hiit||{},hiitJoursSem:p.journal?.hiit_jours||{},hiitData:p.hiitData||currentData().hiitData,etirements:p.etirements||{},formeJour:p.formeJour||{},douleurs:p.douleurs||{},calendarPrefs:p.calendarPrefs||currentData().calendarPrefs,plan:p.plan||[]});
    // Enregistrer immédiatement les données affichées dans le profil local.
    storeLocal(); const profiles=localProfiles(); if(profiles[activeProfile]){profiles[activeProfile].activePlanId=p.id;writeProfiles(profiles);} note("Plan chargé, journal et réglages restaurés.");
    if ($("reglages")) $("reglages").open=false;
    window.scrollTo?.({top:0,behavior:"smooth"});
  }
  async function planAction(e) {
    const b=e.target.closest("button[data-plan-action]"); if(!b)return;
    const id=b.dataset.id, action=b.dataset.planAction, p=plansCache.find(x=>String(x.id)===String(id)); if(!p)return;
    if(action==="open") return openPlan(p);
    const profiles=localProfiles(), lp=profiles[activeProfile]; if(!lp)return;
    if(action==="rename") {
      const nom=await ouvrirPrompt({titre:"Renommer le plan",valeur:p.nom||""}); if(nom===null||!nom.trim())return;
      lp.plans=(lp.plans||[]).map(x=>x.id===id?{...x,nom:nom.trim(),updated_at:new Date().toISOString()}:x); writeProfiles(profiles); refreshPlanCache(); note("Nom du plan modifié.");
    } else if(action==="delete") {
      if(!(await ouvrirConfirm({titre:"Supprimer le plan",message:`Supprimer « ${p.nom||"ce plan"} » ?`,danger:true})))return;
      lp.plans=(lp.plans||[]).filter(x=>x.id!==id); writeProfiles(profiles); if(activePlanId===id){activePlanId=null;lp.activePlanId=null;writeProfiles(profiles);} refreshPlanCache(); note("Plan supprimé.");
    }
  }
  function encodeBase64Utf8(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let i=0; i<bytes.length; i+=0x8000) binary += String.fromCharCode(...bytes.subarray(i, i+0x8000));
    return btoa(binary);
  }
  function decodeBase64Utf8(code) {
    const clean = String(code).replace(/\s+/g, "");
    if (!clean || clean.length > Math.ceil(MAX_IMPORT_BYTES * 4 / 3) || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) throw new Error("Le code de partage est incomplet ou mal formé.");
    const binary = atob(clean), bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    if (bytes.length > MAX_IMPORT_BYTES) throw new Error("Le fichier de partage dépasse la taille maximale de 5 Mo.");
    return new TextDecoder("utf-8", {fatal:true}).decode(bytes);
  }
  function payloadProfile() {
    const profiles=localProfiles(), record=profiles[activeProfile];
    if (!record) throw new Error("Aucun profil local actif à exporter.");
    return {format:SHARE_FORMAT, version:SHARE_VERSION, exporte_le:new Date().toISOString(), profil:{nom:String(record.name||"Mon profil"), data:clone(currentData()), plans:clone(Array.isArray(record.plans)?record.plans:[])}};
  }
  function verifierClesImport(value) {
    if (!value || typeof value !== "object") return;
    for (const key of Object.keys(value)) {
      if (["__proto__", "constructor", "prototype"].includes(key)) {
        throw new Error(`Le fichier contient une clé interdite (« ${key} »). Import refusé.`);
      }
      verifierClesImport(value[key]);
    }
  }
  function tailleImportOctets(text) { return new TextEncoder().encode(text).length; }
  function validatePayload(d) {
    verifierClesImport(d);
    if (!d || typeof d!=="object" || Array.isArray(d) || d.format!==SHARE_FORMAT || d.version!==SHARE_VERSION || typeof d.exporte_le!=="string") throw new Error("Format inconnu ou version de partage non prise en charge.");
    const p=d.profil;
    if (!p || typeof p!=="object" || Array.isArray(p) || typeof p.nom!=="string" || !p.data || typeof p.data!=="object" || Array.isArray(p.data)) throw new Error("Le profil du fichier est incomplet.");
    const data=p.data;
    if (!(data.cfg===null || (data.cfg && typeof data.cfg==="object" && !Array.isArray(data.cfg))) || !data.journal || typeof data.journal!=="object" || Array.isArray(data.journal) || (data.badSem!==undefined && (!data.badSem || typeof data.badSem!=="object" || Array.isArray(data.badSem))) || (data.natSem!==undefined && (!data.natSem || typeof data.natSem!=="object" || Array.isArray(data.natSem))) || !Array.isArray(data.plan)) throw new Error("Les réglages, le journal, les sports ou le plan sont absents ou invalides.");
    if (data.hiitData!==undefined && (!data.hiitData || typeof data.hiitData!=="object" || Array.isArray(data.hiitData) || (data.hiitData.reglages!==undefined && (!data.hiitData.reglages || typeof data.hiitData.reglages!=="object" || Array.isArray(data.hiitData.reglages))) || (data.hiitData.historique!==undefined && (!Array.isArray(data.hiitData.historique) || data.hiitData.historique.length>5000)) || (data.hiitData.custom!==undefined && (!Array.isArray(data.hiitData.custom) || data.hiitData.custom.length>100)))) throw new Error("Les données HIIT sont invalides.");
    if (data.etirements!==undefined && (!data.etirements || typeof data.etirements!=="object" || Array.isArray(data.etirements))) throw new Error("Le suivi des étirements est invalide.");
    if (data.calendarPrefs!==undefined && (!data.calendarPrefs || typeof data.calendarPrefs!=="object" || Array.isArray(data.calendarPrefs) || (data.calendarPrefs.time!==undefined && (typeof data.calendarPrefs.time!=="string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.calendarPrefs.time))) || (data.calendarPrefs.alarm!==undefined && !["at","30m","1h","veille20"].includes(data.calendarPrefs.alarm)) || (data.calendarPrefs.period!==undefined && !["full","current","current-next"].includes(data.calendarPrefs.period)))) throw new Error("Les préférences de calendrier sont invalides.");
    if (data.formeJour!==undefined && (!data.formeJour || typeof data.formeJour!=="object" || Array.isArray(data.formeJour) || Object.values(data.formeJour).some(v=>!["fatigue","normal","forme"].includes(v)))) throw new Error("Les données de forme du jour sont invalides.");
    if (data.douleurs!==undefined && (!data.douleurs || typeof data.douleurs!=="object" || Array.isArray(data.douleurs) || Object.values(data.douleurs).some(a=>!Array.isArray(a)||a.some(x=>!x||typeof x!=="object"||typeof x.date!=="string"||typeof x.zone!=="string"||x.zone.length>40||!Number.isInteger(Number(x.intensite))||Number(x.intensite)<1||Number(x.intensite)>10||typeof x.note!=="string"||x.note.length>200)))) throw new Error("Les signalements de douleur sont invalides.");
    if (p.plans!==undefined && !Array.isArray(p.plans)) throw new Error("La liste des plans enregistrés est invalide.");
    if ((p.plans||[]).length>200) throw new Error("Trop de plans dans le fichier (200 max).");
    if (Object.keys(data.journal||{}).length>50000) throw new Error("Journal trop volumineux (50 000 entrées max).");
    const dataClone = clone(data);
    if (dataClone.etirements===undefined) dataClone.etirements={};
    if (dataClone.formeJour===undefined) dataClone.formeJour={};
    if (dataClone.douleurs===undefined) dataClone.douleurs={};
    if (dataClone.calendarPrefs===undefined) dataClone.calendarPrefs={time:"09:00",alarm:"at",period:"full"};
    else if (dataClone.calendarPrefs.period===undefined) dataClone.calendarPrefs.period="full";
    return {name:p.nom.trim().slice(0,40)||"Profil importé", data:dataClone, plans:clone(p.plans||[])};
  }
  function demanderMotDePasse({titre,message,minlength=0,autocomplete="current-password"}) {
    return new Promise(resolve=>{
      const dlg=$("dialog-secret"), form=$("dialog-secret-form"), input=$("dialog-secret-valeur");
      $("dialog-secret-titre").textContent=titre; $("dialog-secret-message").textContent=message;
      input.value=""; input.minLength=minlength; input.autocomplete=autocomplete;
      const fini=val=>{form.removeEventListener("submit",soumettre);$("dialog-secret-annuler").removeEventListener("click",annuler);dlg.removeEventListener("cancel",cancel);dlg.close();resolve(val);};
      const soumettre=e=>{e.preventDefault();if(minlength&&input.value.length<minlength){input.focus();return;}fini(input.value);};
      const annuler=()=>fini(null), cancel=e=>{e.preventDefault();annuler();};
      form.addEventListener("submit",soumettre);$("dialog-secret-annuler").addEventListener("click",annuler);dlg.addEventListener("cancel",cancel);dlg.showModal();input.focus();
    });
  }
  function downloadEncrypted(envelope) {
    const blob=new Blob([JSON.stringify(envelope,null,2)],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`plan-entrainement-chiffre-${ecrireDate(new Date())}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function exportEncrypted() {
    storeLocal();
    try {
      const password=await demanderMotDePasse({titre:"Créer un mot de passe d’export",message:"Choisis au moins 12 caractères. Ce mot de passe sera nécessaire pour déchiffrer la copie, et ne peut pas être récupéré. Il ne modifie pas l’export JSON habituel.",minlength:12,autocomplete:"new-password"});
      if(password===null)return;
      const payload=payloadProfile(), envelope=await window.partageChiffre.encrypt(payload,password);
      downloadEncrypted(envelope);note("Copie chiffrée exportée. Conserve son mot de passe : il est irrécupérable.");
    } catch(err) { note("Impossible de créer l’export chiffré : "+(err?.message||"erreur inattendue."),true); }
  }
  function downloadPayload(payload) {
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url; a.download=`plan-entrainement-${ecrireDate(new Date())}.json`; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function exportProfile() {
    storeLocal();
    let payload;
    try { payload=payloadProfile(); }
    catch(err) { note("Impossible de préparer l’export : "+(err.message||"erreur inattendue."),true); return; }
    const json=JSON.stringify(payload,null,2), blob=new Blob([json],{type:"application/json;charset=utf-8"});
    try {
      const file=new File([blob],`plan-entrainement-${ecrireDate(new Date())}.json`,{type:"application/json"});
      if (navigator.share && navigator.canShare && navigator.canShare({files:[file]})) {
        try { await navigator.share({files:[file],title:"Mon plan d’entraînement"}); note("Fichier de partage envoyé ou préparé."); return; }
        catch(err) { if(err.name==="AbortError") return; }
      }
    } catch { /* Le téléchargement ci-dessous reste disponible si l’API Fichier manque. */ }
    try { downloadPayload(payload); note("Fichier JSON exporté. Tu peux le transférer vers ton autre appareil."); }
    catch(err) { note("Impossible d’exporter le fichier : "+(err.message||"téléchargement indisponible."),true); }
  }
  async function copyShareCode() {
    storeLocal();
    try {
      const code=encodeBase64Utf8(JSON.stringify(payloadProfile()));
      try { await navigator.clipboard.writeText(code); }
      catch {
        const area=document.createElement("textarea"); area.value=code; area.setAttribute("readonly",""); area.className="copy-fallback"; document.body.appendChild(area); area.select();
        const ok=document.execCommand("copy"); area.remove(); if(!ok) throw new Error("Copie refusée par le navigateur.");
      }
      note("Code de partage copié. Colle-le dans l’écran d’import sur ton autre appareil.");
    } catch(err) { note("Impossible de copier le code : "+(err.message||"presse-papiers indisponible."),true); }
  }
  let importedProfile=null;
  function importError(message) { $("import-message").textContent=message; $("import-message").classList.add("erreur"); $("import-apercu").hidden=true; importedProfile=null; }
  function previewProfile(profile) {
    importedProfile=profile;
    const data=profile.data, cfg=data.cfg||{}, days=Object.keys(data.journal||{}).length;
    $("import-details").textContent=`Profil « ${profile.name} » · ${cfg.distance||"objectif non défini"} · ${cfg.semaines||0} semaine(s) · ${days} jour(s) de journal · ${(profile.plans||[]).length} plan(s) enregistré(s).`;
    $("import-message").textContent="Fichier vérifié. Choisis comment ajouter ces données."; $("import-message").classList.remove("erreur"); $("import-apercu").hidden=false;
  }
  async function analyzeImport() {
    try {
      const file=$("fichier-partage").files?.[0];
      let text;
      if(file) {
        if(file.size>MAX_IMPORT_BYTES) throw new Error("Le fichier dépasse la taille maximale de 5 Mo.");
        text=await file.text();
      } else {
        const code=$("code-partage").value.trim(); if(!code) throw new Error("Choisis un fichier JSON ou colle un code de partage.");
        if(tailleImportOctets(code)>MAX_IMPORT_BYTES) throw new Error("Le contenu collé dépasse la taille maximale de 5 Mo.");
        text=code.startsWith("{") ? code : decodeBase64Utf8(code);
      }
      if(tailleImportOctets(text)>MAX_IMPORT_BYTES) throw new Error("Le contenu dépasse la taille maximale de 5 Mo.");
      let parsed=JSON.parse(text);
      verifierClesImport(parsed);
      if(parsed?.format===window.partageChiffre.FORMAT) {
        const password=$("mot-de-passe-partage").value || await demanderMotDePasse({titre:"Déchiffrer l’export",message:"Saisis le mot de passe utilisé lors de l’export. Sans lui, le fichier ne peut pas être récupéré."});
        if(password===null)return;
        parsed=await window.partageChiffre.decrypt(parsed,password);
        verifierClesImport(parsed);
        $("mot-de-passe-partage").value="";
      }
      previewProfile(validatePayload(parsed));
    } catch(err) { $("mot-de-passe-partage").value=""; importError(err?.name==="SyntaxError" ? "Le contenu n’est pas un JSON valide." : (err.message||"Impossible de lire ce partage.")); }
  }
  async function applyImported(createNew) {
    if(!importedProfile) return importError("Vérifie d’abord un fichier ou un code de partage.");
    let name=importedProfile.name;
    if(!createNew && !(await ouvrirConfirm({titre:"Remplacer le profil",message:"Remplacer toutes les données et les plans du profil actuel ? Cette action est irréversible.",danger:true}))) return;
    if(createNew) { const asked=await ouvrirPrompt({titre:"Nom du nouveau profil",valeur:name}); if(asked===null)return; name=asked.trim().slice(0,40)||name; }
    try {
      storeLocal(); const profiles=localProfiles();
      const id=createNew?"profil-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6):activeProfile;
      profiles[id]={name,data:clone(importedProfile.data),plans:clone(importedProfile.plans||[])};
      writeProfiles(profiles); localStorage.setItem(ACTIVE_KEY,id); activeProfile=id; activePlanId=null;
      loadProfileData(profiles[id].data); refreshProfiles(); refreshPlanCache();
      $("zone-import").hidden=true; $("fichier-partage").value=""; $("code-partage").value=""; $("import-apercu").hidden=true; importedProfile=null;
      note(createNew?"Profil importé créé et activé sur cet appareil.":"Profil actuel remplacé par les données importées.");
    } catch(err) { importError("Import impossible : "+(err.message||"stockage local indisponible.")); }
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
    $("profil-renommer")?.addEventListener("click",async()=>{const profiles=localProfiles(),p=profiles[activeProfile];if(!p)return;const nom=await ouvrirPrompt({titre:"Renommer le profil",valeur:p.name||""});if(nom===null||!nom.trim())return;p.name=nom.trim().slice(0,40);profiles[activeProfile]=p;writeProfiles(profiles);refreshProfiles();note("Profil renommé.");});
    $("profil-supprimer")?.addEventListener("click",async()=>{const profiles=localProfiles(),ids=Object.keys(profiles);if(ids.length<=1)return note("Impossible de supprimer le dernier profil.",true);const p=profiles[activeProfile];if(!(await ouvrirConfirm({titre:"Supprimer le profil",message:`Supprimer « ${p?.name||"ce profil"} » et ses plans ? Cette action est irréversible.`,danger:true})))return;delete profiles[activeProfile];const next=Object.keys(profiles)[0];writeProfiles(profiles);localStorage.setItem(ACTIVE_KEY,next);activeProfile=next;activePlanId=profiles[next]?.activePlanId||null;refreshProfiles();loadProfileData(profiles[next].data||EMPTY());refreshPlanCache();note("Profil supprimé.");});
    $("enregistrer-plan").addEventListener("click",savePlan); $("liste-plans").addEventListener("click",planAction);
    $("exporter-plan").addEventListener("click",exportProfile);
    $("exporter-plan-chiffre").addEventListener("click",exportEncrypted);
    $("copier-code-partage").addEventListener("click",copyShareCode);
    $("ouvrir-import").addEventListener("click",()=>{ $("zone-import").hidden=false; $("import-message").textContent="Choisis un fichier ou colle un code, puis vérifie son aperçu."; $("import-message").classList.remove("erreur"); });
    $("annuler-import").addEventListener("click",()=>{ $("zone-import").hidden=true; $("import-apercu").hidden=true; importedProfile=null; });
    $("analyser-import").addEventListener("click",analyzeImport);
    $("fichier-partage").addEventListener("change",()=>{ $("code-partage").value=""; });
    $("code-partage").addEventListener("input",()=>{ if($("code-partage").value.trim()) $("fichier-partage").value=""; });
    $("remplacer-profil").addEventListener("click",()=>applyImported(false));
    $("creer-profil-import").addEventListener("click",()=>applyImported(true));
    window.addEventListener("plan-data-changed",()=>{
      if(restoring)return;
      storeLocal();
      if(activePlanId && currentData().cfg) {
        const profiles=localProfiles(), lp=profiles[activeProfile], snap=currentData();
        if(lp?.plans) { lp.plans=lp.plans.map(p=>p.id===activePlanId?{...p,parametres:snap.cfg,plan:snap.plan,journal:{journal:snap.journal,badminton:snap.badSem,natation:snap.natSem,natation_jours:snap.natJoursSem,hiit:snap.hiitSem,hiit_jours:snap.hiitJoursSem},hiitData:snap.hiitData,calendarPrefs:snap.calendarPrefs||{time:"09:00",alarm:"at",period:"full"},etirements:snap.etirements||{},date_course:snap.cfg.course||null,updated_at:new Date().toISOString()}:p); writeProfiles(profiles); refreshPlanCache(); }
      }
    });
  }
  function switchProfile(id) {
    try { storeLocal(); const p=localProfiles()[id]; if(!p)return;
      activeProfile=id; activePlanId=typeof p.activePlanId==="string"?p.activePlanId:null; localStorage.setItem(ACTIVE_KEY,id); loadProfileData(p.data||EMPTY()); refreshPlanCache(); note("Profil local activé.");
    } catch(e) { note("Impossible de changer de profil : "+(e.message||"stockage local indisponible."),true); }
  }
  document.addEventListener("DOMContentLoaded",bind);
})();
