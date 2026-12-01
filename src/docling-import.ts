// Interoperability with the public DoclingDocument v1 export format.
// No network requests, embedded images or external references are dereferenced.
type Obj=Record<string,unknown>;
const obj=(value:unknown):Obj=>value&&typeof value==='object'&&!Array.isArray(value)?value as Obj:{};
const arr=(value:unknown):unknown[]=>Array.isArray(value)?value:[];
const integer=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)?value:-1;
export function parseDoclingDocument(input:unknown):string{
 const doc=obj(input);
 if(doc.schema_name!=='DoclingDocument'||typeof doc.version!=='string'||!/^1\.\d+\.\d+$/.test(doc.version)||!Array.isArray(obj(doc.body).children))throw Error('Choisissez un export JSON DoclingDocument v1.');
 const parts:string[]=[],seen=new Set<string>(),active=new Set<string>();let chars=0,lastPages='';
 function push(value:string){if(!value.trim())return;chars+=value.length+1;if(chars>200000)throw Error('Le texte Docling dépasse 200 000 caractères.');parts.push(value)}
 function page(item:Obj){const pages=[...new Set(arr(item.prov).map(p=>integer(obj(p).page_no)).filter(p=>p>=1&&p<=10000))].sort((a,b)=>a-b);const label=pages.join(', ');if(label&&label!==lastPages){push('[Page'+(pages.length>1?'s':'')+' '+label+']');lastPages=label}}
 function table(item:Obj){
  const data=obj(item.data),rows=integer(data.num_rows),cols=integer(data.num_cols);
  if(rows<1||cols<1||rows*cols>10000||cols>100||!Array.isArray(data.table_cells))throw Error('Tableau Docling invalide ou trop volumineux.');
  const cells=new Map<string,string>(),headers=new Map<number,string>(),headerRows=new Set<number>(),dataRows=new Set<number>();
  for(const raw of data.table_cells){
   const c=obj(raw),r=integer(c.start_row_offset_idx),col=integer(c.start_col_offset_idx);
   if(r<0||r>=rows||col<0||col>=cols||typeof c.text!=='string')throw Error('Cellule Docling invalide.');
   const v=c.text.replace(/\s+/g,' ').trim();if(v.length>10000)throw Error('Cellule Docling trop volumineuse.');
   cells.set(r+':'+col,v);
   if(c.column_header===true&&v){headerRows.add(r);const end=integer(c.end_col_offset_idx);for(let n=col;n<Math.min(cols,Math.max(col+1,end));n++)headers.set(n,headers.has(n)?headers.get(n)+' / '+v:v)}
   else if(v)dataRows.add(r);
  }
  for(let r=0;r<rows;r++){
   const values=Array.from({length:cols},(_,col)=>cells.get(r+':'+col)||'');
   if(!values.some(Boolean))continue;
   push(headerRows.has(r)&&!dataRows.has(r)?values.filter(Boolean).join(' | '):values.flatMap((v,col)=>v?[headers.has(col)?headers.get(col)+': '+v:v]:[]).join(' | '));
  }
 }
 function visit(ref:unknown,depth:number){
  const link=obj(ref).$ref;if(typeof link!=='string'||depth>50||seen.size>10000)throw Error('Structure Docling invalide ou trop complexe.');
  if(active.has(link))throw Error('Référence Docling circulaire.');
  if(seen.has(link))return;
  const match=link.match(/^#\/(texts|groups|tables|pictures|key_value_items|form_items)\/(0|[1-9]\d*)$/);
  if(!match)throw Error('Référence Docling non prise en charge.');
  const value=arr(doc[match[1]])[Number(match[2])];if(!value||typeof value!=='object')throw Error('Référence Docling manquante.');
  const item=obj(value);seen.add(link);active.add(link);
  if(item.content_layer!=='furniture'&&item.content_layer!=='invisible'&&item.content_layer!=='background'){
   if(match[1]==='texts'&&typeof item.text==='string'){page(item);push(item.text.trim())}
   if(match[1]==='tables'){page(item);table(item)}
   for(const child of arr(item.children))visit(child,depth+1);
  }
  active.delete(link);
 }
 for(const ref of arr(obj(doc.body).children))visit(ref,0);
 const result=parts.join('\n');if(result.trim().length<20)throw Error('Cet export Docling ne contient pas assez de texte exploitable.');
 return result;
}
