import fs from 'node:fs'
import {join} from 'node:path'
const [source,dest]=process.argv.slice(2)
function edit(name,...changes){
 let s=fs.readFileSync(join(source,name),'utf8').replace(/\r\n/g,'\n')
 for(const [old,next] of changes){
  const n=s.replace(old,next)
  if(n===s)throw Error('Missing pattern '+name+' '+old)
  s=n
 }
 fs.writeFileSync(join(dest,name),s)
}
edit('WorkbenchHome.tsx',[/<header><button onClick=\{\(\)=>navigate\('(?:clients|knowledge)'\)\}>(?:Tous les dossiers|Bibliothèque)<\/button><\/header>/g,''],['Travail à suivre','À suivre'])
edit('CampaignWorkspace.tsx',["<span>sur {all.length} accessible{all.length>1?'s':''}</span>","{rows.length<all.length&&<span>sur {all.length}</span>}"])
edit('DossierAssistant.tsx',['import {ArrowUpRight,','import {Maximize,ArrowUpRight,'],['<ArrowUpRight size={17} aria-hidden="true"/>','<Maximize size={18} aria-hidden="true"/>'],[/^ *[^\n]*<p className="answer-limit-note">Réponse générée par l’IA<\/p>\}?\n/gm,''],[/^ *\{data.demo&&<p className="sourced-search-note">Utilisez uniquement des données fictives dans cet espace.<\/p>\}\n/m,''])
edit('ClientDossier.tsx',[/data.demo===true \? <span className="dossier-brief-label">Démo publique · données fictives<\/span>\s*: client\.dataScope/,'!data.demo && client.dataScope'])
for(const name of ['App.tsx','CloudSettings.tsx']){
 const changes=[
  [/<Heading eyebrow="GESTION [^"]+" title="Paramètres du cabinet" description="[^"]+"\/>/,'<Heading eyebrow="" title="Paramètres du cabinet"/>'],
  ["{tab==='general'&&<><CabinetIdentity data={data} mutate={mutate}/><ModelSettings data={data} mutate={mutate} go={setTab}/></>}","{tab==='general'&&<CabinetIdentity data={data} mutate={mutate}/>}"],
  ["{tab==='usage'&&<AiUsage data={data}/>}","{tab==='usage'&&<ModelSettings data={data} mutate={mutate} go={setTab}/>}"],
  ["import AiUsage from './AiUsage';",""]
 ]
 if(name==='App.tsx')changes.push([/<footer className="workspace-footer">.*?<\/footer>/,'{state.demoTemporary&&<footer className="workspace-footer"><span><LockKeyhole size={12}/>Changements perdus au rechargement</span></footer>}'])
 edit(name,...changes)
}
edit('ModelSettings.tsx',["['Fournisseurs','Limites']","['Fournisseurs','Utilisation et limites']"])
edit('DossierConnections.tsx',['Les exemples ajoutés ici sont fictifs. Aucun compte externe n’est connecté.','Essayez un import sans connecter de compte.'],["mode==='demo'?'Exemple fictif'","mode==='demo'?connectors.find(item=>item.id===id)?.description"],['  const action=mode===',"  if(mode==='unavailable')return null;\n  const action=mode==="],['  <p>Pour les comptes indisponibles ici, téléchargez les fichiers depuis votre outil et utilisez « Importer des documents ».</p>', '  <p>Pour une autre source, utilisez « Importer des documents ».</p>'])
edit('chat-connectors.ts',['Exports de suivi et documents du dossier comptable','Factures fournisseurs de la société sélectionnée'],['Texte d’un message que vous choisissez','E-mails du libellé sélectionné'],['Le suivi fictif du dossier','Le suivi du dossier'],['Objet : pièces de juin. Le client annonce un envoi des justificatifs le 24 juin.','Objet : pièces du mois. Le client annonce un envoi des justificatifs vendredi.'])
edit('demo.ts',["import seed from './demo-seed.json';","import seed from './demo-seed.json';\nimport {refreshExamples} from './refresh-examples';"],['function database():Database','function storedDatabase():Database'],['let db=database();',"function database():Database{return refreshExamples(storedDatabase(),seed,demoReferenceDocuments)}\nlet db=database();"],['const fixture=withVatExample(initial(),false);','const fixture=refreshExamples(withVatExample(initial(),false),seed,[]);'],[/Période en cours \(exemple\)/g,'Mois en cours'],['Période suivante (exemple)','Mois suivant'])
