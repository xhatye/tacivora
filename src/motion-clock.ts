// Preserve the prerendered intro's clock when the interactive tree replaces it.
export function introElapsed(start:unknown,now:unknown,current:unknown){
 const elapsed=typeof start==='number'&&typeof now==='number'?now-start:typeof current==='number'?current:0;
 return Number.isFinite(elapsed)?Math.max(0,elapsed):0;
}
