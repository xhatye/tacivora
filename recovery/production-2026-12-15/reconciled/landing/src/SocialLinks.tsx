import {PUBLIC_SOCIALS} from './public-information';
import './public-socials.css';

export default function SocialLinks({showLabels=false}:{showLabels?:boolean}){
  return <nav className="pv-socials" aria-label="Tacivora sur les réseaux sociaux">
    {PUBLIC_SOCIALS.map(({id,label,url})=><a key={id} href={url} aria-label={showLabels?undefined:'Tacivora sur '+label}>
      <img src={'/brand/social/'+id+'.svg'} width={18} height={18} alt=""/>
      {showLabels&&<span>{label}</span>}
    </a>)}
  </nav>;
}
