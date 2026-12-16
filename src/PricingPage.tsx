import {publicCapabilities} from '../shared/public-capabilities.mjs';
import {ArrowRight,Plus} from 'lucide-react';
import {useEffect,useState} from 'react';
import {hostedApiRequest} from './hosted-api';
import {VAT_NOTICE} from './commercial-information';
import AuditPricingOffers from './AuditPricingOffers';
import AuditPricingComparison from './AuditPricingComparison';
import './pricing-page.css';
import './audit-pricing.css';

export default function PricingPage() {
  const [availability,setAvailability]=useState({annual:false,pack:false});
  useEffect(()=>{
    const {url,...options}=hostedApiRequest('/public/billing-offers');
    const controller=new AbortController();
    void fetch(url,{...options,signal:controller.signal})
      .then(response=>response.ok?response.json():null)
      .then(value=>{if(value)setAvailability({annual:value.annual===true,pack:value.pack===true})})
      .catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return <main className="ac-public pricing-page">
    <header className="pricing-intro">
      <h1>Tarifs de Tacivora</h1>
      <p>Choisissez selon le nombre de dossiers et les personnes qui en assurent la reprise.</p>
    </header>

    <AuditPricingOffers {...availability}/>
    <AuditPricingComparison annual={availability.annual}/>

    <section className="pricing-faq" id="faq-tarifs" aria-labelledby="pricing-faq-title">
      <div><h2 id="pricing-faq-title">Questions fréquentes</h2><a href="/contact">Nous contacter <ArrowRight size={15} aria-hidden="true"/></a></div>
      <div className="pricing-questions">
        <details><summary>Quand serai-je débité ? <Plus size={18} aria-hidden="true"/></summary><p>Vous réglez la première période à la souscription. L’abonnement se renouvelle à la fréquence choisie.</p></details>
        <details><summary>Le tarif est-il par utilisateur ? <Plus size={18} aria-hidden="true"/></summary><p>Le tarif s’applique à l’ensemble du cabinet, dans les limites de l’offre choisie.</p></details>
        <details><summary>Comment résilier ou retrouver mes factures ? <Plus size={18} aria-hidden="true"/></summary><p>Dans les paramètres de votre cabinet, ouvrez « Abonnement & factures ». Vous pouvez consulter vos factures et résilier pour la fin de la période payée.</p></details>
        <details><summary>Quand puis-je créer des dossiers clients ? <Plus size={18} aria-hidden="true"/></summary><p>{publicCapabilities.realAccess} <a href="/pilote#preparer">Demander un pilote accompagné</a>.</p></details>
      </div>
    </section>

    <div className="pricing-legal"><span>{VAT_NOTICE}</span><a href="/conditions-vente">Conditions de vente</a></div>
  </main>;
}
