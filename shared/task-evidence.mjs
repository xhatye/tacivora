export function visibleTaskEvidence(tasks,cards,sources){
 const cardMap=new Map(cards.map(row=>[row.id,row])),sourceMap=new Map(sources.filter(row=>!row.deleted).map(row=>[row.id,row]));
 return tasks.map(task=>{
  if(!task.evidence)return task;
  const ref=task.evidence,row=(ref.kind==='card'?cardMap:sourceMap).get(ref.id);
  const current=row&&row.client===task.client&&row.version===ref.version&&
   (ref.kind!=='card'||row.status==='published'&&!row.invalidated);
  return current?task:{...task,evidence:undefined};
 });
}
