import {readFile} from 'node:fs/promises';
import {database} from '../server/cloud-store.mjs';
const db=database();await db.query(await readFile(new URL('../server/cloud-schema.sql',import.meta.url),'utf8'));
const result=await db.query("select tablename,rowsecurity from pg_tables where schemaname='tacivora_private' order by tablename");
console.log(JSON.stringify({schema:'tacivora_private',tables:result.rows}));await db.end();
