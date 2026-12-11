const assert=require('node:assert/strict');
const {genererPlan}=require('./plan.js');
const cfg={semaines:2,niveau:'intermediaire',badminton:'aucun',badmintonAbsent:true,natationActive:false,repos:4,distance:'',course:'',debut:'2026-12-14',materiel:[]};
const plan=genererPlan(cfg,{},new Date('2026-12-10T12:00:00'));
assert.equal(plan.length,2);assert.equal(plan[0].jours.length,7);assert.equal(plan[0].jours[4].type,'repos');
console.log('OK plan hebdomadaire et repos.');
