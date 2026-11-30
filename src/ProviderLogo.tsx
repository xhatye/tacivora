const logos:Record<string,string>={
  Supabase:'supabase.svg',
  Cloudflare:'cloudflare.webp',
  Netlify:'netlify.svg',
  Clerk:'clerk.webp',
  Stripe:'stripe.png',
  Checkly:'checkly.png',
};

export default function ProviderLogo({name}:{name:string}){
  const logo=logos[name];
  return logo?<img className="pw-provider-logo" src={'/brand/providers/'+logo} width={32} height={32} loading="lazy" decoding="async" alt=""/>:null;
}
