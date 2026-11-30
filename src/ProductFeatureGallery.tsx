
import {DossierIllustration,InterviewIllustration,ValidationIllustration,SearchIllustration,ChecklistIllustration,SourcesIllustration} from './ProductIllustrations';

const features=[
 {id:'dossier',title:'Les consignes réunies dans le dossier',Visual:DossierIllustration,href:'/demo'},
 {id:'entretien',title:'Un entretien pour recueillir les détails',Visual:InterviewIllustration,href:'/decouvrir'},
 {id:'validation',title:'Des fiches relues avant la reprise',Visual:ValidationIllustration,href:'/demo'},
 {id:'recherche',title:'Recherchez une consigne et consultez sa source',Visual:SearchIllustration,href:'/demo'},
 {id:'sources',title:'Ouvrez les sources de chaque fiche',Visual:SourcesIllustration,href:'/demo'},
 {id:'reprise',title:'Les premières actions du repreneur',Visual:ChecklistIllustration,href:'/demo'}
];
export default function ProductFeatureGallery(){return <section className="nv-container tg-gallery" id="produit" aria-labelledby="tg-title"><h2 id="tg-title">Préparez la passation<br/>depuis le dossier client</h2><div className="tg-grid">{features.map(({id,title,Visual,href})=><a className={'tg-card tg-'+id} key={id} href={href}><h3>{title}</h3><div className="tg-visual"><Visual/></div></a>)}</div></section>}
