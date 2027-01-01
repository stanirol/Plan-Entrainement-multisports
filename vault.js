/* Coffre facultatif: déchiffre vers un miroir mémoire avant de charger l’application.
   Seules les clés de données listées passent dans ce miroir; mot de passe jamais persisté. */
(() => {
  "use strict";
  const VAULT_KEY = "multisportCoffreChiffreV1";
  const PREFIXES = ["planEntrainement", "multisportProfilsV1", "multisportProfilActifV1", "hiitV1", "hiitPropositionsRefuseesV1", "multisportBackupEverV1", "multisportVueSimpleV1", "multisportVueSimplifieeV1"];
  const EXACT = new Set(["multisportOnboardingDone", "multisportCalendrierReplie"]);
  const sensitive = key => typeof key === "string" && (EXACT.has(key) || PREFIXES.some(prefix => key === prefix || key.startsWith(prefix)));
  const native = window.localStorage;
  const scripts = ["erreurs.js","hiit-collapse.js","hiit-builder.js","hiit.js","exercices.js","etirements.js","plan.js","calendar-export.js","charge.js","dashboard-week.js","app.js","dashboard.js","comptes.js","bilan-v113.js"];
  let memory = null, keyMemo = null, currentEnvelope = null, queued = Promise.resolve(), purging = false;
  const panel = document.getElementById("coffre-ecran");
  const message = document.getElementById("coffre-message");
  const setMessage = text => { if (message) message.textContent = text; };
  const show = locked => { if (panel) panel.hidden = !locked; document.querySelectorAll("body > header, body > main, body > nav, body > footer").forEach(x => x.hidden = locked); };
  const toBytes = value => new TextEncoder().encode(value);
  async function encryptStore(values, password) {
    return window.partageChiffre.createVault({ format:"multisport-coffre-local", version:1, storage:values }, password);
  }
  async function decryptStore(envelope, password) {
    const payload = await window.partageChiffre.decrypt(envelope, password);
    if (!payload || payload.format !== "multisport-coffre-local" || payload.version !== 1 || !payload.storage || typeof payload.storage !== "object" || Array.isArray(payload.storage)) throw new Error("Le coffre ne contient pas de données reconnues.");
    for (const [name, value] of Object.entries(payload.storage)) if (!sensitive(name) || typeof value !== "string") throw new Error("Structure de coffre invalide.");
    return payload.storage;
  }
  async function persist() {
    if (!memory || !keyMemo || purging) return;
    const next = await window.partageChiffre.resealVault({ format:"multisport-coffre-local", version:1, storage:Object.fromEntries(memory) }, keyMemo, currentEnvelope);
    native.setItem(VAULT_KEY, JSON.stringify(next));
    const verified = JSON.parse(native.getItem(VAULT_KEY));
    const check = await window.crypto.subtle.decrypt({name:"AES-GCM",iv:Uint8Array.from(atob(verified.iv),c=>c.charCodeAt(0))},keyMemo,Uint8Array.from(atob(verified.donnees),c=>c.charCodeAt(0)));
    if (!JSON.parse(new TextDecoder().decode(check))?.storage) throw new Error("Vérification de coffre échouée.");
    currentEnvelope = verified;
  }
  function schedulePersist() { queued = queued.then(persist).catch(() => setMessage("Écriture chiffrée impossible. Ne ferme pas cet onglet avant d’avoir exporté tes données.")); }
  async function purgeAppStorage() {
    purging = true;
    try { await queued; } catch {}
    const appKeys=["multisportProfilsV1","multisportProfilActifV1","multisportCoffreChiffreV1","multisportOnboardingDone","multisportCalendrierReplie","multisportBackupEverV1","multisportVueSimpleV1","planEntrainement","planEntrainementJournal","planEntrainementHistoriqueSeancesV1","planEntrainementBad","planEntrainementTournoisV1","planEntrainementNatation","planEntrainementNatationJours","planEntrainementHIIT","planEntrainementHIITJours","planEntrainementEtirementsV1","planEntrainementFormeJour","planEntrainementDouleurs","planEntrainementBilanV113","planEntrainementFaites","hiitV1","hiitPropositionsRefuseesV1", "multisportBackupEverV1", "multisportVueSimpleV1", "multisportVueSimplifieeV1"];
    appKeys.forEach(name=>native.removeItem(name));
    const modulePrefixes=["hiitEntryCardOpenV1:","hiitSectionsReplieesV2:","hiitPanelOuvertV1:"];
    for(let i=native.length-1;i>=0;i--){const name=native.key(i);if(modulePrefixes.some(prefix=>name?.startsWith(prefix)))native.removeItem(name);}
    memory=null; keyMemo=null; currentEnvelope=null;
  }
  window.localVaultPurge = purgeAppStorage;
  function installMirror() {
    const proxy = new Proxy(native, {
      get(target, prop) {
        if (prop === "getItem") return name => sensitive(String(name)) ? memory.get(String(name)) ?? null : target.getItem(String(name));
        if (prop === "setItem") return (name, value) => { name=String(name); value=String(value); if (sensitive(name)) { memory.set(name,value); schedulePersist(); } else target.setItem(name,value); };
        if (prop === "removeItem") return name => { name=String(name); if(sensitive(name)){memory.delete(name);schedulePersist();}else target.removeItem(name); };
        if (prop === "clear") return () => { target.clear(); memory.clear(); keyMemo=null; };
        if (prop === "length") return target.length + [...memory.keys()].filter(k=>!target.getItem(k)).length;
        if (prop === "key") return index => { const all=[];for(let i=0;i<target.length;i++){const k=target.key(i);if(!sensitive(k))all.push(k);}all.push(...memory.keys());return all[index]??null; };
        const value = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    try { Object.defineProperty(window, "localStorage", { configurable:true, get:() => proxy }); } catch { throw new Error("Ce navigateur ne permet pas le miroir chiffré synchrone requis."); }
  }
  function askPassword({title, text, confirm=false}) {
    return new Promise(resolve => {
      const dlg=document.createElement("dialog");dlg.className="dialog-nage";
      const form=document.createElement("form"), heading=document.createElement("h2"), description=document.createElement("p"), label=document.createElement("label"), input=document.createElement("input"), submit=document.createElement("button"), cancel=document.createElement("button");
      heading.textContent=title; description.textContent=text; input.type="password"; input.required=true; input.minLength=12; input.autocomplete="new-password"; label.textContent=confirm?"Mot de passe (au moins 12 caractères)":"Mot de passe"; label.append(input); submit.type="submit";submit.textContent=confirm?"Chiffrer mes données":"Déverrouiller";cancel.type="button";cancel.textContent="Annuler";cancel.className="petit";
      form.append(heading,description,label);if(confirm){const second=document.createElement("input"),secondLabel=document.createElement("label");second.type="password";second.required=true;second.minLength=12;second.autocomplete="new-password";secondLabel.textContent="Confirmer le mot de passe";secondLabel.append(second);form.append(secondLabel);}
      form.append(submit,cancel);dlg.append(form);document.body.append(dlg);const finish=value=>{dlg.close();dlg.remove();resolve(value);};
      form.addEventListener("submit",event=>{event.preventDefault();const fields=form.querySelectorAll("input");if(fields.length===2&&fields[0].value!==fields[1].value){fields[0].setCustomValidity("Les mots de passe ne correspondent pas.");fields[0].reportValidity();return;}finish(fields[0].value);});cancel.addEventListener("click",()=>finish(null));dlg.addEventListener("cancel",event=>{event.preventDefault();finish(null);});dlg.showModal();input.focus();
    });
  }
  function restorePanel() { location.reload(); }
  async function startScripts() {
    for (const file of scripts) await new Promise((resolve,reject)=>{ const script=document.createElement("script");script.src=file;script.onload=resolve;script.onerror=()=>reject(new Error("Impossible de charger une ressource locale."));document.body.append(script); });
    show(false);
    document.dispatchEvent(new Event("DOMContentLoaded", { bubbles:true }));
  }
  async function activate() {
    if (native.getItem(VAULT_KEY)) { setMessage("Le chiffrement local est déjà activé."); return; }
    const password=await askPassword({title:"Activer le chiffrement local",text:"Choisis un mot de passe fort d’au moins 12 caractères. S’il est oublié, aucune récupération n’est possible.",confirm:true});
    if(password===null)return;
    const values={};for(let i=0;i<native.length;i++){const name=native.key(i);if(sensitive(name))values[name]=native.getItem(name);}
    const created=await encryptStore(values,password), envelope=created.envelope;
    native.setItem(VAULT_KEY,JSON.stringify(envelope));
    try { const test=await decryptStore(JSON.parse(native.getItem(VAULT_KEY)),password);if(JSON.stringify(test)!==JSON.stringify(values))throw new Error("Vérification du chiffrement échouée."); }
    catch(error){native.removeItem(VAULT_KEY);throw error;}
    for(const name of Object.keys(values))native.removeItem(name);
    keyMemo=created.key;currentEnvelope=envelope;memory=new Map(Object.entries(values));
    location.reload();
  }
  async function unlock() {
    show(false); const envelopeRaw=native.getItem(VAULT_KEY);
    if(!envelopeRaw){await startScripts();return;}
    show(true);let envelope;try{envelope=JSON.parse(envelopeRaw);}catch{setMessage("Le coffre chiffré est endommagé. Aucune donnée n’a été modifiée.");return;}
    document.getElementById("coffre-form")?.addEventListener("submit",async event=>{event.preventDefault();const secret=document.getElementById("coffre-secret");try{const opened=await window.partageChiffre.openVault(envelope,secret.value);const storage=await decryptStore(envelope,secret.value);memory=new Map(Object.entries(storage));keyMemo=opened.key;currentEnvelope=envelope;secret.value="";installMirror();await startScripts();}catch{secret.value="";setMessage("Mot de passe incorrect ou coffre endommagé. Vérifie ton mot de passe; il n’existe aucune récupération.");secret.focus();}});
    document.getElementById("coffre-effacer")?.addEventListener("click",()=>{if(!window.confirm("Effacer définitivement le coffre chiffré et toutes les données locales de cette application ? Cette action est irréversible."))return;if(window.confirm("Avant l’effacement, veux-tu annuler, déverrouiller l’application et télécharger une sauvegarde ? La sauvegarde sera en clair."))return;if(!window.confirm("Confirmer une seconde fois l’effacement complet ? Il n’existe aucune récupération."))return;const keys=["multisportProfilsV1","multisportProfilActifV1","multisportCoffreChiffreV1","multisportOnboardingDone","multisportCalendrierReplie","multisportBackupEverV1","multisportVueSimpleV1","planEntrainement","planEntrainementJournal","planEntrainementHistoriqueSeancesV1","planEntrainementBad","planEntrainementTournoisV1","planEntrainementNatation","planEntrainementNatationJours","planEntrainementHIIT","planEntrainementHIITJours","planEntrainementEtirementsV1","planEntrainementFormeJour","planEntrainementDouleurs","planEntrainementBilanV113","planEntrainementFaites","hiitV1","hiitPropositionsRefuseesV1", "multisportBackupEverV1", "multisportVueSimpleV1", "multisportVueSimplifieeV1"];keys.forEach(k=>native.removeItem(k));for(let i=native.length-1;i>=0;i--){const k=native.key(i);if(["hiitEntryCardOpenV1:","hiitSectionsReplieesV2:","hiitPanelOuvertV1:"].some(prefix=>k?.startsWith(prefix)))native.removeItem(k);}memory=null;keyMemo=null;currentEnvelope=null;show(false);document.body.replaceChildren();});
  }
  document.getElementById("coffre-activer")?.addEventListener("click",()=>activate().catch(()=>setMessage("Activation échouée. Les données en clair ont été conservées.")));
  window.addEventListener("DOMContentLoaded",()=>unlock().catch(()=>{setMessage("Impossible d’ouvrir le stockage local.");show(true);}),{once:true});
})();
