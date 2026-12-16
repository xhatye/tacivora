import {readFileSync,writeFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {spawnSync} from 'node:child_process';
const local=parseEnv(readFileSync('.env.local','utf8'));
const env={...process.env,ISOLATED_TEST_DATABASE_URL:local.POSTGRES_URL_NON_POOLING,APP_ORIGIN:'https://www.tacivora.com',STRIPE_MODE:'test',TACIVORA_DOCUMENTARY_LAUNCH:'false'};
delete env.POSTGRES_URL;delete env.STRIPE_SECRET_KEY;
const tests=['privacy-export','connection-auth','backup','backup-storage','readiness','supabase-edge','retention-isolated','gdpr-cloud-isolated'].map(x=>'tests/'+x+'.test.mjs');
const result=spawnSync(process.execPath,['--test',...tests],{env,encoding:'utf8'});
const output=(result.stdout||'')+(result.stderr||'');writeFileSync('artifacts/compliance-2026-12-04/gdpr-final-tests.txt',output);process.stdout.write(output);process.exitCode=result.status??1;
