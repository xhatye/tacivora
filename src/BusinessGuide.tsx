import {auditGuides} from './business-guides';

export function ChecklistOffer(){
 return <section className="rs-cta"><h2>Checklist de passation</h2><p>Un modèle CSV à ouvrir dans votre tableur pour suivre les dossiers, les sources et les prochaines actions.</p><p data-checklist-intake-unavailable>La demande de checklist est désactivée dans cette version de vérification. Aucune adresse e-mail n’est recueillie ici.</p></section>;
}

export function BusinessGuide({guide}:{guide:typeof auditGuides[number]}){
 return <main className="rs-page pv-container" data-business-page>
  <nav className="rs-breadcrumb" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span>/</span><a href="/ressources">Ressources</a></nav>
  <article className="rs-article"><header className="rs-heading"><h1>{guide.title}</h1><p>{guide.intro}</p></header>
   <div className="rs-byline">Par l’équipe Tacivora · Guide d’organisation</div>
   {guide.sections.map(([title,text])=><section key={title}><h2>{title}</h2><p>{text}</p></section>)}
   {guide.slug==='ia-et-relecture-en-cabinet'&&<p><a href="https://www.oec-paris.fr/wp-content/uploads/2025/09/livre-blanc_IA-et-data.pdf">Lire le livre blanc IA et data de l’Ordre Paris Île-de-France</a></p>}
   {guide.slug==='modele-fiche-passation'?<ChecklistOffer/>:<aside className="rs-cta"><a className="pv-btn pv-dark" href="/pilote#preparer">Préparer un essai en équipe</a><a href="/ressources/modele-fiche-passation">Voir le modèle de passation</a></aside>}
  </article>
 </main>
}
export function AuditGuideLinks(){
 return <section className="rs-related" data-business-guide-links><h2>Guides par situation</h2><div className="rs-grid">
  {auditGuides.map(guide=><a className="rs-card" href={'/ressources/'+guide.slug} key={guide.slug}><h3>{guide.title}</h3><p>{guide.intro}</p></a>)}
 </div></section>;
}
