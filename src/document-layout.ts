// PDF.js retains original page coordinates. Preserve lines and obvious column gaps.
// Rotated text falls back to original extraction order. This is not semantic OCR.
export type PositionedText={str:string;transform:number[];width:number;height:number;hasEOL?:boolean};
export function layoutPage(items:PositionedText[]){
 const horizontal=items.filter(item=>item.str.trim()&&item.transform.length>=6&&item.transform.every(Number.isFinite));
 if(!horizontal.length)return '';
 if(horizontal.some(item=>Math.abs(item.transform[1])>Math.abs(item.transform[0])*.25))return items.map(item=>item.str+(item.hasEOL?'\n':' ')).join('').trim();
 const lines:{y:number;height:number;items:PositionedText[]}[]=[];
 for(const item of horizontal){
  const y=item.transform[5],h=Math.max(2,Math.abs(item.height)||Math.abs(item.transform[3])||8);
  const last=lines.at(-1);
  if(last&&Math.abs(last.y-y)<=Math.min(last.height,h)*.45&&!last.items.at(-1)?.hasEOL)last.items.push(item);
  else lines.push({y,height:h,items:[item]});
 }
 return lines.map(line=>{
  const parts=[...line.items].sort((a,b)=>a.transform[4]-b.transform[4]);let value='',end:number|undefined;
  for(const item of parts){const x=item.transform[4],gap=end===undefined?0:x-end;
   if(end!==undefined&&gap>line.height*2.5)value+=' | ';
   else if(end!==undefined&&gap>line.height*.12&&!value.endsWith(' ')&&!item.str.startsWith(' '))value+=' ';
   value+=item.str;end=x+Math.max(0,item.width);
  }
  return value.trim();
 }).filter(Boolean).join('\n');
}
