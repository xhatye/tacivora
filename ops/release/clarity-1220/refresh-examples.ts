type Row=Record<string,any>
type Demo=Record<string,Row[]>
// Additional documents stay local. The remote demo assistant uses a separate approved catalog.
const examples=[
 ['jardin','Livraisons de la semaine','Comparer les bons BL-84 et BL-86 au relevé de la pépinière. Le transport du second envoi est déjà inclus. Amandine dépose les bons signés dans le portail chaque mardi.','Rapprocher les deux bons de livraison'],
 ['nova','Abonnements annuels','La facture NC-512 couvre douze mois pour 2 400 €. Le fournisseur a transmis un avoir de 200 €. Conserver les deux pièces ensemble et demander à Léa de vérifier la période couverte.','Rattacher l’avoir à la facture NC-512'],
 ['studio','Acompte du projet Horizon','La situation H-03 mentionne un acompte de 1 800 €. La version signée est dans Projets / Horizon. Vérifier le montant avec Camille avant la revue.','Comparer la situation H-03 au devis signé'],
 ['maison','Relevé de caisse du week-end','Le lot CB-19 regroupe les paiements du samedi et du dimanche. Le rapport du terminal et le journal de caisse sont déposés séparément le lundi.','Comparer le lot CB-19 au rapport du terminal'],
 ['atelier','Bordereau de transmission','Julie a remis les bons de livraison du premier envoi. La facture AL-042 et la pièce liée à l’avoir AL-017 sont attendues dans le deuxième envoi.',''],
 ['nova','Extrait de la revue des achats','Le doublon signalé sur NC-514 provient de deux dépôts du même PDF. Garder la référence du premier dépôt dans le tableau de suivi.',''],
 ['jardin','Inventaire des plants','Les plants de la serre B sont comptés sur un relevé distinct. Le responsable de serre envoie sa feuille signée le dernier vendredi du mois.',''],
 ['maison','Correspondance des points de vente','Les ventes du kiosque sont repérées par le préfixe K. Ne pas les rapprocher des encaissements de la boutique principale. Le responsable de site précise le canal des remboursements.','']
]
export function refreshExamples(db:Demo,seed:Demo,refs:Row[],now=new Date()):Demo{
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(now)
 const when=(n:number)=>new Date(Date.parse(day+'T10:00:00Z')+n*86400000).toISOString()
 const date=(n:number)=>when(n).slice(0,10)
 const unchanged=(r:Row)=>r.tenant==='demo-conseil'&&r.version===1&&!r.deleted
 for(const kind of ['clients','campaigns','cards','tasks','points','sources','interviews','audit']){
  const catalog=kind==='sources'?[...seed.sources,...refs]:seed[kind]
  for(const row of db[kind]??[]){
   if(!unchanged(row))continue
   const index=catalog.findIndex(s=>s.id===row.id)
   if(index<0)continue
   row.created=when(-13-index%5)
   row.updated=when(-1-index%7)
   if(kind==='campaigns')row.due=date(row.id==='campaign-main'?15:-3)
   if(kind==='points'&&row.status==='open')row.due=date([2,5,8][index]??10)
   if(kind==='cards'){
    if(row.publishedAt)row.publishedAt=row.updated
    if(row.reviewDue)row.reviewDue=date(35+index*3)
   }
  }
 }
 for(const plan of db['handover-plans']??[]){
  if(!unchanged(plan)||plan.campaignId!=='campaign-main'||!plan.vat||plan.vat.completed)continue
  if(!['demo-vat-atelier','demo-vat-client-studio','demo-vat-client-maison'].includes(plan.id))continue
  plan.created=when(-5);plan.updated=when(-1)
  if(plan.vat.deadline)plan.due=plan.vat.deadline=date(plan.id==='demo-vat-atelier'?4:12)
  if(plan.vat.lastCheckDate)plan.vat.lastCheckDate=date(-1)
  plan.vat.period=plan.id==='demo-vat-client-studio'?'Mois suivant':'Mois en cours'
 }
 if(!refs.length)return db
 const updates=db['seed-updates']??=[]
 const installed=updates.some(r=>r.id==='portfolio-docs-v2')
 examples.forEach(([slug,title,text,task],index)=>{
  const client='client-'+slug, record=db.clients.find(r=>r.id===client&&r.tenant==='demo-conseil')
  if(!record)return
  const base={tenant:'demo-conseil',client,version:1}
  const id='portfolio-doc-'+index
  if(!installed&&!db.sources.some(s=>s.id===id))db.sources.push({...base,id,name:record.name+' — '+title,text,type:'txt',status:'ready',hash:id,deleted:false,authorId:'user-lea'})
  if(!installed&&task&&!db.tasks.some(t=>t.id===id))db.tasks.push({...base,id,title:task,done:false,ownerId:'user-lea'})
  for(const rows of [db.tasks,db.sources]){
   const r=rows.find(item=>item.id===id)
   if(r&&unchanged(r))r.created=r.updated=when(-1-index%5)
  }
 })
 if(!installed)updates.push({id:'portfolio-docs-v2'})
 return db
}
