import {ArrowDown,ArrowRight,Check,FolderOpen,LockKeyhole,Plus,Users} from 'lucide-react';
import {offers,offerPath} from './commercial-offers';
import {VAT_NOTICE} from './commercial-information';
import './pricing-page.css';

const features = [
  'Entretiens guidés et documents sources',
  'Fiches de consignes avec relecture',
  'Recherche dans les fiches validées',
  'Checklist et questions de reprise',
  'Modèle et suivi de reprise TVA',
];

export default function PricingPage() {
  return <main className="ac-public pricing-page">
    <header className="pricing-intro">
      <h1>Tarifs de Tacivora</h1>
      <p>Abonnements mensuels pour les cabinets comptables.</p>
    </header>

    <section id="offres" className="pricing-offers" aria-label="Abonnements">
      {offers.map(offer => {
        const team = offer.id === 'equipe';
        const Icon = team ? Users : FolderOpen;
        return <article className={'pricing-offer'+(team?' pricing-offer-team':'')} key={offer.id}>
          <div className="pricing-offer-name"><span><Icon size={18} aria-hidden="true"/></span><h2>{offer.title}</h2></div>
          <p className="pricing-description">{offer.description}</p>
          <p className="pricing-amount"><strong>{offer.price} €</strong><span>/ mois</span></p>
          <a className="button pricing-choose" aria-label={'Choisir '+offer.title} href={offerPath(offer.id)}><span>Choisir<span className="pricing-choose-name"> {offer.title}</span></span><ArrowRight size={15} aria-hidden="true"/></a>
          <ul className="pricing-limits">
            <li><Check size={15} aria-hidden="true"/><span><b>{offer.users}</b> utilisateurs actifs</span></li>
            <li><Check size={15} aria-hidden="true"/><span><b>{offer.clients}</b> dossiers actifs</span></li>
            <li><Check size={15} aria-hidden="true"/><span><b>{offer.campaigns}</b> {team?'passations actives':'passation active'}</span></li>
          </ul>
        </article>;
      })}
    </section>

    <div className="pricing-after-offers">
      <p><LockKeyhole size={14} aria-hidden="true"/> Paiement sécurisé par Stripe · Résiliable en fin de période</p>
      <a href="/demo">Essayer la démo sans compte <ArrowRight size={15} aria-hidden="true"/></a>
      <a href="#comparer">Comparer les offres <ArrowDown size={15} aria-hidden="true"/></a>
    </div>

    <section id="comparer" className="pricing-comparison" aria-labelledby="pricing-comparison-title">
      <h2 id="pricing-comparison-title">Comparer les offres</h2>
      <div className="pricing-table-frame">
        <table className="pricing-table">
          <thead><tr><th scope="col">Par cabinet</th>{offers.map(offer=><th scope="col" key={offer.id}>{offer.title}<small>{offer.price} € / mois</small></th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Utilisateurs actifs</th>{offers.map(offer=><td key={offer.id}>{offer.users}</td>)}</tr>
            <tr><th scope="row">Dossiers actifs</th>{offers.map(offer=><td key={offer.id}>{offer.clients}</td>)}</tr>
            <tr><th scope="row">Passations actives</th>{offers.map(offer=><td key={offer.id}>{offer.campaigns}</td>)}</tr>
            {features.map(feature=><tr key={feature}><th scope="row">{feature==='Modèle et suivi de reprise TVA'?<a href="/#reprise-tva">{feature}</a>:feature}</th>{offers.map(offer=><td key={offer.id}><Check size={17} aria-hidden="true"/><span className="sr-only">Inclus</span></td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </section>

    <section className="pricing-faq" id="faq-tarifs" aria-labelledby="pricing-faq-title">
      <div><h2 id="pricing-faq-title">Questions fréquentes</h2><a href="/contact">Nous contacter <ArrowRight size={15} aria-hidden="true"/></a></div>
      <div className="pricing-questions">
        <details><summary>Quand serai-je débité ? <Plus size={18} aria-hidden="true"/></summary><p>Le premier mois est réglé sur Stripe lors de la souscription. L’abonnement se renouvelle ensuite chaque mois.</p></details>
        <details><summary>Le tarif est-il par utilisateur ? <Plus size={18} aria-hidden="true"/></summary><p>Le tarif est mensuel et s’applique à l’ensemble du cabinet, dans les limites de l’offre choisie.</p></details>
        <details><summary>Comment résilier ou retrouver mes factures ? <Plus size={18} aria-hidden="true"/></summary><p>Dans les paramètres de votre cabinet, ouvrez « Abonnement & factures ». Vous pouvez consulter vos factures et résilier pour la fin de la période payée.</p></details>
        <details><summary>Quand puis-je créer des dossiers clients ? <Plus size={18} aria-hidden="true"/></summary><p>Après confirmation du premier paiement, un représentant habilité accepte l’<a href="/accord-traitement">accord de traitement des données</a> dans les paramètres. Votre cabinet peut alors créer des dossiers réels en mode documentaire.</p></details>
      </div>
    </section>

    <div className="pricing-legal"><span>{VAT_NOTICE}</span><a href="/conditions-vente">Conditions de vente</a></div>
  </main>;
}
