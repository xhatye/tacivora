import {refreshExamples} from './refresh-examples.ts'
import assert from 'node:assert/strict'
const row=id=>({id,version:1,tenant:'demo-conseil'})
const seed={clients:['jardin','atelier','maison','nova','studio'].map(x=>row('client-'+x)),
 sources:[],tasks:[],campaigns:[row('campaign-main')],points:[{...row('p'),status:'open'}],
 'handover-plans':[{...row('demo-vat-atelier'),campaignId:'campaign-main',vat:{deadline:'2026-01-02'}}]}
const db=structuredClone(seed)
const run=now=>refreshExamples(db,seed,[row('r')],new Date(now))
run('2026-12-31T23:30:00Z')
assert.equal(db.points[0].due,'2027-01-03')
assert.equal(db['handover-plans'][0].vat.deadline,'2027-01-05')
assert.equal(db.sources.length,8)
assert.equal(db.tasks.length,4)
db.tasks.pop()
db.sources[0].version++
db.sources[0].updated='user'
db.points[0].version++
db.points[0].due='2027-01-04'
db.clients.push({...row('other'),tenant:'other',updated:'original'})
run('2027-04-15T12:00:00Z')
assert.equal(db.points[0].due,'2027-01-04')
assert.equal(db.sources[0].updated,'user')
assert.equal(db.sources.length,8)
assert.equal(db.tasks.length,3)
assert.equal(db['handover-plans'][0].vat.deadline,'2027-04-19')
assert.equal(db.clients.at(-1).updated,'original')
assert.equal(refreshExamples(structuredClone(seed),seed,[]).sources.length,0)
