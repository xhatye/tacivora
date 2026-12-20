export default (a,method,catalogue,guided)=>{
 const sync=/  async syncInterview\(before, after\) \{[\s\S]*?(?=  async importVatPortfolio\()/g;
 if([...a.matchAll(sync)].length!==1||!method.includes("uniqueLegacy"))throw Error("sync mismatch");
 a=a.replace(sync,()=>method.trimEnd()+'\n');
 const start=a.indexOf('var publicCapabilities = {'),end=a.indexOf('\n};',start);
 if(start<0||end<=start)throw Error('catalogue missing');
 let part=a.slice(start,end);
 for(const [k,v] of Object.entries(catalogue)){
  const re=new RegExp('^  '+k+': .*','m');
  if(!re.test(part))throw Error(k);
  part=part.replace(re,'  '+k+': '+JSON.stringify(v)+',');
 }
 a=a.slice(0,start)+part+a.slice(end);
 const fn='async function answerPublicCapabilities(';
 const idx=a.indexOf(fn);
 const guard=a.indexOf('  const { output } = await generate(',idx);
 if(idx<0||guard<idx||guard>idx+2200||!a.slice(idx,guard).includes('topicScope !== void 0'))throw Error('scope');
 return a.slice(0,idx)+guided+'\n'+a.slice(idx,guard)+'  const directDemo = guidedVatDemo(question);\n  if (directDemo) return directDemo;\n'+a.slice(guard);
}
