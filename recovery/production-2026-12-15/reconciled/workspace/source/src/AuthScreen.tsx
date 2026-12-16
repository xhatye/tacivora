import type {ReactNode} from 'react';
import type {findOffer} from './commercial-offers';
import {Brand} from './ui';
import './auth-screen.css';

export const AUTH_APPEARANCE={variables:{colorPrimary:'#0047ff',colorText:'#24272c',fontFamily:'Mona Sans, sans-serif'},elements:{formButtonPrimary:{backgroundImage:'none',boxShadow:'none'},footerActionLink:{color:'#0047ff',fontSize:'14px',fontWeight:500}}};

// Presentation only: Clerk retains all verification, recovery and redirect handling.
export default function AuthScreen({children,signup=false,offer}:{children:ReactNode;signup?:boolean;offer?:ReturnType<typeof findOffer>}){
 return <div className="ta-auth"><a className="skip-link" href="#auth-form">Aller au formulaire</a>
  <section className="ta-auth-left" aria-label={signup?'Inscription à Tacivora':'Connexion à Tacivora'}>
   <header className="ta-auth-header"><a href="/" aria-label="Tacivora, accueil"><Brand/></a></header>
   <main className="ta-auth-form" id="auth-form">
    {offer&&<div className="ta-auth-offer"><div><strong>{offer.title}</strong><span>{offer.price} € {offer.id==='pack'?'HT · paiement unique':'/ mois'}</span></div><a href="/tarifs#offres">Modifier</a></div>}
    <p className="ta-auth-context">Pour les cabinets comptables</p>
    <div className="ta-auth-widget">{children}</div>
    {signup&&<p className="ta-auth-join">Vous rejoignez un cabinet existant ? Utilisez le lien d’invitation envoyé par son administrateur.</p>}
   </main>
   <footer className="ta-auth-footer"><a href="/confidentialite">Confidentialité</a><a href="/aide">Aide</a></footer>
  </section>
  <aside className="ta-auth-photo" aria-label="Travailler avec votre équipe"><img src="/brand/auth-glass-brett-sayles.jpg" alt="Façade de verre aux reflets bleus." fetchPriority="high"/><div className="ta-auth-tint"/><div className="ta-auth-caption"><p>Vos dossiers.<br/>Votre équipe.</p></div></aside>
 </div>;
}
