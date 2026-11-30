import {useId} from 'react';

/** Original supplied frame over a vector presentation of the demo search; no cropped UI header. */
export default function PhoneCapture({className=''}:{className?:string}){
 const id=useId().replace(/:/g,'');
 return <svg className={'pc-phone-asset '+className} viewBox="497 39 506 1036" role="img" aria-labelledby={id+'-title'} data-frame-source="/product/iphone-outline-provided.png">
  <title id={id+'-title'}>Recherche de consignes Tacivora sur mobile, dans le contour fourni</title>
  <defs>
   <clipPath id={id+'-screen'}><rect x="522" y="59" width="458" height="993" rx="74"/></clipPath>
   <mask id={id+'-frame'} maskUnits="userSpaceOnUse" x="497" y="39" width="506" height="1036">
    <rect x="497" y="39" width="506" height="1036" fill="black"/>
    <rect x="504" y="41" width="493" height="1028" rx="95" fill="white"/>
    <path d="M501 251h6v48h-6z M501 335h6v74h-6z M501 430h6v77h-6z M995 361h6v152h-6z" fill="white"/>
    <rect x="522" y="59" width="458" height="993" rx="74" fill="black"/>
    <rect x="680" y="75" width="141" height="40" rx="20" fill="white"/>
   </mask>
  </defs>
  <g clipPath={'url(#'+id+'-screen)'}>
   <rect x="522" y="59" width="458" height="993" fill="white"/>
   <text x="546" y="153" fontFamily="Mona Sans, sans-serif" fontSize="21" fontWeight="600" fill="#24262b">Tacivora</text>
   <text x="546" y="178" fontFamily="Mona Sans, sans-serif" fontSize="13" fill="#646870">Atelier Lumière</text>
   <path d="M546 195h410" stroke="#e6e8ec"/>
   <g fontFamily="Mona Sans, sans-serif" fill="#24262b">
    <text x="546" y="228" fontSize="16" fontWeight="600">Recherche sourcée</text>
    <rect x="546" y="254" width="410" height="80" rx="16" fill="#f5f6f7"/>
    <text x="566" y="286" fontSize="16"><tspan x="566">Où trouver les justificatifs</tspan><tspan x="566" dy="24">en attente ?</tspan></text>
    <rect x="546" y="358" width="174" height="32" rx="16" fill="#2F6BFF" fillOpacity=".09"/>
    <circle cx="560" cy="374" r="3" fill="#2F6BFF"/>
    <text x="572" y="379" fontSize="13" fontWeight="600" fill="#2F6BFF">Source retrouvée</text>
    <text x="546" y="422" fontSize="16">
     <tspan x="546">Les justificatifs en attente sont</tspan>
     <tspan x="546" dy="25">centralisés dans le dossier partagé</tspan>
     <tspan x="546" dy="25">« Atelier Lumière / Pièces à recevoir ».</tspan>
     <tspan x="546" dy="33">Camille met à jour la liste de suivi</tspan>
     <tspan x="546" dy="25">chaque vendredi. Avant la revue</tspan>
     <tspan x="546" dy="25">mensuelle, vérifier les lignes sans</tspan>
     <tspan x="546" dy="25">justificatif et relancer Julie via la</tspan>
     <tspan x="546" dy="25">messagerie professionnelle du cabinet.</tspan>
    </text>
    <rect x="546" y="664" width="410" height="88" rx="12" fill="#fafafa" stroke="#e6e8ec"/>
    <text x="564" y="697" fontSize="15" fontWeight="600">Collecte des justificatifs</text>
    <text x="564" y="725" fontSize="12" fill="#646870">Fiche validée · version 1</text>
    <path d="M925 686h12v12m-12 0 12-12" fill="none" stroke="#646870" strokeWidth="1.5"/>
    <text x="546" y="795" fontSize="12" fill="#646870">Recherche documentaire</text>
    <text x="546" y="833" fontSize="13" fill="#2F6BFF">Demander un complément</text>
    <rect x="546" y="888" width="410" height="72" rx="12" fill="white" stroke="#e6e8ec"/>
    <text x="562" y="930" fontSize="13" fill="#646870">Une question sur ce dossier…</text>
    <rect x="900" y="900" width="44" height="48" rx="8" fill="#2F6BFF" fillOpacity=".65"/>
    <path d="M912 924h20m-8-8 8 8-8 8" fill="none" stroke="white" strokeWidth="2"/>
   </g>
   <text x="546" y="994" fontFamily="Mona Sans, sans-serif" fontSize="12" fill="#646870">Consignes validées du dossier</text>
   <text x="565" y="101" fontFamily="Mona Sans, sans-serif" fontSize="18" fontWeight="600" fill="#24262b" aria-hidden="true">9:41</text>
   <path d="M893 91v9m7-14v14m7-19v19m7-24v24" stroke="#24262b" strokeWidth="4" aria-hidden="true"/>
   <rect x="931" y="84" width="22" height="12" rx="3" fill="#24262b" aria-hidden="true"/>
   <rect x="688" y="1037" width="128" height="5" rx="3" fill="#24262b" aria-hidden="true"/>
  </g>
  <image href="/product/iphone-outline-provided.png" x="0" y="0" width="1500" height="1110" mask={'url(#'+id+'-frame)'}/>
 </svg>
}
