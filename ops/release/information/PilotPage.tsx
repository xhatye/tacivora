import {PUBLIC_SUPPORT_EMAIL,publicCapabilities} from '../../../shared/public-capabilities.mjs';

export function BusinessIntake({kind='pilot'}:{kind?:'pilot'|'checklist'}){
 return <><form className="pw-pilot-form" data-business-intake={kind}>
  {kind==='pilot'&&<>
    <label className="pw-field">Nom du cabinet<input name="firm" required maxLength={120} autoComplete="organization"/></label>
    <div className="pw-form-row">
      <label className="pw-field">Votre situation<select name="situation" defaultValue="departure">
        <option value="departure">Départ ou changement de portefeuille</option><option value="absence">Absence ou remplacement</option>
        <option value="vat">Reprise TVA</option><option value="merger">Rapprochement de cabinets</option><option value="einvoice">Facturation électronique</option><option value="discovery">Découverte</option>
      </select></label>
      <label className="pw-field">Taille de l’équipe<select name="size" defaultValue="5-15">
        <option value="1-4">1 à 4 personnes</option><option value="5-15">5 à 15 personnes</option><option value="16-30">16 à 30 personnes</option><option value="30+">Plus de 30 personnes</option>
      </select></label>
    </div>
    <div className="pw-form-row">
      <label className="pw-field">Échéance<select name="timing"><option value="30-days">Dans les 30 jours</option><option value="3-months">Dans les 3 mois</option><option value="later">Plus tard ou à préciser</option></select></label>
      <label className="pw-field">Type d’essai<select name="requested"><option value="fictitious">Essai en équipe</option><option value="real">Pilote réel accompagné</option></select></label>
    </div>
  </>}
  <label className="pw-field">E-mail professionnel<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
  <div hidden><label>Site web<input name="trap" tabIndex={-1} autoComplete="off"/></label></div>
  <p>{kind==='pilot'?'Les informations servent à répondre à votre demande.':'Votre adresse sert à enregistrer la demande de téléchargement.'} <a href="/confidentialite">Confidentialité</a></p>
  <button type="submit" className="pv-btn pv-dark" disabled>{kind==='pilot'?'Envoyer ma demande':'Télécharger la checklist'}</button>
  <p data-business-status role="status" aria-live="polite" hidden></p>
  {kind==='checklist'&&<a data-business-download hidden href="/modeles/checklist-passation.csv" download>Télécharger le CSV</a>}
 </form><p data-business-contact={kind} hidden>
  {kind==='pilot'?'Pour préparer votre essai, écrivez à ':'Pour recevoir la checklist, écrivez à '}
  <a href={'mailto:'+PUBLIC_SUPPORT_EMAIL+'?subject='+encodeURIComponent(kind==='pilot'?'Tacivora — demande de pilote':'Tacivora — checklist de passation')}>{PUBLIC_SUPPORT_EMAIL}</a>.
 </p></>
}

export default function PilotPage(){
 return <main className="pw-page pw-pilot" data-business-page>
  <header className="pw-intro pv-container">
   <div><h1>Préparez votre première passation.</h1><p>En 20 minutes, présentez votre situation et découvrez comment documenter, faire relire et reprendre un dossier ou un portefeuille TVA.</p>
    <div className="pw-actions"><a className="pv-btn pv-dark" data-business-booking href="#preparer">Demander un échange de 20 min</a><a href="/demo/" className="pv-text-link">Voir la démo sans compte</a></div>
   </div>
   <aside className="pw-pilot-score"><h2>Essai en équipe</h2><p>En 14 jours, testez une passation et jusqu’à trois dossiers fictifs, puis faites le bilan avec votre équipe.</p></aside>
  </header>
  <section className="pv-container pw-pilot-method">
   <h2>Pilote réel accompagné</h2><p>Candidatez pour évaluer un périmètre de un à trois dossiers réels sur 30 jours. L’accord de traitement est accepté avant tout paiement et Tacivora confirme la mise en service avec votre cabinet.</p>
   <p>{publicCapabilities.tools}</p>
  </section>
  <section className="pw-pilot-prepare pv-container" id="preparer">
   <div><h2>Parlons de votre passation.</h2><p>Choisissez votre situation et le type d’essai souhaité.</p><a href="/tarifs">Comparer les offres</a></div>
   <BusinessIntake/>
  </section>
 </main>
}
