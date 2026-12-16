import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Minus,Plus} from 'lucide-react';
import './faq-page.css';

const topics=[
  {id:'bien-demarrer',title:'Bien démarrer',questions:[
    ['À qui s’adresse Tacivora ?', 'Aux cabinets comptables qui préparent un départ, une absence ou la reprise de dossiers.'],
    ['Comment essayer Tacivora ?', 'Ouvrez la démonstration publique. Elle est accessible sans compte, avec des dossiers fictifs.'],
    ['Faut-il changer de logiciel comptable ?', 'Vos écritures et vos pièces restent dans vos outils habituels. Tacivora sert à transmettre les consignes, le contexte et les actions à reprendre.'],
  ]},
  {id:'passations',title:'Passations et TVA',questions:[
    ['Comment transmettre ce que l’on sait d’un dossier ?', 'Complétez l’entretien du dossier en indiquant les contacts, les habitudes de travail, les contrôles et les actions en cours. Ajoutez les documents que votre collègue devra consulter.'],
    ['Comment travailler à plusieurs ?', 'Invitez vos collègues et attribuez les dossiers. Une autre personne autorisée peut relire et valider les fiches.'],
    ['Que se passe-t-il si une information manque ?', 'Demandez un complément dans le dossier. La question apparaît dans les points à clarifier jusqu’à sa résolution.'],
    ['Comment reprendre les dossiers TVA ?', 'Ouvrez Reprise TVA pour voir les échéances saisies par le cabinet, les pièces manquantes, le dernier contrôle et la prochaine action sur chaque dossier.'],
  ]},
  {id:'documents-recherche',title:'Documents et recherche',questions:[
    ['Qu’est-ce qu’un document de référence ?', 'C’est un document que votre collègue peut consulter pour vérifier une consigne. Cela peut être une procédure de collecte, une note de passation ou un compte rendu. Il se trouve dans l’onglet Documents de référence du dossier.'],
    ['Où importer un fichier Excel ?', 'Dans Importer, votre administrateur peut choisir « Importer un tableur TVA ». Le fichier doit contenir une ligne par dossier client. Un modèle Excel est disponible dans le formulaire.'],
    ['Puis-je relier mes outils au chat ?', 'Vous pouvez joindre un document téléchargé depuis SharePoint ou OneDrive, un export Pennylane ou un e-mail Gmail au format .eml. Le BOFiP permet de rechercher des références TVA publiques. La connexion directe aux comptes Microsoft, Pennylane et Gmail est encore à venir.'],
    ['Que fait la recherche avec l’IA ?', 'Dans les essais fictifs activés, elle répond à une question en citant les fiches utilisées. Vous pouvez ouvrir chaque fiche depuis la réponse.'],
    ['Comment fonctionne la recherche sur un dossier réel ?', 'La recherche s’appuie sur les fiches validées accessibles à votre compte. Vous pouvez consulter le document cité et demander un complément si une information manque.'],
    ['Que permet Tacivora au-delà du chat ?', 'Vous pouvez attribuer des accès par dossier, faire valider les consignes, remonter à leurs sources et suivre les actions jusqu’à la reprise.'],
  ]},
  {id:'acces',title:'Accès et confidentialité',questions:[
    ['Qui peut consulter les dossiers ?', 'Les personnes autorisées par votre cabinet. Les accès sont attribués dossier par dossier.'],
    ['Quand mon cabinet peut-il créer de vrais dossiers ?', 'Après confirmation de l’abonnement et acceptation de l’accord de traitement dans les paramètres du cabinet. Les dossiers réels utilisent les consignes et fiches validées de votre équipe.'],
  ]},
];

export default function FaqPage(){
  const [active,setActive]=useState(topics[0].id);
  const sections=useRef<Map<string,HTMLElement>>(new Map());
  const content=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    let frame=0;
    function update(){
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const threshold=window.innerWidth<=720?176:144;
        const visible=topics.filter(topic=>(sections.current.get(topic.id)?.getBoundingClientRect().top??Infinity)<=threshold);
        setActive(visible.at(-1)?.id??topics[0].id);
      });
    }
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    const layout=new ResizeObserver(update);
    if(content.current)layout.observe(content.current);
    const anchor=window.location.hash.slice(1);
    sections.current.get(anchor)?.scrollIntoView();
    update();
    return()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',update);
      window.removeEventListener('resize',update);
      layout.disconnect();
    };
  },[]);

  return <main className="public-faq pv-container">
    <header className="public-faq-heading">
      <h1>Questions fréquentes</h1>
      <p>Passations, documents, recherche et accès au cabinet.</p>
    </header>
    <div className="public-faq-layout">
      <nav className="public-faq-nav" aria-label="Sujets de la FAQ">
        {topics.map(topic=><a key={topic.id} href={'#'+topic.id} aria-current={active===topic.id?'location':undefined}
          onClick={()=>setActive(topic.id)}>{topic.title}<ArrowRight size={16} aria-hidden="true"/></a>)}
      </nav>
      <div className="public-faq-content" ref={content}>
        {topics.map(topic=><section className="public-faq-topic" key={topic.id} id={topic.id} aria-labelledby={topic.id+'-title'} ref={node=>{
          if(node)sections.current.set(topic.id,node);
          else sections.current.delete(topic.id);
        }}>
          <h2 id={topic.id+'-title'}>{topic.title}</h2>
          {topic.questions.map(([question,answer])=><details key={question}>
            <summary>{question}<span aria-hidden="true"><Plus size={18}/><Minus size={18}/></span></summary>
            <p>{answer}</p>
          </details>)}
        </section>)}
      </div>
    </div>
    <footer className="public-faq-help"><a href="/aide">Consulter le guide de passation <ArrowRight size={16}/></a></footer>
  </main>;
}
