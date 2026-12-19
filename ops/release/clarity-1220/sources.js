const sources=[
 ['SharePoint','sharepoint.svg','Procédure de collecte','Consignes / Collecte mensuelle','Chaque vendredi, comparer les pièces reçues à la liste des justificatifs attendus.','Choisir une bibliothèque et un dossier Microsoft 365.'],
 ['OneDrive','onedrive.svg','Suivi des règlements','Atelier Lumière / Rapprochement','La facture AL-042 manque au rapprochement du deuxième envoi.','Sélectionner le dossier OneDrive à consulter.'],
 ['Pennylane','pennylane.png','Facture fournisseur AL-042','Achats / Factures fournisseurs','Atelier du Parc · 480,00 € · En attente de règlement','Vérifier la société avec une clé API de lecture des factures fournisseurs.'],
 ['Gmail','gmail.svg','Deuxième envoi de justificatifs','Julie Martin · Pièces à recevoir','« Je vous envoie la facture vendredi. Je vérifie encore le justificatif de l’avoir. »','Choisir le libellé Gmail réservé au dossier.'],
 ['Google Drive','googledrive.png','Compte rendu de la revue','Atelier Lumière / Revue mensuelle','Le contrôle des règlements est terminé. Thomas reprend les justificatifs en attente.','Choisir le dossier Google Drive à consulter.'],
 ['Outlook','outlook.svg','Confirmation du rendez-vous','Thomas Bernard · Suivi client','« Je reprends le dossier lundi. Je ferai le point avec Julie sur les deux pièces. »','Choisir le dossier de messagerie Outlook à consulter.']
]
function enhance(){
 const section=document.querySelector('[data-audit-tools]')
 if(!section||section.querySelector('.tc-copy'))return
 section.setAttribute('aria-labelledby','tc-title')
 section.innerHTML=`
 <div class="tc-copy">
  <span>Connecteurs</span>
  <h2 id="tc-title">Les pièces du dossier, au même endroit.</h2>
  <p>Choisissez le dossier, le libellé ou la société à consulter. Lancez l’import quand vous en avez besoin. Les originaux restent intacts.</p>
  <p>Un responsable autorise chaque connexion. Sur les dossiers réels, le cabinet doit d’abord activer cette option.</p>
  <a href="/ressources/ia-et-relecture-en-cabinet">Accès et relecture</a>
 </div>
 <div class="source-preview">
  <div class="source-picker" role="group" aria-label="Exemples par source">${sources.map(([name,logo])=>`<button type="button" aria-controls="tc-example"><img src="/connectors/${logo}" width="20" height="20" alt="">${name}</button>`).join('')}</div>
  <div id="tc-example" aria-live="polite" aria-atomic="true"></div>
 </div>`
 const buttons=section.querySelectorAll('button')
 const preview=section.querySelector('#tc-example')
 function show(index){
  const [,logo,title,origin,excerpt,setup]=sources[index]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  preview.innerHTML=`<article><header><img src="/connectors/${logo}" width="25" height="25" alt=""><div><strong>${title}</strong><small>${origin}</small></div></header><p>${excerpt}</p><footer>${setup}</footer></article>`
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i))
 show(0)
}
const root=document.getElementById('root')
new MutationObserver(enhance).observe(root,{childList:true,subtree:true})
enhance()
