import type {ReactNode} from 'react';
import type {offers} from './commercial-offers';
import {Brand} from './ui';
import './auth-screen.css';

export const AUTH_APPEARANCE={variables:{colorPrimary:'#202329',colorText:'#202329',fontFamily:'Mona Sans, sans-serif'},elements:{formButtonPrimary:{backgroundImage:'none',boxShadow:'none'},footerActionLink:{color:'#202329',fontSize:'14px',fontWeight:500}}};

// Presentation only: Clerk retains all verification, recovery and redirect handling.
export default function AuthScreen({children,signup=false,offer}:{children:ReactNode;signup?:boolean;offer?:typeof offers[number]}){
 return <div className="ta-auth"><a className="skip-link" href="#auth-form">Aller au formulaire</a>
  <section className="ta-auth-left" aria-label={signup?'Inscription à Tacivora':'Connexion à Tacivora'}>
   <header className="ta-auth-header"><a href="/" aria-label="Tacivora, accueil"><Brand/></a></header>
   <main className="ta-auth-form" id="auth-form">
    {offer&&<div className="ta-auth-offer"><div><strong>{offer.title}</strong><span>{offer.price} € / mois</span></div><a href="/tarifs#offres">Modifier</a></div>}
    <div className="ta-auth-widget">{children}</div>
   </main>
   <footer className="ta-auth-footer"><a href="/confidentialite">Confidentialité</a><a href="/aide">Aide</a></footer>
  </section>
  <aside className="ta-auth-photo" aria-label="Travailler avec votre équipe"><img src="/brand/auth-glass-brett-sayles.jpg" alt="Façade de verre aux reflets bleus." fetchPriority="high"/><div className="ta-auth-tint"/><div className="ta-auth-caption"><p>Vos dossiers.<br/>Votre équipe.</p></div></aside>
 </div>;
}
