// Read-only report shared with the private UI. No automatic release authorization.
import {backupStatus,operationsStatus} from '../server/offsite-backup.mjs';
import {readiness} from '../server/pilot-readiness.mjs';
import {AGREEMENT_HASH} from '../server/data-agreement.mjs';
import {CloudStore,database} from '../server/cloud-store.mjs';
const tenant=process.env.TACIVORA_REAL_PILOT_CABINET;
let agreement;
if(tenant){
 const db=database();
 try{agreement=await new CloudStore(db).get('data-agreement:'+tenant,'data-agreement',tenant)}
 finally{await db.end()}
}
const[backup,operations]=await Promise.all([backupStatus(),operationsStatus()]);
const report=readiness({backup,operations,tenant,agreement,activeAgreementHash:AGREEMENT_HASH});
console.log(JSON.stringify(report,null,2));
if(!report.realDataAllowed)process.exitCode=1;
