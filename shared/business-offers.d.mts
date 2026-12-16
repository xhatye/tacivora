type BusinessOffer = {
  publicName: string;
  monthly: number;
  annual: number;
  users: number;
  clients: number;
  campaigns: null;
};

export const businessOffers: Record<'essentiel' | 'equipe', BusinessOffer>;
export const handoverPack: {
  amount: number;
  clients: number;
  campaigns: number;
  days: number;
  subscriptionCreditDays: number;
};
