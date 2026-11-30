export type WebReference={title:string;url:string;excerpt:string};

type Page={pageid?:number;index?:number;title?:string;extract?:string};

export async function searchPublicWeb(question:string):Promise<WebReference[]>{
  const url=new URL('https://fr.wikipedia.org/w/api.php');
  url.search=new URLSearchParams({
    action:'query',generator:'search',gsrsearch:question,gsrnamespace:'0',gsrlimit:'3',
    prop:'extracts',exintro:'1',explaintext:'1',exchars:'360',exlimit:'3',format:'json',origin:'*',
  }).toString();
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
  if(!response.ok)throw new Error('La recherche Web est indisponible.');
  const result:{error?:unknown;query?:{pages?:Record<string,Page>}}=await response.json();
  if(result.error)throw new Error('La recherche Web est indisponible.');
  return Object.values(result.query?.pages??{}).sort((a,b)=>(a.index??0)-(b.index??0)).flatMap(page=>{
    if(!Number.isSafeInteger(page.pageid)||typeof page.title!=='string')return [];
    return [{title:page.title,url:'https://fr.wikipedia.org/?curid='+page.pageid,
      excerpt:typeof page.extract==='string'?page.extract.trim().slice(0,420):''}];
  });
}
