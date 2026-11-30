import {BookOpen,Database,FileCheck2,LockKeyhole,MapPin,ShieldCheck} from 'lucide-react';

const providers=[
 {name:'Supabase',scope:'Base de données',references:[
  {label:'ISO/IEC 27001:2022',badge:'ISO',detail:'27001',url:'https://supabase.com/blog/supabase-is-now-iso-27001-certified'},
  {label:'SOC 2 Type II',badge:'SOC 2',detail:'Type II',url:'https://supabase.com/docs/guides/security/soc-2-compliance'}]},
 {name:'Vercel',scope:'Hébergement',references:[
  {label:'ISO/IEC 27001:2022',badge:'ISO',detail:'27001',url:'https://vercel.com/docs/security/compliance'},
  {label:'SOC 2 Type II',badge:'SOC 2',detail:'Type II',url:'https://vercel.com/docs/security/compliance'}]},
 {name:'Clerk',scope:'Gestion des comptes',references:[
  {label:'SOC 2 Type II',badge:'SOC 2',detail:'Type II',url:'https://clerk.com/security'}]}
];
export default function AssuranceSection(){return <section className="nv-container pc-assurance" id="confiance">
 <div className="nv-section-heading"><div><span className="nv-eyebrow">ORIGINE, ACCÈS ET HÉBERGEMENT</span><h2>Consultez les mesures de sécurité<br/>et les références des prestataires</h2></div><p>Le projet est conçu en France. La base de données est à Paris. Les accès et la publication des fiches sont contrôlés dans l’application.</p></div>
 <div className="pc-guarantees">{[
  {icon:MapPin,title:'Conçu en France',text:'Un logiciel conçu en France pour la passation des dossiers des cabinets comptables.'},
  {icon:Database,title:'Base de données à Paris',text:'La base PostgreSQL du cabinet est configurée dans la région Paris de Supabase.'},
  {icon:LockKeyhole,title:'Accès par dossier',text:'Le serveur contrôle le cabinet, le rôle et les dossiers autorisés à chaque demande.'},
  {icon:FileCheck2,title:'Relecture avant publication',text:'Une autre personne autorisée doit valider une fiche avant sa transmission.'}
 ].map(g=><article key={g.title}><g.icon size={24}/><h3>{g.title}</h3><p>{g.text}</p></article>)}</div>
 <div className="pc-provider-heading"><ShieldCheck size={24}/><div><h3>Les certifications et attestations de nos prestataires</h3><p>ISO/IEC 27001 pour le management de la sécurité, SOC 2 Type II pour les contrôles audités. Chaque référence ci-dessous renvoie à la déclaration du prestataire concerné.</p></div></div>
 <div className="pc-provider-grid">{providers.map(p=><article key={p.name} className="pc-provider"><header><strong>{p.name}</strong><span>{p.scope}</span></header><div>{p.references.map(r=><a href={r.url} target="_blank" rel="noreferrer" key={r.label} aria-label={r.label+' — '+p.name+' : consulter la déclaration'}><span className="pc-attestation-mark" aria-hidden="true">{r.badge}<small>{r.detail}</small></span><span>{r.label}</span></a>)}</div></article>)}</div>
 <div className="pc-assurance-footer"><span><BookOpen size={16}/>Références des prestataires · périmètres détaillés sur la page sécurité.</span><a className="nv-text-link" href="/securite">Consulter les protections</a></div>
 </section>}
