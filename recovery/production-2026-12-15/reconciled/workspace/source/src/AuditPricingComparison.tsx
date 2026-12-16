import {offers} from './commercial-offers';

const included = [
  'Entretiens guidés et documents sources',
  'Fiches de consignes avec relecture',
  'Recherche dans les fiches validées',
  'Checklist et questions de reprise',
  'Modèle et suivi de reprise TVA',
  'Droits d’accès par dossier',
  'Export des données du cabinet',
];

export default function AuditPricingComparison({annual=false}:{annual?:boolean}){
 return <section id="comparer" className="pricing-comparison audit-pricing-comparison" data-audit-comparison aria-labelledby="audit-pricing-comparison-title">
  <h2 id="audit-pricing-comparison-title">Comparer Cabinet et Équipe</h2>
  <div className="pricing-table-frame">
   <table className="pricing-table">
    <thead><tr><th scope="col">Par cabinet</th>{offers.map(offer=><th scope="col" key={offer.id}>{offer.title}<small>{offer.price} € HT / mois</small></th>)}</tr></thead>
    <tbody>
     <tr><th scope="row">Utilisateurs actifs</th>{offers.map(offer=><td key={offer.id}>{offer.users}</td>)}</tr>
     <tr><th scope="row">Dossiers actifs</th>{offers.map(offer=><td key={offer.id}>{offer.clients}</td>)}</tr>
     <tr><th scope="row">Passations</th>{offers.map(offer=><td key={offer.id}>Illimitées</td>)}</tr>
     {annual&&<tr><th scope="row">Abonnement annuel</th>{offers.map(offer=><td key={offer.id}>{new Intl.NumberFormat('fr-FR').format(offer.annual/100)} € HT</td>)}</tr>}
     {included.map(feature=><tr key={feature}><th scope="row">{feature}</th>{offers.map(offer=><td key={offer.id}>Inclus</td>)}</tr>)}
    </tbody>
   </table>
  </div>
 </section>
}
