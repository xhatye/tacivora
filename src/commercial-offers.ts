export const offers = [
  {id:'essentiel', title:'Essentiel', price:149, users:5, campaigns:1, clients:30, description:'Pour un cabinet qui gère une passation à la fois.'},
  {id:'equipe', title:'Équipe', price:299, users:15, campaigns:3, clients:100, description:'Pour plusieurs passations menées en parallèle.'},
] as const;

export type OfferId = typeof offers[number]['id'];

export function findOffer(id:string|null) {
  return offers.find(offer => offer.id === id);
}

export function offerPath(id:OfferId) {
  return '/espace?billing=offers&offre='+id;
}
