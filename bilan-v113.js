/* Bilan du matin v113 — données uniquement locales, module défensif et isolé. */
(() => {
  "use strict";
  const key = x => { if(x instanceof Date && Number.isFinite(x.getTime())) return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; const m=String(x??"").match(/^(\d{4}-\d{2}-\d{2})/); return m?m[1]:""; };
  const today = () => key(new Date());
  const safe = fn => { try { fn(); } catch { /* Une panne du bilan ne bloque pas Aujourd'hui. */ } };
  const choices={sleep:["","bon","moyen","mauvais"],fatigue:["","faible","moyenne","forte"],pain:["","aucune","legere","marquee"]};
  const clean = x => { const out={checkins:{},adjusted:{}}; if(!x||typeof x!=="object"||Array.isArray(x))return out;
    if(x.checkins&&typeof x.checkins==="object"&&!Array.isArray(x.checkins)) for(const [d,v] of Object.entries(x.checkins)) {
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!v||typeof v!=="object"||Array.isArray(v))continue;
      const row={}; for(const k of Object.keys(choices)) if(choices[k].includes(v[k]))row[k]=v[k]; if(Object.keys(row).length)out.checkins[d]=row;
    }
    if(x.adjusted&&typeof x.adjusted==="object"&&!Array.isArray(x.adjusted)) for(const [d,v] of Object.entries(x.adjusted)) {
      if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&v&&typeof v==="object"&&v.applied===true&&v.original&&typeof v.original==="object"&&!Array.isArray(v.original))out.adjusted[d]={applied:true,original:v.original};
    }
    return out;
  };
  const get=()=>clean(window.planApp?.v113Get?.());
  const put=x=>{try{window.planApp?.v113Set?.(clean(x));return true;}catch{return false;}};
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function mount(){
    const host=document.getElementById("auj-contenu"); if(!host||host.querySelector(".bilan-v113"))return;
    const d=today(), data=get(), row=data.checkins[d]||{};
    const box=document.createElement("section"); box.className="bilan-v113 carte"; box.setAttribute("aria-labelledby","bilan-v113-title");
    box.innerHTML=`<h3 id="bilan-v113-title">Bilan du matin</h3><p>Quelques taps pour noter ton état. Rien ne change à la séance sans ta confirmation.</p><div class="bilan-v113-grid"><label>Sommeil<select data-bilan="sleep"><option value="">Non noté</option><option value="bon">Bon</option><option value="moyen">Moyen</option><option value="mauvais">Mauvais</option></select></label><label>Fatigue<select data-bilan="fatigue"><option value="">Non notée</option><option value="faible">Faible</option><option value="moyenne">Moyenne</option><option value="forte">Forte</option></select></label><label>Douleur<select data-bilan="pain"><option value="">Aucune / non notée</option><option value="aucune">Aucune</option><option value="legere">Légère</option><option value="marquee">Marquée</option></select></label></div><p class="bilan-v113-health">Adapte l’effort à tes sensations. Pour une douleur persistante ou qui s’aggrave, ou des signes inhabituels, consulte un professionnel qualifié. Ceci n’est pas un avis médical.</p><div class="bilan-v113-actions"><button type="button" class="petit" data-save-bilan>Enregistrer mon bilan</button><button type="button" class="petit" data-apply-bilan hidden>Confirmer l’allègement d’aujourd’hui</button><button type="button" class="petit" data-undo-bilan hidden>Annuler l’allègement</button></div><p class="bilan-v113-message" role="status" aria-live="polite"></p>`;
    box.querySelectorAll("[data-bilan]").forEach(e=>e.value=row[e.dataset.bilan]||"");
    const msg=box.querySelector(".bilan-v113-message"), confirm=box.querySelector("[data-apply-bilan]"), undo=box.querySelector("[data-undo-bilan]");
    const setButtons=()=>{const cur=get();undo.hidden=cur.adjusted[d]?.applied!==true;const c=cur.checkins[d]||{};confirm.hidden=undo.hidden?![c.sleep==="mauvais",c.fatigue==="forte",c.pain==="marquee"].some(Boolean):true;};
    setButtons();
    box.querySelector("[data-save-bilan]").addEventListener("click",()=>{const next=get();next.checkins[d]=Object.fromEntries([...box.querySelectorAll("[data-bilan]")].map(e=>[e.dataset.bilan,e.value]));if(!put(next)){msg.textContent="Enregistrement indisponible sur cet appareil.";return;}msg.textContent="Bilan enregistré uniquement sur cet appareil.";setButtons();});
    confirm.addEventListener("click",()=>{
      const s=window.planApp?.snapshot?.()||{}, day=(s.plan||[]).flatMap(w=>Array.isArray(w.jours)?w.jours:[]).find(j=>j&&j.date&&key(j.date)===d);
      if(!day||day.type==="repos"||day.type==="aucun"){msg.textContent="Aucune séance prévue aujourd’hui : rien n’a été modifié.";return;}
      const journal=s.journal||{};
      const entries=Object.entries(journal).filter(([k,v])=>v&&typeof v==="object"&&Object.keys(v).length>0&&(k.startsWith(d+"|")||k.includes("|"+d+"|")||v.date===d));
      if(entries.length||day.type==="tournoi_simple"||day.type==="tournoi_double") {msg.textContent="Séance déjà terminée ou consignée, ou tournoi : aucune modification n’a été faite.";return;}
      const next=get(); next.adjusted[d]={applied:true,original:day};
      if(!put(next)){msg.textContent="Enregistrement indisponible; la séance n’a pas été modifiée.";return;}
      msg.textContent="Allègement confirmé pour aujourd’hui uniquement : durée réduite. Le plan original reste intact; annule pour le rétablir exactement.";setButtons();
    });
    undo.addEventListener("click",()=>{const next=get();delete next.adjusted[d];if(!put(next)){msg.textContent="Annulation impossible sur cet appareil.";return;}msg.textContent="Allègement annulé; la séance prévue à l’origine est rétablie exactement.";setButtons();});
    host.append(box);
  }
  document.addEventListener("DOMContentLoaded",()=>safe(()=>{mount();const host=document.getElementById("auj-contenu");if(host&&typeof MutationObserver==="function"){const observer=new MutationObserver(()=>safe(mount));observer.observe(host,{childList:true});}}));
  window.addEventListener("plan-data-changed",()=>setTimeout(()=>safe(mount),0));
})();
