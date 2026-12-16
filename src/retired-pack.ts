// Published Pack sales are closed. Preserve the confirmation path for earlier purchases.
export function retiredPackDestination(search:string) {
 const params=new URLSearchParams(search);
 return params.get('retour')==='offre-pack'||(params.get('offre')==='pack'&&params.get('paiement')!=='confirme')
  ? '/tarifs#offres' : null;
}
