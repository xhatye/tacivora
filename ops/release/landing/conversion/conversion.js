(()=>{
 const calendar='__BOOKING__'
 const demo='/demo/?parcours=tva'
 const price={cabinet:1490,equipe:2990}
 const euros=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})
 const section=(id,html)=>{
   const el=document.createElement('section')
   el.id=id
   el.className='cv-band'
   el.innerHTML=html
   el.setAttribute('aria-labelledby',id+'-titre')
   return el
 }
 function calculator(){
   const el=section('estimation',`
    <div><small>Votre cabinet</small><h2 id="estimation-titre">Combien de temps pourriez-vous gagner&nbsp;?</h2>
    <p>Estimez le temps passé à chercher les consignes et les pièces lors des reprises. Ajustez les hypothèses à votre pratique.</p>
    <div class="cv-fields">
     <label>Dossiers repris par an<input type="number" min="0" max="100000" value="150"></label>
     <label>Minutes par dossier<input type="number" min="0" max="1440" value="60"></label>
     <label>Coût horaire (€)<input type="number" min="0" step="any" max="10000" value="45"></label>
     <label>Temps évité (%)<input type="number" min="0" max="100" value="40"></label>
    </div></div>
    <div class="cv-result">
      <label>Abonnement annuel<select><option value="cabinet">Cabinet · 1 490 € HT</option><option value="equipe">Équipe · 2 990 € HT</option></select></label>
      <output aria-live="polite"></output>
      <p>Simulation annuelle, sans garantie de gain. Le temps libéré est valorisé au coût horaire indiqué.</p>
    </div>`)
   const inputs=[...el.querySelectorAll('input')]
   const result=el.querySelector('output')
   function compute(){
     if(inputs.some(e=>!e.value||!e.validity.valid)){
       result.textContent='Vérifiez les valeurs indiquées. Le pourcentage doit être compris entre 0 et 100.'
       return
     }
     const [count,mins,rate,part]=inputs.map(i=>i.valueAsNumber)
     const hours=count*mins*part/6000
     const value=hours*rate
     const cost=price[el.querySelector('select').value]
     result.innerHTML='<strong>'+hours.toLocaleString('fr-FR',{maximumFractionDigits:1})+' h</strong>libérées par an'+
       '<span>Valeur du temps <b>'+euros(value)+'</b></span><span>Abonnement HT <b>− '+euros(cost)+'</b></span><span>Solde estimé <b>'+euros(value-cost)+'</b></span>'
   }
   el.addEventListener('input',compute)
   compute()
   return el
 }
 const safety=()=>section('protections',`
   <div><small>Confidentialité</small><h2 id="protections-titre">Vous décidez qui accède à chaque dossier.</h2>
   <a href="/securite">Voir les mesures de sécurité →</a></div>
   <dl><dt>Accès par dossier</dt><dd>Le serveur vérifie le cabinet, le rôle et les droits du membre à chaque demande.</dd>
   <dt>Relecture par un autre membre</dt><dd>Une autre personne habilitée valide la fiche. La version et ses sources restent consultables.</dd>
   <dt>Sauvegarde et export</dt><dd>Une sauvegarde privée et chiffrée est planifiée chaque jour. L’administrateur peut exporter les données du cabinet.</dd></dl>`)
 const faq=()=>section('questions',`
   <div><small>Avant de commencer</small><h2 id="questions-titre">Questions fréquentes</h2><a href="/faq">Toutes les réponses →</a></div>
   <div>
   <details><summary>Que puis-je tester sans créer de compte ?</summary><p>Sur le dossier Atelier Lumière, retrouvez les pièces manquantes, vérifiez la consigne et confirmez la prise en charge. La démo utilise des données fictives.</p></details>
   <details><summary>Comment essayer avec mes collaborateurs ?</summary><p>Sur demande, testez une passation et jusqu’à trois dossiers fictifs pendant 14 jours, puis faites le bilan avec votre équipe. <a href="/pilote#preparer">Préparer l’essai</a></p></details>
   <details><summary>Puis-je utiliser un dossier client réel ?</summary><p>Le pilote accompagné porte sur un à trois dossiers réels pendant 30 jours. Tacivora confirme le périmètre et la mise en service avec votre cabinet après accord sur le traitement des données.</p></details>
   <details><summary>Dois-je connecter ma messagerie ?</summary><p>Non. Vous pouvez commencer par l’entretien guidé. Les connecteurs sont en préparation et leur activation doit être confirmée pour votre cabinet.</p></details>
   </div>`)
 function mount(){
   const home=document.querySelector('.pv-home.hi-refined')
   const find=s=>home?.querySelector(s)
   const start=find('#premier-dossier'),tour=find('#parcours-anime'),suite=find('.product-suite'),offer=find('#essai-en-equipe'),end=find('.lt-footer-frame')
   if(!start||!tour||!suite||!offer||!end||!find('.tc-copy')||!find('#produit'))return
   observer.disconnect()
   // Keep the legacy product anchor and its deep links above the matrix.
   find('#fonctionnement').after(calculator(),start,suite,tour)
   offer.before(safety())
   end.before(faq())
   const copy=find('.pv-offer-copy')
   copy.querySelector('h2').textContent='Choisissez la formule de votre cabinet.'
   const note=copy.querySelector(':scope > p:not(.pv-offer-pricing)')
   if(note)note.textContent='Les deux formules incluent les passations illimitées.'
   copy.querySelector('.pv-offer-pricing').insertAdjacentHTML('beforebegin',`
    <div class="cv-plans">
     <a href="/inscription/?retour=offre-cabinet"><span>Cabinet <b>149 € HT / mois</b></span>5 utilisateurs · 150 dossiers<br>1 490 € HT / an</a>
     <a href="/inscription/?retour=offre-equipe"><span>Équipe <b>299 € HT / mois</b></span>15 utilisateurs · 500 dossiers<br>2 990 € HT / an</a>
    </div>`)
   const info=copy.querySelector('.pv-offer-pricing')
   info.textContent='Deux mois offerts avec l’abonnement annuel. Groupe sur devis.'
   info.after(copy.querySelector('a.pv-btn'))
   find('.pv-final h2').textContent='Prêt à reprendre un premier dossier ?'
   find('.pv-final .pv-white').textContent='Essayer gratuitement · 90 s'
   for(const a of home.querySelectorAll('a[href="/demo"],a.lr-cta')) {
     if(!a.closest('footer,.lt-footer-brand-panel'))a.href=demo
   }
   for(const a of home.querySelectorAll('.pv-hero-guide,.pv-offer-copy a.pv-btn,.pv-final a.pv-glass')){
     a.setAttribute('data-business-booking','')
     a.href=calendar||'/pilote#preparer'
     a.textContent=calendar?'Réserver une démo · 20 min':'Demander une démonstration'
   }
   document.dispatchEvent(new Event('tacivora:business-page'))
   if(['#produit','#premier-dossier','#estimation','#questions','#protections','#essai-en-equipe'].includes(location.hash))requestAnimationFrame(()=>find(location.hash)?.scrollIntoView({behavior:'instant'}))
 }
 const observer=new MutationObserver(mount)
 observer.observe(document.getElementById('root'),{subtree:true,childList:true})
 mount()
})()
