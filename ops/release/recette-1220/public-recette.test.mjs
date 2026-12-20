import test from 'node:test';
import assert from 'node:assert/strict';
import {answerPublicCapabilities} from '../server/public-capabilities.mjs';
import {businessOffers} from '../shared/business-offers.mjs';
import {answerForTopic} from '../src/public-guide.ts';
test('la démo guidée TVA est accessible même si le modèle refuse de répondre',async()=>{
 for(const question of ['Puis-je essayer la reprise TVA sans données client ?', 'Comment tester la TVA ?', 'Démo TVA']){
  const r=await answerPublicCapabilities({question,history:[]},()=>assert.fail('modèle appelé'));
  assert.equal(r.links[0].href,'/demo/?parcours=tva');
  assert.match(r.paragraphs[0],/Aucun document client/);
 }
 for(const question of ['Peut-on tester le calcul de la TVA ?', 'Comment déclarer la TVA en démo ?']){
  const r=await answerPublicCapabilities({question,history:[]},async()=>({output:{topics:['vat']}}));
  assert.match(r.paragraphs[0],/ne calcule ni ne déclare/);
 }
});
test('les tarifs du serveur et du guide suivent le catalogue de vente',async()=>{
 const r=await answerPublicCapabilities({question:'Quels sont les tarifs ?',history:[]},async()=>({output:{topics:['pricing']}}));
 const text=r.paragraphs[0];
 assert.ok(answerForTopic('pricing').paragraphs.includes(text));
 for(const {publicName,monthly,annual,users,clients} of Object.values(businessOffers)){
  assert.ok(text.includes(publicName+' à '+monthly/100+' € HT par mois ou '+(annual/100).toLocaleString('fr-FR').replace(/\s/g,' ')+' € HT par an pour '+users+' utilisateurs et '+clients+' dossiers actifs'));
 }
});
