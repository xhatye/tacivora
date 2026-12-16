export const PUBLIC_CONTACT='contact@tacivora.com';
export const PUBLIC_SOCIALS=[
  {id:'x',label:'X',url:'https://x.com/Tacivora'},
  {id:'youtube',label:'YouTube',url:'https://www.youtube.com/@Tacivora'},
  {id:'instagram',label:'Instagram',url:'https://www.instagram.com/tacivora/'},
  {id:'tiktok',label:'TikTok',url:'https://www.tiktok.com/@tacivora'},
] as const;
export const DEMO_REQUEST_HREF='mailto:'+PUBLIC_CONTACT+'?subject='+encodeURIComponent('Tacivora — démonstration de 20 minutes')+'&body='+encodeURIComponent('Bonjour,\n\nJe souhaite voir comment Tacivora permet de documenter, faire relire et transmettre un dossier dans notre cabinet.\n\nNom du cabinet :\nSituation à préparer (départ, absence, arrivée) :\nMes disponibilités pour un échange de 20 minutes :\n\nMerci.');
