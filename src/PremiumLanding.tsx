import {useState} from 'react';
import {CalendarDays, Check, FileText, FolderOpen, ListChecks, UserRound} from 'lucide-react';
import PublicShell from './PublicShell';
import MarketingWorkflow from './MarketingWorkflow';
import './marketing-site.css';
import './landing-relay.css';

const records = [
  {tab:'Reprise',Icon:ListChecks,title:'Préparer la TVA de mars',detail:'Il manque deux factures. Thomas vérifie les pièces reçues avant de relancer le client.',next:'Lire la consigne',to:1},
  {tab:'Consigne',Icon:Check,title:'Contrôler la collecte',detail:'Comparer les achats au relevé bancaire. Ne réclamer que les justificatifs absents du dossier partagé.',next:'Consulter la pièce',to:2},
  {tab:'Document',Icon:FileText,title:'Suivi des achats · Mars',detail:'Sur 18 achats, 16 ont un justificatif. Les factures du 6 et du 21 mars restent à récupérer.',next:'Revoir la reprise',to:0},
];

function FilePreview(){
  const [index,select]=useState(0);
  const item=records[index];
  return <section className="relay-preview" aria-label="Explorer le dossier fictif Atelier Lumière">
    <div className="relay-register"><span>Exemple interactif</span><span>Données fictives</span></div>
    <div className="relay-folder">
      <div className="relay-file-id"><FolderOpen size={17}/> Dossier client <span>AL · 024</span></div>
      <div className="relay-sheet">
        <h2>Atelier Lumière</h2>
        <div className="relay-owner"><UserRound size={15}/>Camille transmet à Thomas</div>
        <div role="group" aria-label="Éléments liés" className="relay-tabs">
          {records.map(({tab,Icon},i)=><button type="button" key={tab} onClick={()=>select(i)} aria-pressed={i===index}><Icon size={15}/>{tab}</button>)}
        </div>
        <div aria-live="polite" aria-atomic="true" className="relay-record">
          <h3>{item.title}</h3><p>{item.detail}</p>
        </div>
        <div className="relay-bottom"><span><CalendarDays size={15}/>12 avril</span><button type="button" onClick={()=>select(item.to)}>{item.next}</button></div>
      </div>
    </div>
  </section>;
}

function Cost(){
  const [values,set]=useState(['12','30','50']);
  const [count,minutes,rate]=values.map(Number);
  const valid=values.every(v=>v!==''&&Number(v)>=0&&Number(v)<=100000)&&Number.isInteger(count);
  const hours=count*minutes/60;
  const format=(value:number)=>value.toLocaleString('fr-FR',{maximumFractionDigits:2});
  return <section className="relay-cost" aria-labelledby="relay-cost-title">
    <div><h2 id="relay-cost-title">Combien coûte la recherche d’informations&nbsp;?</h2>
      <p>Estimez le temps passé à retrouver les pièces et à interroger le collègue qui quitte le dossier. Les valeurs de départ sont des exemples modifiables.</p></div>
    <div>
      <div className="relay-inputs">{['Dossiers repris','Minutes par dossier','Coût horaire (€)'].map((label,i)=><label key={label}>{label}
        <input type="number" min="0" max="100000" step={i===0?1:'any'} value={values[i]} onChange={event=>set(values.map((v,j)=>j===i?event.target.value:v))}/>
      </label>)}</div>
      <output>{valid?format(hours)+' h de recherche · '+format(hours*rate)+' € de temps mobilisé':'Indiquez des valeurs de 0 à 100 000 et un nombre entier de dossiers.'}</output>
    </div>
  </section>;
}

const situations=[
  ['depart','Départ d’un collaborateur','Recueillez les habitudes du client et faites relire les consignes avant le départ.'],
  ['absence','Absence imprévue','Repérez les échéances et vérifiez qui reprend les actions ouvertes.'],
  ['arrivee','Nouveau portefeuille','Donnez au repreneur les pièces de référence et un premier contrôle à réaliser.'],
];

export default function PremiumLanding(){
  return <PublicShell home><main className="tv-home-main relay">
    <section className="tv-wrap relay-hero" data-section="hero" aria-labelledby="tv-title">
      <div>
        <p className="relay-caption">Cabinets d’expertise comptable</p>
        <h1 id="tv-title">Passez le relais<br/><span>sans perdre <br/>le fil.</span></h1>
        <p className="relay-lead">Tacivora relie chaque dossier à ses consignes, ses pièces et ses responsables. Quand un collègue prend la suite, il sait quoi faire et où vérifier.</p>
        <div className="tv-actions"><a className="tv-button" href="/demo/">Explorer la démo</a><a className="tv-button relay-secondary" href="#fonctionnement">Voir le fonctionnement</a></div>
      </div>
      <FilePreview/>
    </section>
    <section id="cas-usage" className="tv-wrap relay-situations" aria-label="Essayer une situation de passation">
      {situations.map(([id,title,copy],i)=><a key={id} href={'/decouvrir/?cas='+id}><span>0{i+1}</span><div><h2>{title}</h2><p>{copy}</p></div></a>)}
    </section>
    <MarketingWorkflow/>
    <div className="tv-wrap">
      <Cost/>
      <section id="produit" className="relay-pair">
        <div><p className="relay-caption">Assistant du cabinet</p><h2>Une question sur un dossier, une réponse à vérifier.</h2><p>L’assistant s’appuie sur les informations accessibles dans le dossier. Consultez la source et relisez les modifications proposées avant de les enregistrer.</p><a href="/demo/">Ouvrir la démo sans compte</a></div>
        <div id="reprise-tva"><p className="relay-caption">Reprise TVA</p><h2>Qui vérifie les pièces avant l’échéance&nbsp;?</h2><p>Le suivi TVA réunit le responsable, le dernier contrôle et les justificatifs manquants. Retrouvez les dossiers qui attendent encore une intervention.</p><a href="/demo/?parcours=tva">Essayer le suivi TVA</a></div>
      </section>
      <section className="relay-facts"><h2>Avant de commencer</h2><div>
        <details open><summary>Qui peut consulter les dossiers&nbsp;?</summary><p>Le cabinet attribue les accès par dossier et par rôle. Une personne habilitée valide les consignes avant leur publication. <a href="/securite/">Sécurité et accès</a></p></details>
        <details><summary>Quelle formule choisir&nbsp;?</summary><p>Cabinet convient aux équipes de cinq utilisateurs maximum. Équipe accueille jusqu’à quinze utilisateurs. <a href="/tarifs/">Comparer les tarifs</a></p></details>
        <details><summary>Comment tester une passation&nbsp;?</summary><p>Explorez la démo avec des données fictives, puis choisissez un dossier test et un collègue pour vérifier la reprise. <a href="/faq/">Toutes les questions</a></p></details>
      </div></section>
    </div>
    <section className="relay-final" id="essai-en-equipe"><div className="tv-wrap"><h2>Votre prochain dossier à transmettre</h2><a className="tv-button" href="/pilote/">Préparer un essai en équipe</a></div></section>
  </main></PublicShell>;
}
