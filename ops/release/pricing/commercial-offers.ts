import {businessOffers,handoverPack} from '../../../shared/business-offers.mjs';

export const offers = [
  {id:'essentiel', title:'Cabinet', price:149, ...businessOffers.essentiel, description:'Pour structurer les passations du cabinet.'},
  {id:'equipe', title:'Équipe', price:299, ...businessOffers.equipe, description:'Pour gérer les passations de plusieurs équipes.'},
] as const;
export const packOffer={id:'pack',title:'Pack passation',price:handoverPack.amount/100,users:5,clients:handoverPack.clients,campaigns:handoverPack.campaigns} as const;

export type OfferId = typeof offers[number]['id'] | 'pack';

export function findOffer(id:string|null) {
  if(id==='pack')return packOffer;
  return offers.find(offer => offer.id === (id==='cabinet'?'essentiel':id));
}

export function offerPath(id:OfferId) {
  return '/espace?billing=offers&offre='+id;
}

export function offerReturnKey(id:OfferId) {
  return 'offre-'+(id==='essentiel'?'cabinet':id);
}

export function offerSignupPath(id:OfferId) {
  return '/inscription/?retour='+offerReturnKey(id);
}
