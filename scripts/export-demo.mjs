import {writeFileSync} from 'node:fs';
import {createStore} from '../server/store.mjs';
import {seed,DEMO_TENANT} from '../server/seed.mjs';
const store=createStore(':memory:');seed(store);
const kinds=['tenants','users','clients','campaigns','sources','cards','interviews','tasks','points','questions','audit','invites'];
const records={};for(const kind of kinds)records[kind]=store.list(kind,DEMO_TENANT);
writeFileSync('src/demo-seed.json',JSON.stringify(records,null,2));store.close();console.log('Données de démonstration exportées.');
