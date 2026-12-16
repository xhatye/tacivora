import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {publicCapabilities} from '../shared/public-capabilities.mjs';

const release='artifacts/business-audit-intake-release';
const baseline=release+'/api62/supabase/functions/tacivora-api';
const destination=release+'/api/supabase/functions/tacivora-api';
let app=await readFile(baseline+'/app.mjs','utf8');
const withoutImports=source=>source.replace(/^import [^\n]+;\r?\n/gm,'').replace(/^export /gm,'');
const intake=withoutImports(await readFile('server/business-audit.mjs','utf8'));
const catalogue=withoutImports(await readFile('server/public-capabilities.mjs','utf8'));
const retention=(await readFile('server/retention.mjs','utf8')).split('export async function cleanBusinessAuditData')[1];
assert(retention,'Règle de conservation introuvable.');
function replace(before,after){
 assert.equal(app.split(before).length,2,before);
 app=app.replace(before,()=>after);
}
replace('function registerPublicAi(app, { limited: limited2, reserveQuota, siteModel = askSite,',`
const auditSiteModel=(()=>{
 const publicCapabilities=${JSON.stringify(publicCapabilities)};
 ${catalogue}
 return answerPublicCapabilities;
})();
function registerPublicAi(app, { limited: limited2, reserveQuota, siteModel = auditSiteModel,`);
replace('function createCloudApp({',`
const auditIntake=(()=>{
 ${intake}
 return registerBusinessAudit;
})();
async function cleanBusinessAuditData${retention}
function createCloudApp({`);
replace('  registerPublicAi(app, { limited, reserveQuota:', '  auditIntake(app,{database,transaction,limited});\n  registerPublicAi(app, { limited, reserveQuota:');
replace('      await cleanExpiredConnectionStates(pool2);','      await cleanExpiredConnectionStates(pool2);\n      await cleanBusinessAuditData(pool2);');
await mkdir(destination,{recursive:true});
for(const name of ['index.ts','deno.json'])await cp(baseline+'/'+name,destination+'/'+name);
await writeFile(destination+'/app.mjs',app);
