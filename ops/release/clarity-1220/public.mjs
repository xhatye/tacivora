import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [src,out,image]=process.argv.slice(2)
const read=f=>fs.readFileSync(join(src,f),'utf8')
const write=(f,s)=>fs.writeFileSync(join(out,f),s)
const local=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'')
const disclaimer='Sur les dossiers réels, le cabinet doit accepter les conditions de traitement et activer les outils. Un responsable autorise ensuite chaque source et déclenche les imports.'
function copy(s){
 return s.replace(/IA et connecteurs en pr(?:é|\\xE9)paration pour une ouverture g[^<]*?pour votre cabinet\./g,disclaimer)
 .replace(/IA et connecteurs en pr(?:é|\\xE9)paration/g,'Sources du dossier')
 .replaceAll('Sans compte pour la démo · données fictives uniquement','Sans inscription · Sans carte bancaire')
 .replaceAll('Exemple fictif','Exemple')
}
fs.copyFileSync(image,join(out,'product/accueil-clair.png'))
for(const f of ['business-conversion.js','business-audit-d1815f3b0a.js'])write(f==='business-conversion.js'?'business-clarity.js':'business-sources.js',copy(read(f)))
for(const f of ['pilote.html','securite.html','ressources/ia-et-relecture-en-cabinet.html','index.html']){
 let h=copy(read(f)).replaceAll('business-conversion.js','business-clarity.js').replaceAll('business-audit-d1815f3b0a.js','business-sources.js')
 if(f==='index.html')h=h.replaceAll('Dossier Atelier Lumière et brief de reprise sur ordinateur','Accueil du cabinet en thème clair sur ordinateur')
  .replace('/connectors-1218.js','/sources-1220.js').replace('/conversion.js','/conversion-1220.js')
  .replace('/landing-start.js?v=20261217-r7','/landing-start.js?v=1220')
  .replace('</head>','<link rel="stylesheet" href="/clarity.css"><link rel="preload" as="image" href="/product/accueil-clair.png"></head>')
 assert.ok(!h.includes('IA et connecteurs en préparation'))
 write(f,h)
}
write('sources-1220.js',local('sources.js'))
write('clarity.css',local('clarity.css'))
write('landing-start.js',read('landing-start.js').replace('<p>Dossier fictif</p>','')
 .replace(/Sur le dossier fictif Atelier Lumière,[^<]+/,'Julie doit encore envoyer deux pièces. Retrouvez la consigne de collecte et prenez le relais sur la prochaine relance.'))
write('landing-tour.js',read('landing-tour.js')
 .replace('IA & connecteurs','Recherche IA').replace('Aperçu des connecteurs','Recherche dans le dossier')
 .replace('Des connecteurs en préparation.','Quelle pièce manque encore ?')
 .replace(/SharePoint, OneDrive, Pennylane, Gmail : voici[^']+/,'Interrogez les documents du dossier. Ouvrez la source citée pour vérifier la réponse avant de relancer le client.')
 .replace(/Dans cet exemple, l’assistant[^']+/,'Demandez une synthèse des pièces à réunir ou un projet de relance. Vous gardez la main sur ce qui est enregistré.')
 .replace('À quoi servent les connecteurs ?','Comment vérifier une réponse ?')
 .replace(/Ils permettraient de retrouver[^']+/,'Ouvrez les sources de la réponse et comparez le passage cité à la consigne validée dans le dossier.')
 .replace(/<div class="lt-ai-chat"[\s\S]*?(?='?\x60;[\r\n]+\})/,
 '<div class="lt-ai-chat reading"><header><img src="/brand/tacivora-symbol.svg" width="21" height="21" alt="">Atelier Lumière</header><p>Il manque la facture AL-042 et le justificatif de l’avoir AL-017. Julie transmet les pièces le vendredi.</p><small>Source · Relance des pièces</small></div>'))
const conversion=read('conversion.js')
 .replace('Combien de temps pourriez-vous gagner&nbsp;?','Que vaut le temps gagné sur vos reprises&nbsp;?')
 .replace('Estimez le temps passé à chercher les consignes et les pièces lors des reprises. Ajustez les hypothèses à votre pratique.','Indiquez le temps consacré à retrouver les pièces et les consignes, puis la part que vous pensez pouvoir éviter.')
 .replace('Simulation annuelle, sans garantie de gain. Le temps libéré est valorisé au coût horaire indiqué.','Estimation selon vos hypothèses. Le temps libéré ne représente pas une économie de trésorerie garantie.')
 .replace(/result.innerHTML=.*\r?\n\s*'.*Solde estimé.*'/,
 "result.innerHTML='<strong>'+euros(value)+'</strong>de temps valorisé par an'+\n"+
 "       '<span>Temps libéré <b>'+hours.toLocaleString('fr-FR',{maximumFractionDigits:1})+' h</b></span><span>Abonnement HT <b>− '+euros(cost)+'</b></span><span>Solde estimé <b>'+euros(value-cost)+'</b></span>'")
 .replace('de temps valorisé par an','de temps libéré par an')
 .replace('Les connecteurs sont en préparation et leur activation doit être confirmée pour votre cabinet.','Vous pouvez aussi importer des documents ou choisir une source dans le dossier client.')
 .replace('La démo utilise des données fictives.','')
 .replace("find('.pv-final h2').textContent=", "find('.pv-final > p').textContent='Sans inscription · Sans carte bancaire'\n   find('.pv-final h2').textContent=")
assert.ok(conversion.includes('Temps libéré'))
write('conversion-1220.js',conversion)
