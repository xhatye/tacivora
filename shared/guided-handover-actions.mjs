const recordId=value=>typeof value==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(value);
const versioned=value=>Number.isSafeInteger(value)&&value>=1;
const only=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>keys.includes(key));
const stop=(message,status=400)=>{throw Object.assign(new Error(message),{status});};

export function checkHandoverProposalRequest(body){
 if(!only(body,['noteId','version','selections','processingConsent'])||body.processingConsent!==true||
    !recordId(body.noteId)||!versioned(body.version)||!Array.isArray(body.selections)||body.selections.length<1||body.selections.length>4)
   stop('Choisissez les extraits de la note validée et confirmez leur envoi à l’IA.');
 const selections=body.selections.map(range=>{
  if(!only(range,['start','end'])||!Number.isSafeInteger(range.start)||range.start<0||
     !Number.isSafeInteger(range.end)||range.end-range.start<12||range.end-range.start>400)
    stop('Sélectionnez un passage de 12 à 400 caractères.');
  return {start:range.start,end:range.end};
 }).sort((a,b)=>a.start-b.start);
 if(selections.some((range,index)=>index>0&&range.start<selections[index-1].end))stop('Les extraits ne doivent pas se chevaucher.');
 return {noteId:body.noteId,version:body.version,selections};
}

export function requireApprovedHandoverNote(note,scope){
 if(!note||note.id!==scope.noteId||note.version!==scope.version||note.tenant!==scope.tenant||
    note.client!==scope.client||note.status!=='published'||note.invalidated||
    typeof note.handoverIntakeHash!=='string'||typeof note.content!=='string')
   stop('La note n’est plus validée ou a changé. Ouvrez sa version actuelle.',409);
 return note;
}

export function handoverActionExcerpts(note,selections){
 return selections.map(({start,end},index)=>{
  if(end>note.content.length)stop('Un extrait a changé. Vérifiez la note publiée.',409);
  const passage=note.content.slice(start,end).trim();
  if(passage.length<12||passage.includes('\0'))stop('Sélectionnez un passage lisible.');
  return {id:note.id,kind:'card',version:note.version,name:'Extrait retenu '+(index+1),text:passage};
 });
}

export function narrowHandoverActionProposal(result,excerpts){
 if(!result||!Array.isArray(result.tasks)||result.tasks.length<1||result.tasks.length>8||
    typeof result.summary!=='string'||result.summary.length>1000)stop('Aucune proposition de tâche exploitable.',422);
 const titles=new Set(),tasks=[];
 for(const raw of result.tasks){
  const title=typeof raw?.title==='string'?raw.title.trim():'',ref=raw?.evidence;
  if(!title||title.length>300||title.includes('\0')||ref?.kind!=='card'||typeof ref.quote!=='string'||
     ref.quote.length<12||ref.quote.length>400||!excerpts.some(item=>item.id===ref.id&&item.version===ref.version&&item.text.includes(ref.quote)))
    stop('Une proposition ne peut pas être reliée à un extrait retenu.',422);
  if(!titles.has(title)){titles.add(title);tasks.push({title,evidence:{id:ref.id,kind:'card',version:ref.version,quote:ref.quote}});}
 }
 return {summary:result.summary,tasks};
}

export function checkHandoverApplyRequest(body){
 if(!only(body,['noteId','version','requestId','ownerId','campaignId','confirmed','tasks'])||body.confirmed!==true||
    !recordId(body.noteId)||!versioned(body.version)||!recordId(body.ownerId)||!recordId(body.campaignId)||
    typeof body.requestId!=='string'||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.requestId)||
    !Array.isArray(body.tasks)||body.tasks.length<1||body.tasks.length>8)
   stop('Relisez les tâches et choisissez un repreneur et une passation existante.');
 const tasks=body.tasks.map(task=>{
  const ref=task?.evidence,title=typeof task?.title==='string'?task.title.trim():'';
  if(!only(task,['title','evidence'])||!title||title.length>300||title.includes('\0')||
     !only(ref,['kind','id','version','quote'])||ref.kind!=='card'||ref.id!==body.noteId||ref.version!==body.version||
     typeof ref.quote!=='string'||ref.quote.length<12||ref.quote.length>400||ref.quote.includes('\0'))
   stop('Chaque tâche doit citer un passage de la note validée.');
  return {title,evidence:{id:ref.id,kind:'card',version:ref.version,quote:ref.quote}};
 });
 return {noteId:body.noteId,version:body.version,requestId:body.requestId,ownerId:body.ownerId,campaignId:body.campaignId,tasks,create:false};
}
