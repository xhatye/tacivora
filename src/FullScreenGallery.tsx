import {useState,type CSSProperties} from 'react';
import {Expand} from 'lucide-react';
import {Modal} from './ui';
import assets from './full-screen-assets.json';

const screens=[
 {id:'dossier',title:'Le dossier client',alt:'Dossier Atelier Lumière, consignes et points à reprendre',...assets.dossier},
 {id:'entretien',title:'L’entretien de passation',alt:'Entretien guidé avec sa question, la réponse et les commandes de navigation',...assets.entretien},
 {id:'fiche',title:'La fiche validée',alt:'Fiche Collecte des justificatifs, validation et source',...assets.fiche}
];
type Screen=typeof screens[number];
function WholeScreen({screen,large=false}:{screen:Screen;large?:boolean}){
 const style={'--mobile-width':screen.mobile.width+'px','--mobile-ratio':screen.mobile.width+' / '+screen.mobile.height} as CSSProperties;
 return <picture className={'pg-picture'+(large?' pg-large':'')} style={style}><source media="(max-width:700px)" srcSet={screen.mobile.src} width={screen.mobile.width} height={screen.mobile.height}/><img src={screen.desktop.src} alt={screen.alt} width={screen.desktop.width} height={screen.desktop.height} loading="lazy" decoding="async"/></picture>
}
export default function FullScreenGallery(){const[selected,setSelected]=useState<Screen|null>(null);return <section className="nv-container pg-gallery" id="produit">
 <div className="pg-heading"><h2>Consultez les informations utiles à la reprise</h2><a className="nv-text-link" href="/demo">Essayer Tacivora</a></div>
 <div className="pg-grid">{screens.map(s=><article className={'pg-card pg-'+s.id} key={s.id}><h3>{s.title}</h3><button type="button" className="pg-open" onClick={()=>setSelected(s)} aria-label={'Agrandir : '+s.title}><WholeScreen screen={s}/><span className="pg-expand" aria-hidden="true"><Expand size={16}/></span></button></article>)}</div>
 {selected&&<Modal title={selected.title} onClose={()=>setSelected(null)} wide><WholeScreen screen={selected} large/><a className="nv-text-link pg-try" href="/demo">Essayer le dossier</a></Modal>}
 </section>}
