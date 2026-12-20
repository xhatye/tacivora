import fs from 'node:fs';
import {join} from 'node:path';
const [base,target]=process.argv.slice(2);
const input=fs.readFileSync(target,'utf8');
fs.writeFileSync(join(base,'testable-edge.mjs'),input+'\nexport {HandoverService,answerPublicCapabilities,billingConfig,createBilling,subscriptionSummary,TERMS_VERSION,VAT_NOTICE,createMicrosoftConnector,extractRemoteDocument,createConnectionScope,createConnectionAuth,connectionConfig,createConnections,registerHandoverRoutes};\n');
for(const t of ['billing','billing-live','billing-pack','handover','interview-source-sync','public-recette']){
 let s=fs.readFileSync(join(base,'tests',t+'.test.mjs'),'utf8');
 s=s.replace(/'\.\.\/(?:server\/(?:public-capabilities|billing)\.mjs|src\/handover-service\.ts)'/g,"'../testable-edge.mjs'");
 if(t==='public-recette')s+=`
test('un périmètre restreint conserve la priorité',async()=>{
 const r=await answerPublicCapabilities({question:'Essayer la démo TVA',history:[],topicScope:['vat']},async()=>({output:{topics:['vat','demo']}}));
 assert.equal(r.links.length,1);
 assert.match(r.paragraphs[0],/ne calcule ni ne déclare/);
});`;
 fs.writeFileSync(join(base,'tests','recette-'+t+'.edge.mjs'),s);
}
const app=fs.readFileSync(join(base,'server/app.mjs'),'utf8');
if(!app.includes("from './handover-routes.mjs'"))throw Error('Missing routes');
fs.writeFileSync(join(base,'server/recette-app.mjs'),app.replace("from './handover-routes.mjs'","from '../testable-edge.mjs'"));
for(const name of ['additional-connectors','microsoft','connection-auth','connections','connection-routes','commercial-connectors']){
 const t=fs.readFileSync(join(base,'tests',name+'.test.mjs'),'utf8');
 const changed=t.replace(/'\.\.\/server\/(connection-auth|connection-scope|connections|microsoft-connector)\.mjs'/g,"'../testable-edge.mjs'").replace("'../server/app.mjs'","'../server/recette-app.mjs'");
 if(t===changed)throw Error('Missing connector fixture '+name);
 fs.writeFileSync(join(base,'tests','recette-'+name+'.edge.mjs'),changed);
}
