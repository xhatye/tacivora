import {visibleTaskEvidence} from '../shared/task-evidence.mjs';
import {cardBody} from '../shared/card-content.mjs';
import {checkCampaignTransition} from './generated/workflow-model.mjs';
import {registerHandoverRoutes} from './handover-routes.mjs';
import {HandoverService} from './generated/handover-service.mjs';
import {cleanFollowups,interviewText} from './generated/handover-logic.mjs';
import {localAdapter,serializeLocalApi} from './local-handover-store.mjs';
import express from 'express';
import {randomBytes,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {BLOCKS,seed,DEMO_TENANT} from './seed.mjs';
import {publicUser,canAccess,checkAccess,requireRole,answerFromSources} from './store.mjs';

const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const bounded=(v,max=5000)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail('Le texte est vide ou dépasse la limite autorisée.');return v.trim()};
const hash=s=>createHash('sha256').update(s).digest('hex');
const payload=row=>{const{id,tenant,client,version,created,updated,...p}=row;return p};
export function createApp(store,{demo=true,staticDir=resolve('dist')}={}){
  const app=express();
  app.disable('x-powered-by');
  if(demo)seed(store);
  const vatFollowUpWriteEnabled=demo===true;
  const rates=new Map();
  app.use((req,res,next)=>{
    res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(self), geolocation=()'});
    if(req.path.startsWith('/api'))res.set('Cache-Control','no-store');
    if(!['GET','HEAD','OPTIONS'].includes(req.method)){
      const origin=req.headers.origin;
      if(origin){try{const previewOrigin=demo&&process.env.NODE_ENV!=='production'&&['http://localhost:5173','http://127.0.0.1:5173'].includes(origin)&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);if(new URL(origin).host!==req.headers.host&&!previewOrigin) return res.status(403).json({error:'Origine non autorisée.'})}catch{return res.status(403).json({error:'Origine non autorisée.'})}}
      const key=req.socket.remoteAddress;const r=rates.get(key)||{n:0,time:Date.now()};
      if(Date.now()-r.time>60000){r.n=0;r.time=Date.now()}
      if(++r.n>120)return res.status(429).json({error:'Trop de demandes. Réessayez dans une minute.'});rates.set(key,r);
      if(rates.size>1000)rates.clear();
    }
    next();
  });
  app.use(express.json({limit:'28mb'}));
  serializeLocalApi(app);
  app.use('/api',(req,res,next)=>{
    const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tacivora_session='));
    const token=cookie?.slice('tacivora_session='.length);
    if(token){const sess=store.db.prepare('SELECT user_id FROM sessions WHERE hash=? AND expires>?').get(hash(token),Date.now());if(sess){const u=store.get(sess.user_id,'users');if(u?.active)req.user=u}}
    next();
  });
  function session(res,user){const token=randomBytes(32).toString('base64url');store.db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());store.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,Date.now()+12*3600000);res.cookie('tacivora_session',token,{httpOnly:true,sameSite:'strict',secure:!demo,path:'/',maxAge:12*3600000});return publicUser(user)}
  app.get('/api/session',(req,res)=>res.json({user:req.user?publicUser(req.user):null,demo,engine:'documentary',blocks:BLOCKS,version:'0.1.0',realDataAllowed:false}));
  app.post('/api/demo',(req,res)=>{
    if(!demo)return res.status(404).json({error:'Introuvable.'});
    const persona=req.body.persona||'user-lea';
    if(!['user-lea','user-camille','user-thomas','user-nora'].includes(persona))fail('Profil de démonstration inconnu.');
    res.json({user:session(res,store.get(persona,'users'))});
  });
  app.post('/api/logout',(req,res)=>{const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tacivora_session='));if(cookie)store.db.prepare('DELETE FROM sessions WHERE hash=?').run(hash(cookie.slice(17)));res.clearCookie('tacivora_session',{path:'/'});res.json({ok:true})});
  app.use('/api',(req,res,next)=>req.user?next():res.status(401).json({error:'Connectez-vous pour accéder à votre cabinet.'}));
  let handoverQueue=Promise.resolve();
  registerHandoverRoutes(app,{isVatFollowUpWriteEnabled:()=>vatFollowUpWriteEnabled,work:(req,fn)=>{
    const transaction=handoverQueue.then(async()=>{
      store.db.exec('BEGIN IMMEDIATE');
      try{
        const result=await fn(localAdapter(store),req.user);
        store.db.exec('COMMIT');
        return result;
      }catch(error){
        store.db.exec('ROLLBACK');
        throw error;
      }
    });
    handoverQueue=transaction.catch(()=>{});
    return transaction;
  }});
  app.patch('/api/settings/cabinet',(req,res)=>{
    const u=req.user;requireRole(u,['admin']);
    const name=bounded(req.body.name,120),tenant=store.get(u.tenant,'tenants');
    if(typeof req.body.description!=='string'||req.body.description.length>240)fail('La description est trop longue.');
    store.update(tenant.id,'tenants',u.tenant,tenant.version,{...payload(tenant),name,description:req.body.description.trim()});
    store.audit(u,'Paramètres du cabinet modifiés',name);res.json({ok:true});
  });
  app.patch('/api/settings/profile',(req,res)=>{
    const u=req.user,name=bounded(req.body.name,120);
    const initials=name.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('fr');
    store.update(u.id,'users',u.tenant,u.version,{...payload(u),name,initials});res.json({ok:true});
  });
  app.get('/api/state',(req,res)=>{
    const u=req.user;const clients=store.list('clients',u.tenant).filter(c=>canAccess(u,c));const ids=new Set(clients.map(c=>c.id));
    const scope=kind=>store.list(kind,u.tenant).filter(c=>ids.has(c.client));
    const cards=scope('cards').filter(c=>u.role!=='reader'||c.status==='published'&&!c.invalidated).map(c=>{if(u.role!=='reader')return c;const{history,inputHash,...safe}=c;return safe});
    const visibleSources=new Set(cards.filter(c=>c.status==='published').flatMap(c=>c.sourceIds||[]));
    const questions=scope('questions').filter(q=>q.authorId===u.id&&(q.citations||[]).every(cite=>{const c=store.get(cite.cardId,'cards');return c?.status==='published'&&!c.invalidated&&c.version===cite.version}));
    res.json({user:publicUser(u),vatFollowUpWriteEnabled,tenant:store.get(u.tenant,'tenants'),clients,campaigns:store.list('campaigns',u.tenant).filter(c=>c.clientIds.some(id=>ids.has(id))).map(c=>({...c,clientIds:c.clientIds.filter(id=>ids.has(id))})),cards,sources:scope('sources').filter(s=>!s.deleted&&(u.role!=='reader'||visibleSources.has(s.id))).map(({text,...s})=>s),interviews:u.role==='reader'?[]:scope('interviews'),tasks:visibleTaskEvidence(scope('tasks'),cards,scope('sources').filter(s=>u.role!=='reader'||visibleSources.has(s.id))),points:scope('points'),questions,handoverPlans:scope('handover-plans'),vatCovers:scope('vat-covers'),handoverQuestions:scope('handover-questions').filter(q=>u.role!=='reader'||q.authorId===u.id),members:store.list('users',u.tenant).filter(m=>m.active).map(m=>u.role==='admin'?publicUser(m):{id:m.id,name:m.name,initials:m.initials,role:m.role}),audit:u.role==='admin'?store.list('audit',u.tenant).slice(0,100):[],invitations:u.role==='admin'?store.list('invites',u.tenant).map(({tokenHash,...r})=>r):[],usage:{questions:scope('questions').length,generations:scope('cards').filter(c=>c.generated).length},engine:'documentary',demo,realDataAllowed:false});
  });
  app.post('/api/clients',(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager']);const name=bounded(req.body.name,120);const c=store.put('clients',u.tenant,null,{name,initials:name.split(/\s/).slice(0,2).map(w=>w[0]).join('').toUpperCase(),sector:bounded(req.body.sector||'À renseigner',100),legal:req.body.legal||'À renseigner',owner:u.name,status:'À compléter',reference:'HZ-'+randomBytes(3).toString('hex').toUpperCase(),documents:0});
    store.update(c.id,'clients',u.tenant,c.version,{...payload(c)});
    store.update(u.id,'users',u.tenant,u.version,{...payload(u),access:[...u.access,c.id]});store.audit(u,'Dossier créé',c.name);res.status(201).json(c);
  });
  app.post('/api/campaigns',(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager']);const b=req.body;const ids=[...new Set(b.clientIds||[])];if(!ids.length)fail('Sélectionnez au moins un dossier.');ids.forEach(id=>checkAccess(store,u,id));
    const members=[b.contributorId,b.readerId,b.validatorId].map(id=>store.get(id,'users'));
    if(members.some(m=>!m||m.tenant!==u.tenant||!m.active))fail('Sélectionnez des membres actifs du cabinet.');
    if(b.contributorId===b.validatorId)fail('Le validateur doit être une autre personne que le contributeur.');
    if(!['admin','manager'].includes(members[2].role))fail('Le validateur doit être chef de mission ou administrateur.');
    if(members.some(m=>ids.some(id=>!m.access.includes(id))))fail('Chaque personne doit avoir accès aux dossiers sélectionnés.');
    const c=store.put('campaigns',u.tenant,null,{name:bounded(b.name,140),description:typeof b.description==='string'?b.description.slice(0,600):'',clientIds:ids,contributorId:b.contributorId,readerId:b.readerId,validatorId:b.validatorId,due:bounded(b.due,10),status:'collecte'});store.audit(u,'Passation créée',c.name);res.status(201).json(c);
  });
  app.patch('/api/campaigns/:id',async(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager']);const c=store.get(req.params.id,'campaigns');if(!c||c.tenant!==u.tenant||c.clientIds.some(id=>!u.access.includes(id)))fail('Passation introuvable.',404);
    if(!['collecte','revue','prête','clôturée','archivée'].includes(req.body.status))fail('État invalide.');
    checkCampaignTransition(c.status,req.body.status);if(['prête','clôturée'].includes(req.body.status)){await new HandoverService(localAdapter(store),u).campaignReady(c);if(req.body.status==='clôturée')await new HandoverService(localAdapter(store),u).canCloseCampaign(c);const pending=store.list('cards',u.tenant).filter(x=>c.clientIds.includes(x.client)&&x.status!=='published'&&x.status!=='archived');if(pending.length)fail('Des fiches restent à valider avant de transmettre cette passation.');}
    const row=store.update(c.id,'campaigns',u.tenant,req.body.version,{...payload(c),status:req.body.status});store.audit(u,'État de passation modifié',c.name);res.json(row);
  });
  app.post('/api/clients/:id/sources',async(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager','contributor']);checkAccess(store,u,req.params.id);
    if(!demo)fail('Les imports réels nécessitent un antivirus et une revue sécurité configurés.',503);
    const name=bounded(req.body.name,180).replace(/[<>/\\]/g,'_');const ext=name.split('.').pop().toLowerCase();
    if(!['txt','md','pdf','docx'].includes(ext))fail('Formats acceptés : PDF texte, DOCX, TXT ou Markdown.');
    const buffer=Buffer.from(req.body.base64||'','base64');if(!buffer.length||buffer.length>20*1024*1024)fail('Le fichier est vide ou dépasse 20 Mo.');
    const key=hash(buffer);const existing=store.list('sources',u.tenant).find(s=>s.client===req.params.id&&s.hash===key&&!s.deleted);if(existing)return res.json(existing);
    let text='';
    if(ext==='pdf'){
      if(!buffer.subarray(0,5).toString().startsWith('%PDF-'))fail('Le contenu ne correspond pas à un PDF.');
      const{PDFParse}=await import('pdf-parse');const parser=new PDFParse({data:buffer});try{const r=await parser.getText();if(r.total>200)fail('La limite est de 200 pages.');text=r.text;}finally{await parser.destroy()}
    }else if(ext==='docx'){
      if(buffer.readUInt16LE(0)!==0x4b50)fail('Le contenu ne correspond pas à un DOCX.');
      const mammoth=await import('mammoth');text=(await mammoth.extractRawText({buffer})).value;
    }else{text=buffer.toString('utf8');if(text.includes('\u0000'))fail('Le fichier contient un format binaire non pris en charge.');}
    text=text.trim();if(text.length<20)fail('Aucun texte exploitable. Les documents scannés ne sont pas pris en charge.');if(text.length>500000)fail('Le texte extrait dépasse la limite de cette version.');
    const source=store.put('sources',u.tenant,req.params.id,{name,text,status:'ready',type:ext,authorId:u.id,deleted:false,hash:key,demoUnscanned:true});store.audit(u,'Source importée',name);const{text:_,...safe}=source;res.status(201).json(safe);
  });
  app.get('/api/sources/:id',(req,res)=>{
    const s=checkAccess(store,req.user,req.params.id,'sources');if(s.deleted)fail('Source supprimée.',404);
    if(req.user.role==='reader'&&!store.list('cards',req.user.tenant).some(c=>c.status==='published'&&!c.invalidated&&c.sourceIds?.includes(s.id)))fail('Source non publiée.',404);
    res.json(s);
  });
  app.delete('/api/sources/:id',(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager']);const s=checkAccess(store,u,req.params.id,'sources');
    store.transaction(()=>{store.update(s.id,'sources',u.tenant,s.version,{...payload(s),text:'',deleted:true,status:'deleted'});
      for(const c of store.list('cards',u.tenant).filter(c=>c.sourceIds?.includes(s.id)))store.update(c.id,'cards',u.tenant,c.version,{...payload(c),status:'review',invalidated:true});
      for(const q of store.list('questions',u.tenant).filter(q=>q.citations?.some(c=>c.sourceIds?.includes(s.id))))store.delete(q.id,'questions',u.tenant);
      store.audit(u,'Source supprimée et références invalidées',s.name);
    });res.json({ok:true});
  });
  app.post('/api/clients/:id/generate',(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager','contributor']);checkAccess(store,u,req.params.id);
    const interviews=store.list('interviews',u.tenant).filter(x=>x.client===req.params.id);const sources=store.list('sources',u.tenant).filter(s=>s.client===req.params.id&&!s.deleted&&s.status==='ready');
    let created=[];const existing=new Set(store.list('cards',u.tenant).filter(c=>c.client===req.params.id).map(c=>c.inputHash));
    store.transaction(()=>{
      for(const interview of interviews)for(const block of BLOCKS){const content=interviewText(interview,block.key).trim();if(!content||content.length<30)continue;const inputHash=hash(interview.id+block.key+content);if(existing.has(inputHash))continue;
        const src=store.put('sources',u.tenant,req.params.id,{name:'Entretien · '+block.name,text:content,status:'ready',type:'interview',authorId:interview.authorId,deleted:false,hash:inputHash});
        created.push(store.put('cards',u.tenant,req.params.id,{title:block.name+' du dossier',category:block.key,content,status:'draft',authorId:u.id,author:u.name,sourceIds:[src.id],generated:true,inputHash,engine:'documentary',history:[],invalidated:false}));
      }
      for(const source of sources.filter(s=>!['interview','instruction'].includes(s.type))){const inputHash=hash(source.id+source.hash);if(existing.has(inputHash))continue;created.push(store.put('cards',u.tenant,req.params.id,{title:source.name.replace(/\.[^.]+$/,''),category:'specifics',content:source.text.slice(0,5000),status:'draft',authorId:u.id,author:u.name,sourceIds:[source.id],generated:true,inputHash,engine:'documentary',history:[],invalidated:false}));}
      store.audit(u,'Brouillons structurés',req.params.id,`${created.length} fiche(s) · extraction documentaire`);
    });
    if(!created.length)fail('Aucun nouveau contenu à structurer. Complétez au moins une réponse (30 caractères) ou ajoutez une source.');res.json({cards:created,engine:'documentary'});
  });
  app.patch('/api/cards/:id',(req,res)=>{
    const u=req.user;requireRole(u,['admin','manager','contributor']);const c=checkAccess(store,u,req.params.id,'cards');if(u.role==='contributor'&&c.authorId!==u.id)fail('Seul son auteur peut modifier ce brouillon.',403);
    const row=store.update(c.id,'cards',u.tenant,req.body.version,{...payload(c),title:bounded(req.body.title,180),...cardBody(c,req.body),evidence:[],engine:'human',model:null,status:req.body.status==='review'?'review':'draft',authorId:u.id,author:u.name,validator:null,validatorId:null,publishedAt:null,history:[...(c.history||[]),{version:c.version,title:c.title,content:c.content,richContent:c.richContent??null,status:c.status,date:c.updated}].slice(-20)});store.audit(u,'Fiche modifiée',row.title);res.json(row);
  });
  app.post('/api/clients/:id/questions',(req,res)=>{
    const u=req.user;checkAccess(store,u,req.params.id);const question=bounded(req.body.question,1000);const cards=store.list('cards',u.tenant).filter(c=>c.client===req.params.id&&c.status==='published'&&!c.invalidated);
    const result=answerFromSources(question,cards);for(const cite of result.citations)checkAccess(store,u,cite.cardId,'cards');
    const row=store.put('questions',u.tenant,req.params.id,{question,...result,authorId:u.id});res.json(row);
  });
  app.post('/api/clients/:id/points',(req,res)=>{const u=req.user;checkAccess(store,u,req.params.id);const row=store.put('points',u.tenant,req.params.id,{title:bounded(req.body.title,500),owner:req.body.owner||'À attribuer',status:'open',due:req.body.due||null});store.audit(u,'Complément demandé',row.title);res.status(201).json(row)});
  app.patch('/api/points/:id',(req,res)=>{const u=req.user;requireRole(u,['admin','manager','contributor']);const p=checkAccess(store,u,req.params.id,'points');res.json(store.update(p.id,'points',u.tenant,req.body.version,{...payload(p),status:req.body.status==='closed'?'closed':'open'}))});
  app.post('/api/clients/:id/tasks',(req,res)=>{const u=req.user;checkAccess(store,u,req.params.id);res.status(201).json(store.put('tasks',u.tenant,req.params.id,{title:bounded(req.body.title,300),done:false,ownerId:u.id}))});
  app.patch('/api/tasks/:id',(req,res)=>{const u=req.user;const t=checkAccess(store,u,req.params.id,'tasks');res.json(store.update(t.id,'tasks',u.tenant,req.body.version,{...payload(t),done:!!req.body.done}))});
  app.patch('/api/members/:id',(req,res)=>{
    const u=req.user;requireRole(u,['admin']);const m=store.get(req.params.id,'users');if(!m||m.tenant!==u.tenant)fail('Membre introuvable.',404);if(m.id===u.id)fail('Vous ne pouvez pas retirer votre propre accès.');
    const access=Array.isArray(req.body.access)?req.body.access:m.access;access.forEach(id=>{const c=store.get(id,'clients');if(c?.tenant!==u.tenant)fail('Dossier invalide.')});
    const role=req.body.role??m.role;
    if(m.role==='admin'||!['manager','contributor','reader'].includes(role))fail('Rôle invalide.');
    const row=store.update(m.id,'users',u.tenant,req.body.version,{...payload(m),access,role,active:req.body.active!==false});store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(m.id);store.audit(u,'Accès membre modifié',m.name);res.json(publicUser(row));
  });
  app.post('/api/invitations',(req,res)=>{
    const u=req.user;requireRole(u,['admin']);const email=bounded(req.body.email,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Adresse e-mail invalide.');
    const role=req.body.role;if(!['manager','contributor','reader'].includes(role))fail('Rôle invalide.');
    const token=randomBytes(32).toString('base64url');const i=store.put('invites',u.tenant,null,{email,role,tokenHash:hash(token),expires:new Date(Date.now()+48*3600000).toISOString(),status:'prepared'});
    store.audit(u,'Invitation préparée',email);const{tokenHash,...safe}=i;res.status(201).json({...safe,delivery:'not_sent',message:'Invitation préparée. Envoi et acceptation désactivés dans cette version de démonstration.'});
  });
  app.get('/api/clients/:id/export',async(req,res)=>{
    const u=req.user;const c=checkAccess(store,u,req.params.id);const cards=store.list('cards',u.tenant).filter(x=>x.client===c.id&&x.status==='published'&&!x.invalidated);const tasks=store.list('tasks',u.tenant).filter(x=>x.client===c.id);const points=store.list('points',u.tenant).filter(x=>x.client===c.id);
    const snapshot={product:'Tacivora',demo,exportedAt:new Date().toISOString(),client:c.name,cards:cards.map(({history,inputHash,...safe})=>safe),tasks,points};store.audit(u,'Dossier exporté',c.name);
    const format=req.query.format||'md';res.set('Content-Disposition',`attachment; filename="tacivora-${c.id}.${format==='json'?'json':format==='pdf'?'pdf':'md'}"`);
    if(format==='json')return res.json(snapshot);
    if(format==='pdf'){
      const{default:PDFDocument}=await import('pdfkit');const doc=new PDFDocument({margin:48,size:'A4'});res.type('application/pdf');doc.pipe(res);doc.font('Helvetica-Bold').fontSize(25).text('Tacivora');doc.moveDown().fontSize(18).text(c.name);doc.font('Helvetica').fontSize(10).text('Données de démonstration - fiches publiées uniquement');
      for(const card of cards){doc.moveDown().font('Helvetica-Bold').fontSize(13).text(card.title);doc.font('Helvetica').fontSize(10).text(card.content);doc.moveDown(0.5).fontSize(8).text(`Version ${card.version} - Validation : ${card.validator||'non renseignée'}`)}doc.end();return;
    }
    const markdown=`# ${c.name}\n\nTacivora · Export ${snapshot.exportedAt}\n\n${cards.map(x=>`## ${x.title}\n\n${x.content}\n\nValidée par ${x.validator} · version ${x.version}\n\nSources : ${(x.sourceIds||[]).join(', ')}`).join('\n\n')}\n\n## Checklist\n\n${tasks.map(t=>`- [${t.done?'x':' '}] ${t.title}`).join('\n')}\n\n## Points ouverts\n\n${points.filter(p=>p.status==='open').map(p=>'- '+p.title).join('\n')}`;res.type('text/markdown').send(markdown);
  });
  app.use('/api',(req,res)=>res.status(404).json({error:'Route introuvable.'}));
  app.use(express.static(staticDir,{index:false,maxAge:0}));
  app.get('/{*path}',(req,res)=>res.sendFile(resolve(staticDir,'index.html')));
  app.use((err,req,res,next)=>{if(res.headersSent)return next(err);res.status(err.status||500).json({error:err.status?err.message:'Une erreur est survenue. Votre contenu reste enregistré ; réessayez.'})});
  return app;
}
