import {writeFile} from 'node:fs/promises';

const [action='inbox',value,channel='direct']=process.argv.slice(2);
const paths={inbox:'inbox',funnel:'funnel',record:'funnel'};
const secret=process.env.TACIVORA_BUSINESS_INBOX_SECRET;
const root=process.env.TACIVORA_BUSINESS_API;
if(!Object.hasOwn(paths,action)||!root||!secret){
 console.error('Configurez TACIVORA_BUSINESS_API et TACIVORA_BUSINESS_INBOX_SECRET, puis choisissez inbox, funnel ou record.');
 process.exitCode=1;
}else{
 const url=new URL(root);
 if(url.protocol!=='https:'||url.username||url.password)throw new Error('URL HTTPS de l’API requise.');
 url.pathname=url.pathname.replace(/\/$/,'')+'/api/internal/business-'+paths[action];
 const response=await fetch(url,{
  redirect:'error',
  method:action==='record'?'POST':'GET',
  headers:{Authorization:'Bearer '+secret,accept:'application/json',...(action==='record'?{'Content-Type':'application/json'}:{})},
  ...(action==='record'?{body:JSON.stringify({event:value,channel})}:{}),
 });
 if(!response.ok)throw new Error('Requête refusée ('+response.status+').');
 if(action==='record')console.log('Événement enregistré.');
 else if(action==='inbox'){
  if(!value)throw new Error('Indiquez le fichier local privé où enregistrer les demandes.');
  await writeFile(value,JSON.stringify(await response.json(),null,2),{flag:'wx'});
  console.log('Demandes enregistrées dans le fichier indiqué.');
 }else console.table((await response.json()).events);
}
