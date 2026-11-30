import test from 'node:test';
import assert from 'node:assert/strict';
import {readiness,freshProof,monitorAuthorized} from '../server/pilot-readiness.mjs';

test('aucune preuve ancienne, future ou invalide ne donne un statut prêt',()=>{
 const now=Date.parse('2026-10-30T12:00:00Z');
 for(const value of [undefined,'invalid','2026-12-01','2026-09-01'])assert.equal(freshProof(value,30,now),false);
 assert.equal(freshProof('2026-10-29',30,now),true);
 const r=readiness({env:{},now,backup:{state:'verified',completedAt:'invalid'},operations:{recovery:{verified:true},notifications:{runtimeIncidents:true},commercialUseAllowed:true}});
 assert.equal(r.completed,0);assert.equal(r.realDataAllowed,false);
});
test('la configuration seule ne vaut pas autorisation de traiter des dossiers réels',()=>{
 const now=Date.now(),date=new Date(now).toISOString();
 const r=readiness({now,env:{APP_ORIGIN:'https://www.tacivora.com',CLERK_SECRET_KEY:'sk_live_fictive',NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:'pk_live_fictive'},backup:{state:'verified',completedAt:date,temporaryRestoreVerified:true},operations:{checkedAt:date,recovery:{verified:true},notifications:{runtimeIncidents:true},commercialUseAllowed:true}});
 assert.equal(r.checks.find(c=>c.id==='contracts').ready,false);assert.equal(r.checks.find(c=>c.id==='journey').ready,false);assert.equal(r.realDataAllowed,false);
});
test('le pilote réel est réservé au cabinet approuvé, à son reçu et à son hébergement vérifié',()=>{
 const now=Date.parse('2026-11-18T12:00:00Z'),date=new Date(now).toISOString(),origin='https://www.tacivora.com';
 const env={APP_ORIGIN:origin,VERCEL:'1',CLERK_SECRET_KEY:'sk_live_fixture',NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:'pk_live_fixture',TACIVORA_REAL_PILOT_CABINET:'cabinet-a'};
 const backup={state:'verified',completedAt:date,temporaryRestoreVerified:true};
 const pilot={tenant:'cabinet-a',origin,agreementReceiptId:'receipt-a',providersVerified:true,providersCheckedAt:date,journeyVerified:true,journeyCheckedAt:date,approvedAt:date};
 const operations={checkedAt:date,commercialUseAllowed:true,hosting:{provider:'vercel',origin},recovery:{verified:true},keyRecovery:{verified:true},notifications:{runtimeIncidents:true},pilot};
 const options={now,env,backup,operations,tenant:'cabinet-a',activeAgreementHash:'current',agreement:{documentHash:'current',receiptId:'receipt-a'}};
 assert.equal(readiness(options).realDataAllowed,true);
 for(const override of [
  {tenant:'cabinet-b'},
  {env:{...env,TACIVORA_REAL_PILOT_CABINET:''}},
  {agreement:{...options.agreement,receiptId:'receipt-b'}},
  {activeAgreementHash:'new-agreement'},
  {backup:{...backup,completedAt:'2026-11-12'}},
  {operations:{...operations,commercialUseAllowed:false}},
  {operations:{...operations,hosting:{provider:'netlify',origin}}},
  {operations:{...operations,pilot:{...pilot,journeyCheckedAt:'2026-09-15'}}}
 ])assert.equal(readiness({...options,...override}).realDataAllowed,false);
});
test('un cabinet peut ouvrir ses dossiers après confirmation du paiement et acceptation de l’accord courant',()=>{
 const now=Date.parse('2026-11-18T12:00:00Z'),date=new Date(now).toISOString(),origin='https://www.tacivora.com';
 const env={APP_ORIGIN:origin,NETLIFY:'true',CLERK_SECRET_KEY:'sk_live_fixture',NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:'pk_live_fixture',TACIVORA_DOCUMENTARY_LAUNCH:'true',STRIPE_MODE:'live'};
 const backup={state:'verified',completedAt:date,temporaryRestoreVerified:true};
 const documentaryLaunch={provider:'netlify',origin,agreementHash:'current',providersVerified:true,journeyVerified:true};
 const operations={checkedAt:date,commercialUseAllowed:true,hosting:{provider:'netlify',origin},recovery:{verified:true},keyRecovery:{verified:true},notifications:{runtimeIncidents:true},documentaryLaunch};
 const base={now,env,backup,operations,tenant:'cabinet-a',activeAgreementHash:'current'};
 const billing={mode:'live',status:'active',paidAccess:true,plan:'essentiel'};
 const agreement={documentHash:'current',receiptId:'receipt-a'};
 assert.equal(readiness(base).access,'subscription-required');
 assert.equal(readiness({...base,billing}).access,'agreement-required');
 assert.equal(readiness({...base,billing,agreement}).access,'ready');
 assert.equal(readiness({...base,billing:{...billing,mode:'test'},agreement}).access,'subscription-required');
 assert.equal(readiness({...base,billing:{...billing,status:'past_due'},agreement}).realDataAllowed,false);
 assert.equal(readiness({...base,billing,agreement:{...agreement,documentHash:'old'}}).access,'agreement-required');
 assert.equal(readiness({...base,billing,agreement,operations:{...operations,documentaryLaunch:{...documentaryLaunch,provider:'vercel'}}}).access,'preparing');
});
test('moniteur fermé sans secret distinct et sans correspondance exacte',()=>{
 const s='m'.repeat(64);assert.equal(monitorAuthorized('Bearer '+s,''),false);assert.equal(monitorAuthorized('Bearer '+s,s),true);for(const h of [undefined,'Bearer '+s+'x','Bearer '+'x'.repeat(64)])assert.equal(monitorAuthorized(h,s),false);
});

test('chaque preuve d’alerte expire indépendamment du contrôle des autres prérequis',()=>{
 const now=Date.parse('2026-11-04T18:00:00Z');
 const ready=(checkedAt,notificationDate)=>readiness({now,operations:{checkedAt,notifications:{runtimeIncidents:true,checkedAt:notificationDate}}}).checks.find(c=>c.id==='alerts').ready;
 assert.equal(ready('2026-09-01','2026-11-04T17:00:00Z'),true);
 assert.equal(ready('2026-11-04','2026-09-01'),false);
 assert.equal(ready('2026-11-04','2026-12-01'),false);
});
