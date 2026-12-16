import {PUBLIC_CONTACT} from './public-information';
import {offers,offerSignupPath} from './commercial-offers';

const euros=(amount:number)=>new Intl.NumberFormat('fr-FR').format(amount/100)+' €';
const contact=(offer:string)=>'mailto:'+PUBLIC_CONTACT+'?subject='+encodeURIComponent('Tacivora — '+offer);

export default function AuditPricingOffers({annual=false}:{annual?:boolean}){
 return <section id="offres" className="audit-pricing" data-audit-pricing aria-label="Offres Tacivora">
  {offers.map(offer=><article className={'audit-rate audit-rate-'+offer.id} key={offer.id}>
   <h2>{offer.title}</h2>
   <p className="audit-rate-price"><strong>{euros(offer.price*100)}</strong> <span>HT / mois</span></p>
   {annual&&<p className="audit-rate-note">{euros(offer.annual)} HT / an · deux mois offerts</p>}
   <ul className="audit-rate-limits">
    <li>{offer.users} utilisateurs</li>
    <li>{offer.clients} dossiers clients</li>
    <li>Passations illimitées</li>
   </ul>
   <a className="audit-rate-action" href={offerSignupPath(offer.id)}>Choisir {offer.title}</a>
  </article>)}
  <article className="audit-rate audit-rate-group">
   <div><h2>Groupe</h2><p className="audit-rate-price"><strong>Sur devis</strong></p><p>Pour plusieurs cabinets ou l’intégration d’un portefeuille après un rapprochement.</p></div>
   <a className="audit-rate-action" href={contact('Groupe')}>Présenter votre projet</a>
  </article>
 </section>
}
