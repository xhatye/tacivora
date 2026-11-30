import {useState} from 'react';
import {CheckCheck,FileText,Link2,MessageSquare,RotateCcw,ShieldCheck} from 'lucide-react';

const examples=[
  {tab:'Une habitude client',title:'Recevoir les pièces en deux envois',raw:'« Ce client envoie ses pièces en deux fois. Il faut attendre le second envoi avant de clôturer. »',category:'PARTICULARITÉ CLIENT',instruction:'Confirmer que les deux envois ont été reçus avant la clôture.',action:'Vérifier la réception du second envoi.',source:'Entretien de Camille'},
  {tab:'Une procédure',title:'Relancer les justificatifs chaque vendredi',raw:'« Le vendredi, je reprends la liste des pièces manquantes et j’envoie une relance groupée à Julie. »',category:'ORGANISATION DU DOSSIER',instruction:'Chaque vendredi, consulter la liste des pièces manquantes et regrouper les relances à Julie.',action:'Préparer la relance groupée de vendredi.',source:'Note de passation de Camille'},
  {tab:'Un point en cours',title:'Une facture reste à obtenir',raw:'« Il manque encore la facture du fournisseur. La demande est déjà partie ; le repreneur devra suivre la réponse. »',category:'POINT À SUIVRE',instruction:'Une facture fournisseur est attendue. La demande a déjà été envoyée ; suivre la réponse avant de considérer le point résolu.',action:'Suivre la réponse à la demande de facture.',source:'Suivi du dossier de Camille'},
];

export default function KnowledgeExamples(){
  const[index,setIndex]=useState(0),[revision,setRevision]=useState(0);
  const example=examples[index];
  return <section className="lp-examples lp-container" id="exemples"><div className="lp-section-top"><div><span className="lp-eyebrow">CE QUE L’ON TRANSMET, CONCRÈTEMENT</span><h2>Documentez les particularités<br/>de chaque dossier client</h2></div><p>Choisissez un exemple pour voir ce que le collègue récupère.</p></div>
    <div className="ts-example-tabs" role="group" aria-label="Choisir un exemple de savoir à transmettre">{examples.map((ex,i)=><button key={ex.tab} aria-pressed={index===i} onClick={()=>{setIndex(i);setRevision(r=>r+1)}}>{ex.tab}</button>)}</div>
    <div className="ts-transformation is-revealed" key={index}><div className="ts-raw-note"><span className="lp-panel-label">CE QUE CAMILLE PARTAGE</span><div className="ts-note-art"><span className="lp-avatar lp-avatar-c">CM</span><MessageSquare size={24}/><i/><i/></div><blockquote>{example.raw}</blockquote><span className="ts-note-source"><FileText size={16}/>{example.source}</span><button className="ts-transform-button" onClick={()=>setRevision(r=>r+1)} aria-controls="ts-transformed-result"><RotateCcw size={16}/>Rejouer cet exemple</button></div>
      <div className="ts-transform-bridge" aria-hidden="true"><span/><span/></div>
      <div className="ts-result" id="ts-transformed-result" aria-live="polite"><><div className="ts-result-card" key={revision}><div className="ts-card-type"><ShieldCheck size={20}/>APRÈS RELECTURE DU CABINET</div><span className="lp-panel-label">{example.category}</span><h3>{example.title}</h3><p>{example.instruction}</p><div className="ts-source"><Link2 size={16}/>{example.source}</div></div><div className="ts-result-action" key={"action-"+revision}><CheckCheck size={24}/><span><small>ACTION À EFFECTUER</small><strong>{example.action}</strong></span></div></></div>
    </div><p className="ts-example-note">Exemples fictifs de passation. La transformation illustrée résume le parcours de préparation et de validation d’une fiche.</p>
  </section>
}
