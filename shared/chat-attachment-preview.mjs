const only=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>keys.includes(key));
const stop=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const clean=(value,min,max)=>typeof value==='string'&&value.length<=max&&!value.includes('\0')&&value.trim().length>=min?value.trim():null;

export function parseChatAttachmentPreview(body){
 if(!only(body,['question','excerpts','processingConsent'])||body.processingConsent!==true)
  stop('Confirmez l’envoi à l’IA des seuls extraits sélectionnés.');
 const question=clean(body.question,1,1000);
 if(!question||!Array.isArray(body.excerpts)||body.excerpts.length<1||body.excerpts.length>4)
  stop('Saisissez une question et choisissez entre un et quatre extraits.');
 const excerpts=body.excerpts.map(item=>{
  if(!only(item,['location','text']))stop('Un extrait n’est pas reconnu.');
  const location=clean(item.location,1,120),text=clean(item.text,1,400);
  if(!location||/[\r\n]/u.test(location)||!text)stop('Choisissez un passage lisible de 400 caractères maximum.');
  return {location,text};
 });
 return {question,excerpts};
}

export function previewContextFromExcerpts(excerpts){
 return excerpts.map(({location,text},index)=>({id:'attachment:'+index,kind:'source',version:1,name:location,text}));
}

export function readChatAttachmentAnswer(result,excerpts){
 const answer=clean(result?.answer,1,4800);
 if(!answer||!Array.isArray(result?.references))stop('Aucune réponse exploitable. Aucun extrait n’a été enregistré.',422);
 const refs=[];
 for(const raw of result.references.slice(0,4)){
  if(typeof raw?.id!=='string'||!/^attachment:[0-3]$/u.test(raw.id)||raw.kind!=='source'||raw.version!==1)continue;
  const index=Number(raw.id.slice('attachment:'.length)),quote=clean(raw.quote,12,400);
  if(quote&&excerpts[index]?.text.includes(quote)&&!refs.some(r=>r.index===index))refs.push({index,quote});
 }
 return refs.length?{answer,excerpts:refs}:{answer:'Je n’ai pas trouvé ce renseignement dans les passages sélectionnés.',excerpts:[]};
}
