import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateCapacity} from '../src/capacity-model.ts';
const defaults={people:5,days:20,minutes:0,hourlyCost:45,subscription:149};
test('La simulation ne présuppose aucun gain',()=>{
 const result=estimateCapacity(defaults);
 assert.equal(result.valid,true);assert.equal(result.timeValue,0);assert.equal(result.hours,0);
});
test('La valeur est un coût de temps, sans déduire ou promettre un bénéfice',()=>{
 const result=estimateCapacity({...defaults,minutes:5});
 assert.ok(Math.abs(result.hours-25/3)<1e-10);
 assert.ok(Math.abs(result.timeValue-375)<1e-10);
});
test('Le seuil couvre le prix de chaque offre avec les hypothèses saisies',()=>{
 for(const subscription of [149,299]){
  const result=estimateCapacity({...defaults,subscription});
  const covered=estimateCapacity({...defaults,subscription,minutes:result.breakEvenMinutesPerPersonDay});
  assert.ok(Math.abs(covered.timeValue-subscription)<1e-10);
  assert.ok(Math.abs(result.breakEvenHours*45-subscription)<1e-10);
 }
});
test('Les hypothèses invalides ne produisent ni infini ni montant crédible',()=>{
 for(const invalid of [{people:0},{people:101},{days:0},{days:32},{minutes:-1},{minutes:121},{hourlyCost:0},{hourlyCost:501},{subscription:-1},{minutes:NaN},{hourlyCost:Infinity}]){
  const r=estimateCapacity({...defaults,...invalid});
  assert.equal(r.valid,false);assert.equal(r.timeValue,0);assert.equal(r.breakEvenMinutesPerPersonDay,0);
 }
});
