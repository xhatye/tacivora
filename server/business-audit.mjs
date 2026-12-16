import {fail} from './cloud-store.mjs';
import {monitorAuthorized} from './pilot-readiness.mjs';

const channels=new Set(['direct','linkedin','email','pennylane','ordre','directory','partner','organic']);
const webEvents=new Set(['visit','demo_started','demo_finished']);
const salesEvents=new Set(['contact','reply','call','pilot_started','paid']);
const situations=new Set(['departure','absence','vat','merger','einvoice','discovery']);
const sizes=new Set(['1-4','5-15','16-30','30+']);
const timing=new Set(['30-days','3-months','later']);
const requested=new Set(['fictitious','real']);
const identifier=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const channelOf=value=>channels.has(value)?value:'direct';
function exact(value,choices,label){if(!choices.has(value))fail(label);return value}
function bounded(value,max,required=false){
 if(typeof value!=='string'||value.trim().length>max||required&&!value.trim())fail('Vérifiez les champs du formulaire.');
 return value.trim();
}
export function normalizeLead(body,kind){
 if(!body||typeof body.id!=='string'||!identifier.test(body.id)||body.trap)fail('Vérifiez les champs du formulaire.');
 const email=bounded(body.email,254,true).toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email))fail('Indiquez une adresse e-mail valide.');
 const details=kind==='pilot'?{
  firm:bounded(body.firm,120,true),situation:exact(body.situation,situations,'Choisissez une situation.'),
  size:exact(body.size,sizes,'Indiquez la taille de votre équipe.'),timing:exact(body.timing,timing,'Choisissez une échéance.'),
  requested:exact(body.requested,requested,'Choisissez le type de pilote.'),
 }:{};
 return {id:body.id,email,details,channel:channelOf(body.channel)};
}

async function count(db,event,channel){
 await db.query("insert into tacivora_private.business_funnel(day,channel,event,total) values ((now() at time zone 'Europe/Paris')::date,$1,$2,1) on conflict(day,channel,event) do update set total=business_funnel.total+1",[channel,event]);
}

export function registerBusinessAudit(app,{database,transaction,limited,env=process.env}){
 const enabled=()=>env.TACIVORA_LEAD_INTAKE==='true';
 const analytics=()=>env.TACIVORA_AUDIENCE_METRICS==='true';
 const operator=req=>{if(!monitorAuthorized(req.headers.authorization,env.TACIVORA_BUSINESS_INBOX_SECRET||''))fail('Accès non autorisé.',401)};
 app.get('/api/public/business-config',(_req,res)=>{
  let booking=null;
  try{const u=new URL(env.TACIVORA_BOOKING_URL);if(u.protocol==='https:'&&!u.username&&!u.password)booking=u.href}catch{}
  res.json({intake:enabled(),analytics:analytics(),booking});
 });
 app.post('/api/public/business-intake/:kind',async(req,res)=>{
  const {kind}=req.params;
  if(!['pilot','checklist'].includes(kind))fail('Formulaire introuvable.',404);
  if(!enabled())fail('Le formulaire est momentanément indisponible. Écrivez à contact@tacivora.com.',503);
  const lead=normalizeLead(req.body,kind);
  await limited('business-intake:'+(req.headers['x-tacivora-client-ip']||req.socket.remoteAddress),10,3600);
  await transaction(async db=>{
   const inserted=await db.query('insert into tacivora_private.business_leads(id,kind,email,details,channel) values ($1,$2,$3,$4,$5) on conflict(id) do nothing',
    [lead.id,kind,lead.email,JSON.stringify(lead.details),lead.channel]);
   if(inserted.rowCount&&kind==='pilot'&&analytics())await count(db,'pilot_request',lead.channel);
  });
  return res.status(202).json({received:true,...(kind==='checklist'?{download:'/modeles/checklist-passation.csv'}:{})});
 });
 app.post('/api/public/business-audience',async(req,res)=>{
  if(!analytics())return res.status(204).end();
  if(req.get('sec-gpc')==='1'||req.get('dnt')==='1')return res.status(204).end();
  const event=exact(req.body?.event,webEvents,'Événement inconnu.');
  await limited('business-audience:'+(req.headers['x-tacivora-client-ip']||req.socket.remoteAddress),100,3600);
  await count(database(),event,channelOf(req.body.channel));
  res.status(204).end();
 });
 app.get('/api/internal/business-inbox',async(req,res)=>{
  operator(req);
  const {rows}=await database().query("select id,kind,email,details,channel,created from tacivora_private.business_leads where created>=now()-interval '90 days' order by created desc limit 200");
  res.json({leads:rows});
 });
 app.get('/api/internal/business-funnel',async(req,res)=>{
  operator(req);
  const {rows}=await database().query("select day,channel,event,total from tacivora_private.business_funnel where day>=current_date-90 order by day desc,channel,event");
  res.json({events:rows});
 });
 app.post('/api/internal/business-funnel',async(req,res)=>{
  operator(req);
  await count(database(),exact(req.body?.event,salesEvents,'Événement commercial inconnu.'),channelOf(req.body.channel));
  res.status(204).end();
 });
}

