const assert=require('assert');
const data={cfg:null,journal:{},badSem:{},natSem:{},natJoursSem:{},etirements:{},formeJour:{'2026-12-04':'fatigue'},douleurs:{'2026-12-04|course':[{date:'2026-12-04',zone:'genou',intensite:6,note:'gêne'}]},plan:[]};
const exported=JSON.stringify({format:'multisport-plan-partage',version:1,exporte_le:new Date().toISOString(),profil:{nom:'Test',data,plans:[]}});
const imported=JSON.parse(exported).profil.data;
assert.deepStrictEqual(imported.formeJour,data.formeJour);assert.deepStrictEqual(imported.douleurs,data.douleurs);
const old={...imported};delete old.formeJour;delete old.douleurs;old.formeJour ||= {};old.douleurs ||= {};
assert.deepStrictEqual(old.formeJour,{});assert.deepStrictEqual(old.douleurs,{});
console.log('Test export/import JSON optionnel formeJour et douleurs OK.');
