import fs from 'node:fs';
import {join} from 'node:path';
const [src,out]=process.argv.slice(2);
const read=f=>fs.readFileSync(join(src,f),'utf8').replace(/\r\n/g,'\n');
function edit(f,...changes){
 let s=read(f);
 for(const [o,n] of changes){
  const t=s.replace(o,n);
  if(t===s)throw Error('Missing target '+f+' '+o);
  s=t;
 }
 fs.writeFileSync(join(out,f),s);
}
edit('src/handover-service.ts',
 ["  for(const block of BLOCKS){\n   const old=interviewText",`  // Legacy sources lacked a block key. Never guess when the text is shared.
  const legacy=sources.some(s=>s.name==='Entretien');
  const others=legacy?(await this.rows('interviews',after.client)).filter(i=>
   i.id!==before.id&&i.authorId===before.authorId):[];
  for(const block of BLOCKS){
   const old=interviewText`],
 ["   for(const source of sources.filter(s=>s.text===old&&\n    (s.hash===rawHash||s.hash===encodedHash||s.name==='Entretien · '+block.name))){",`   const matching=sources.filter(s=>s.text===old);
   const uniqueLegacy=matching.length===1&&matching[0].name==='Entretien'&&
    (!matching[0].hash||matching[0].hash===await fingerprint(old))&&
    !BLOCKS.some(b=>b.key!==block.key&&interviewText(before,b.key)===old)&&
    !others.some(i=>BLOCKS.some(b=>interviewText(i,b.key)===old));
   for(const source of matching.filter(s=>uniqueLegacy||s.hash===rawHash||
    s.hash===encodedHash||s.name==='Entretien · '+block.name)){`]);
const invoice=read('server/generated/workflow-model.mjs').split('\n').find(l=>l.trim().startsWith('einvoice:')).trim();
edit('src/workflow-model.ts',['\n collection:{label:', '\n '+invoice+'\n collection:{label:']);
edit('src/marketing-site.css',['/fonts/Tacivora-Editorial.woff2','/fonts/MonaSansVF.woff2']);
edit('tests/ontology-approval.test.mjs',['contents:"export function api()', 'contents:"export const hostedDemo=false;export function api()'],
 ['assert.match(html,/Enregistrer les 2 modifications/);','assert.match(html,/2 modifications proposées/);\n assert.match(html,/Enregistrer les modifications proposées/);']);
edit('tests/vat-handoff-context-ui.test.mjs',
 ["from '../src/vat-handoff-context.ts';", "$&\nconst expectedFallback={state:'unknown',confirmedAt:null,reviewToken:null,planVersionChanged:false,changes:[]};"],
 [/(readVatHandoffContext\(\w+,client,plan\),)(result|closed)\);/g,'$1{...$2,comparison:expectedFallback});']);
edit('tests/handover.test.mjs', [/$/,`
for(const scenario of ['same text twice','other interview','other source','foreign hash','second edit']){
 test('ancienne source Entretien · '+scenario,async()=>{
  const f=fixture();
  try{
   const text='Julie est la personne de contact habituelle.';
   const before={id:'i',client:'a',authorId:f.writer.id,answers:{context:text}};
   const original={name:'Entretien',text,type:'interview',authorId:f.writer.id};
   if(scenario==='same text twice')before.answers.cycle=text;
   if(scenario==='other interview')f.put('interviews',{answers:before.answers,authorId:f.writer.id});
   if(scenario==='other source')f.put('sources',original);
   if(scenario==='foreign hash')original.hash='another-block';
   const source=f.put('sources',original);
   const next={...before,answers:{...before.answers,context:'Camille est désormais responsable de la collecte.'}};
   await f.service(f.writer).syncInterview(before,next);
   if(scenario==='second edit'){
    await f.service(f.writer).syncInterview(next,before);
    assert.equal(f.db.get(source.id,'sources').version,3);
   }else assert.equal(f.db.get(source.id,'sources').version,1);
   assert.equal(f.db.get(source.id,'sources').text,text);
  }finally{f.db.close()}
 });
}
`]);
fs.copyFileSync(new URL('./commercial-connectors.test.mjs',import.meta.url),join(out,'tests/commercial-connectors.test.mjs'));

const catalogue={
  "pricing": "Cabinet à 149 € HT par mois ou 1 490 € HT par an pour 5 utilisateurs et 150 dossiers actifs. Équipe à 299 € HT par mois ou 2 990 € HT par an pour 15 utilisateurs et 500 dossiers actifs. Les passations sont illimitées.",
  "tools": "Testez l’IA dans la démo. Pour vos dossiers, l’activation de l’IA et des connecteurs dépend des autorisations et de l’annexe applicable à votre cabinet.",
  "connectors": "L’import manuel reste disponible. Pour SharePoint, OneDrive, Outlook, Google Drive, Gmail ou Pennylane, vérifiez avec l’équipe Tacivora la disponibilité et les autorisations requises pour votre cabinet."
};
const guided="function guidedVatDemo(question){\n const q=question.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();\n if(!/\\btva\\b/.test(q)||!/\\b(demo|demonstration|essai|essayer|tester|decouvrir|simuler)\\b/.test(q)||\n  /\\b(calcul\\w*|declar\\w*|deduct\\w*|taux|fiscal\\w*|exoner\\w*|payer|montant|rembours\\w*|factur\\w*|prix|tarifs?)\\b/.test(q))return null;\n return {engine:'ai',paragraphs:['Ouvrez la démo TVA sans compte ni carte. Dans Atelier Lumière, vérifiez les deux pièces manquantes et préparez la relance de Julie. Aucun document client à fournir.'],links:[{label:'Essayer la reprise TVA',href:'/demo/?parcours=tva'}]};\n}";
edit('shared/public-capabilities.mjs',...Object.entries(catalogue).map(([k,v])=>[new RegExp('^  '+k+': .*','m'),'  '+k+': '+JSON.stringify(v)+',']));
edit('server/public-capabilities.mjs',
 ['export async function answerPublicCapabilities',guided+'\nexport async function answerPublicCapabilities'],
 [' const {output}=await generate(', ' const demo=guidedVatDemo(question);if(demo)return demo;\n const {output}=await generate(']);
edit('src/public-guide.ts',[/Les offres sont Essentiel[^']+/,catalogue.pricing]);
edit('tests/public-guide.test.mjs',['prix mensuels, franchise de TVA','prix mensuels et annuels'],
 [/assert.match\(text,\/149 .*?\/293 B\/\);/,
 'assert.match(text,/Cabinet à 149 € HT par mois ou 1 490 € HT par an pour 5 utilisateurs et 150 dossiers/);assert.match(text,/Équipe à 299 € HT par mois ou 2 990 € HT par an pour 15 utilisateurs et 500 dossiers/);assert.doesNotMatch(text,/Essentiel/);']);
fs.copyFileSync(new URL('./public-recette.test.mjs',import.meta.url),join(out,'tests/public-recette.test.mjs'));

edit('tests/published-workspace.test.mjs',['the five interview templates','the six interview templates'],
 ["'closing','collection'","'closing','einvoice','collection'"],
 ["assert.throws(()=>templateId('einvoice'),{status:400});",
 "assert.equal(templateId('einvoice'),'einvoice');\n assert.equal(INTERVIEW_TEMPLATES.einvoice.questions.length,6);\n assert.throws(()=>templateId('unknown'),{status:400});"]);

edit('tests/billing.test.mjs',
 ["const env={STRIPE_MODE:", "const env={TACIVORA_ANNUAL_BILLING:'true',STRIPE_PRICE_ESSENTIEL_ANNUAL:'price_1490',STRIPE_PRICE_EQUIPE_ANNUAL:'price_2990',STRIPE_MODE:"],
 ["unit_amount:id==='price_149'?14900:29900,recurring:{interval:'month'", "unit_amount:Number(id.slice(6))*100,recurring:{interval:id.endsWith('0')?'year':'month'"],
 [" }finally{await new Promise(r=>server.close(r))}","  for(const [plan,interval,price,amount] of [\n   ['essentiel','month','price_149',14900],['essentiel','year','price_1490',149000],\n   ['equipe','month','price_299',29900],['equipe','year','price_2990',299000]\n  ])await t.test('paiement simulé, renouvellement, impayé, régularisation et résiliation · '+plan+' '+interval,async()=>{\n   records.clear(); subscription=null; checkoutState='open'; openPrice=null;\n   const response=await request('/checkout','owner',{plan,interval});\n   assert.equal(response.status,200);\n   assert.equal(openPrice,price);\n   checkoutState='complete';\n   subscription=sub('active',price,amount);\n   const item=subscription.items.data[0];\n   item.price.recurring.interval=interval;\n   let seq=0;\n   for(const [type,status,paid] of [\n    ['invoice.paid','active',true],['invoice.paid','active',true],\n    ['invoice.payment_failed','past_due',false],['invoice.paid','active',true],\n    ['customer.subscription.deleted','canceled',false]\n   ]){\n    subscription.status=status;\n    item.current_period_end+=100;\n    const id='evt_'+price+'_'+(++seq);\n    const object={...(type.startsWith('invoice')?{id:'in_'+id}:subscription),customer:'cus_fixture'};\n    const payload={id,type,livemode:false,data:{object}};\n    assert.equal((await send(payload)).status,200);\n    const saved=records.get('billing:tenant_one');\n    assert.equal(saved.paidAccess,paid,type);\n    assert.equal(saved.status,status);\n    if(paid){\n     assert.equal(saved.plan,plan);\n     assert.equal(saved.interval,interval);\n     assert.equal(saved.periodEnd,item.current_period_end);\n    }\n    assert.deepEqual(await (await send(payload)).json(),{duplicate:true});\n   }\n  });\n"+"$&"]);
