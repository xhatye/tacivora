import AuthScreen,{AUTH_APPEARANCE} from './AuthScreen';
import CabinetOnboarding,{OnboardingResume} from './CabinetOnboarding';
import WorkspaceBoot from './WorkspaceBoot';
import Shell from './PublicShell';
import {Suspense,useEffect,useState,type FormEvent,type ReactNode} from 'react';
import {ClerkProvider,SignIn,SignUp,UserProfile,useAuth,useClerk,useUser} from '@clerk/react';
import {frFR} from '@clerk/localizations';
import {Check,CheckCheck,Copy,LockKeyhole,Plus,Users} from 'lucide-react';
import App from './App';
import LaunchLanding from './LaunchLanding';
import GuidedDiscovery from './GuidedDiscovery';
import TrustHelp from './TrustHelp';
import {api,configureApi,loadState} from './api';
import {Brand,Button,Heading,Loading} from './ui';
import type {State} from './types';
import {PublicPage} from './PublicPages';
import {findOffer,offerPath,offerReturnKey,offerSignupPath,type OfferId} from './commercial-offers';
import BillingControls from './BillingControls';
import './account.css';



const go=(path:string)=>window.location.assign(path);
const accountReturnPaths={offres:'/espace?billing=offers',accord:'/espace?agreement=1',compte:'/compte',demarrer:'/demarrer'} as const;
const returnOffer=(key:string|null)=>key?.startsWith('offre-')?findOffer(key.slice(6)):undefined;
function accountReturnPath(key:string|null){
 const source=key?.match(/^reprise-([a-zA-Z0-9_-]{1,120})$/);
 if(source)return '/espace?vue=tva&reprise='+encodeURIComponent(source[1])+'&preuve=1';
 const offer=returnOffer(key);
 if(offer)return offerPath(offer.id);
 return key&&Object.hasOwn(accountReturnPaths,key)?accountReturnPaths[key as keyof typeof accountReturnPaths]:null;
}
function accountStorage(key:string){try{return sessionStorage.getItem(key)}catch{return null}}
const french={...frFR,formFieldInputPlaceholder__signUpPassword:'Créez un mot de passe',signIn:{...frFR.signIn,start:{...frFR.signIn?.start,subtitle:'Retrouvez les dossiers de votre cabinet.',subtitleCombined:'Retrouvez les dossiers de votre cabinet.'}},signUp:{...frFR.signUp,start:{...frFR.signUp?.start,subtitle:'Créez votre compte, puis configurez votre cabinet.',subtitleCombined:'Créez votre compte, puis configurez votre cabinet.'},emailCode:{...frFR.signUp?.emailCode,subtitle:'Confirmez votre adresse pour rejoindre le cabinet.'}}};
export default function AccountApp(){
 const path=window.location.pathname.replace(/\/+$/,'')||'/';
 if(path==='/decouvrir')return <GuidedDiscovery/>;
 if(['/securite','/aide'].includes(path))return <Shell><TrustHelp page={path}/></Shell>;
 if(path==='/demo'){configureApi(true);return <DemoLauncher/>}
 if(['/tarifs','/contact','/confidentialite','/mentions-legales','/conditions-vente'].includes(path))return <Shell><PublicPage page={path}/></Shell>;
 if(!['/connexion','/inscription','/demarrer','/espace','/compte','/invitation'].some(p=>path===p||path.startsWith(p+'/')))return <LaunchLanding/>;
 const key=import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
 if(!key)return <Shell><div className="ac-narrow"><h1>La connexion est en cours d’activation.</h1><p>La démonstration reste accessible.</p><a className="button" href="/demo">Explorer la démo</a></div></Shell>;
 return <ClerkProvider publishableKey={key} localization={french} afterSignOutUrl="/" signInUrl="/connexion" signUpUrl="/inscription" signInFallbackRedirectUrl="/espace" signUpFallbackRedirectUrl="/espace" appearance={{variables:{colorPrimary:'#2F6BFF',fontFamily:'Mona Sans, sans-serif',borderRadius:'8px'},elements:{cardBox:{boxShadow:'0 16px 48px #24262b0a'},footerActionLink:{color:'#2F6BFF'}}}}><AccountAvailability/></ClerkProvider>
}
function AccountAvailability(){
 const {isLoaded}=useAuth();
 const [waiting,setWaiting]=useState(false);
 useEffect(()=>{
   if(isLoaded)return;
   const timer=window.setTimeout(()=>setWaiting(true),10000);
   return ()=>window.clearTimeout(timer);
 },[isLoaded]);
 if(!isLoaded&&waiting)return <Shell>
   <main className="ac-narrow ops-unavailable">
     <h1>La connexion prend plus de temps que prévu.</h1>
     <p role="status">Vérifiez votre connexion internet. Vous pouvez aussi explorer la démo sans compte.</p>
     <Button onClick={()=>window.location.reload()}>Réessayer</Button>
     <a href="/demo/">Explorer la démo</a>
   </main>
 </Shell>;
 return <AuthenticatedRoutes/>;
}

function DemoLauncher(){
 const [state,setState]=useState<State|null>(null),[exerciseState,setExerciseState]=useState<State>(),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  async function start(){
   try{
    const session=await api('/session');
    if(!session.user)await api('/demo','POST',{persona:'user-lea'});
    const exercise=new URLSearchParams(window.location.search).get('parcours')==='tva';
    const [result,fixture]=await Promise.all([loadState(),exercise?api<State>('/demo/vat-exercise'):undefined]);
    if(active){setExerciseState(fixture);setState(result)}
   }catch(e){if(active)setError((e as Error).message)}
  }
  void start();
  return()=>{active=false};
 },[]);
 if(error)return <Shell><div className="ac-narrow"><h1>La démo n’a pas pu démarrer.</h1><p role="alert">{error}</p><Button onClick={()=>window.location.reload()}>Réessayer</Button></div></Shell>;
 return state?<App initialState={state} exerciseState={exerciseState}/>:<WorkspaceBoot/>;
}
function AuthenticatedRoutes(){
 const{isLoaded,isSignedIn,getToken}=useAuth(),{signOut}=useClerk();const[ready,setReady]=useState(false);
 const path=window.location.pathname.replace(/\/+$/,'')||'/',invitationRoute=path==='/invitation';
 const authRoute=path.startsWith('/connexion')||path.startsWith('/inscription');
 const params=new URLSearchParams(window.location.search),requested=params.get('retour');
 const retiredPack=requested==='offre-pack'||(params.get('offre')==='pack'&&params.get('paiement')!=='confirme');
 useEffect(()=>{if(retiredPack)window.location.replace('/tarifs#offres')},[retiredPack]);
 const selectedOffer=path==='/espace'&&params.get('billing')==='offers'?findOffer(params.get('offre')):undefined;
 const linkedPlan=path==='/espace'&&params.get('vue')==='tva'?params.get('reprise'):null;
 const returnKey=linkedPlan&&/^[a-zA-Z0-9_-]{1,120}$/.test(linkedPlan)?'reprise-'+linkedPlan:path==='/espace'&&(params.get('billing')==='offers'||params.has('agreement'))?
  (selectedOffer?offerReturnKey(selectedOffer.id):params.get('billing')==='offers'?'offres':'accord'):path.startsWith('/compte')?'compte':path==='/demarrer'?'demarrer':null;
 const authHref=(page:string,key:string|null)=>key&&accountReturnPath(key)?`${page}?retour=${key}`:page;
 const stored=authRoute&&(path!=='/connexion'&&path!=='/inscription')?accountStorage('tacivora_auth_return'):null;
 const switchKey=accountReturnPath(requested)?requested:stored;
 const target=accountReturnPath(switchKey)||(accountStorage('tacivora_pending_invite')?'/invitation':'/espace');
 useEffect(()=>{configureApi(false,()=>getToken());setReady(true)},[getToken]);
 useEffect(()=>{
  try{
   if(authRoute&&accountReturnPath(requested))sessionStorage.setItem('tacivora_auth_return',requested!);
   else if(!authRoute||path==='/connexion'||path==='/inscription')sessionStorage.removeItem('tacivora_auth_return');
  }catch{/* The explicit return link still works without session storage. */}
 },[authRoute,path,requested]);
 useEffect(()=>{if(authRoute&&isLoaded&&isSignedIn)window.location.replace(target)},[authRoute,isLoaded,isSignedIn,target]);
 useEffect(()=>{
  if(selectedOffer&&isLoaded&&!isSignedIn)window.location.replace(offerSignupPath(selectedOffer.id));
 },[selectedOffer,isLoaded,isSignedIn]);
 if(invitationRoute)return <Shell><Invitation/></Shell>;
 if(authRoute){
   if(isLoaded&&isSignedIn)return <Loading/>;
   return <AuthScreen signup={path.startsWith('/inscription')} offer={returnOffer(switchKey)}>{path.startsWith('/inscription')?<><SignUp appearance={AUTH_APPEARANCE} routing="path" path="/inscription" signInUrl={authHref('/connexion',switchKey)} forceRedirectUrl={target}/><p className="signup-privacy">La création du compte utilise les données nécessaires à votre espace Tacivora. <a href="/confidentialite">Lire la confidentialité et exercer vos droits</a>.</p></>:<SignIn appearance={AUTH_APPEARANCE} routing="path" path="/connexion" signUpUrl={authHref('/inscription',switchKey)} forceRedirectUrl={target}/>}</AuthScreen>
 }
 if(!isLoaded||!ready)return <div className="boot"><Brand/><Loading/></div>;
 if(!isSignedIn&&selectedOffer)return <div className="boot"><Brand/><Loading text="Ouverture de l’inscription…"/></div>;
 if(!isSignedIn)return <Shell><div className="ac-narrow"><h1>Connectez-vous à votre cabinet.</h1><p>Votre compte personnel protège l’accès aux dossiers de votre équipe.</p><a className="button" href={authHref('/connexion',returnKey)}>Se connecter</a></div></Shell>;
 if(path.startsWith('/compte'))return <Shell><main className="ac-account"><a className="back-link" href="/espace">← Retour au cabinet</a><UserProfile routing="path" path="/compte"/></main></Shell>;
 return <Workspace key={path} onboarding={path==='/demarrer'} selected={selectedOffer?.id} onExit={()=>{void signOut({redirectUrl:'/'})}}/>;
}
function Workspace({onboarding,onExit,selected}:{onboarding:boolean;onExit:()=>void;selected?:OfferId}){
 const[state,setState]=useState<State|null>(null),[error,setError]=useState(''),[newCabinet,setNewCabinet]=useState(false),[guideOpen,setGuideOpen]=useState(false);
 async function refresh(){try{const result=await loadState();if(onboarding||result.tenant.onboardingStep&&result.tenant.onboardingStep<4)setGuideOpen(true);setState(result);setNewCabinet(false)}catch(e){if((e as Error&{status?:number}).status===428){setGuideOpen(true);setNewCabinet(true)}else setError((e as Error).message)}}
 useEffect(()=>{void refresh()},[]);
 if(error)return <Shell><div className="ac-narrow"><h1>Votre espace n’est pas accessible.</h1><p role="alert">{error}</p><Button onClick={()=>window.location.reload()}>Réessayer</Button><Button variant="secondary" onClick={onExit}>Changer de compte</Button></div></Shell>;
 if(selected&&newCabinet)return <PurchaseShell><PurchaseSetup selected={selected} onCreated={async()=>{setNewCabinet(false);await refresh()}}/></PurchaseShell>;
 if(selected&&state)return <PurchaseShell><main className="ac-public purchase-page">
  <a className="back-link" href="/tarifs#offres">← Toutes les offres</a>
  <h1>{selected==='pack'?'Votre Pack passation':'Finaliser l’abonnement'}</h1>
  {state.user.role==='admin'?<BillingControls realDataAccess={state.realDataAccess} selected={selected} onboardingStep={state.tenant.onboardingStep}/>:<><p>Seul un administrateur peut gérer l’abonnement de ce cabinet.</p><a className="button" href="/espace">Ouvrir le cabinet</a></>}
 </main></PurchaseShell>;
 if(newCabinet||state&&(onboarding||guideOpen||state.tenant.onboardingStep&&state.tenant.onboardingStep<4)&&state.user.role==='admin')return <Suspense fallback={<Loading/>}><CabinetOnboarding state={state} onRefresh={refresh}/></Suspense>;
 if(!state)return <div className="boot"><Brand/><Loading/></div>;
 return <><App key={state.tenant.id||state.user.id} initialState={state} onExit={onExit}/><OnboardingResume state={state}/></>;
}
function PurchaseShell({children}:{children:ReactNode}){
 return <div className="pv-site pv-subpage purchase-shell">
  <a className="skip-link" href="#purchase-content">Aller au contenu</a>
  <header><a href="/" aria-label="Tacivora, accueil"><Brand/></a><a href="/contact">Besoin d’aide ?</a></header>
  <div className="pv-public-content" id="purchase-content">{children}</div>
 </div>;
}

function PurchaseSetup({selected,onCreated}:{selected:OfferId;onCreated:()=>Promise<void>}){
 const offer=findOffer(selected)!;
 const[name,setName]=useState(''),[displayName,setDisplayName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function createCabinet(event:FormEvent){
  event.preventDefault();
  setBusy(true);
  setError('');
  try{
   await api('/onboarding/cabinet','POST',{name,displayName,skipFirstPassation:true});
   await onCreated();
  }catch(e){setError((e as Error).message)}
  finally{setBusy(false)}
 }
 return <main className="ac-public purchase-page">
  <a className="back-link" href="/tarifs#offres">← Toutes les offres</a>
  <h1>Créez l’espace de votre cabinet</h1>
  <p className="purchase-chosen"><strong>{offer.title}</strong><span>{offer.price} € {selected==='pack'?'HT · paiement unique':'/ mois'}</span></p>
  <form className="panel form-stack purchase-setup" onSubmit={createCabinet}>
   <label>Nom du cabinet<input autoComplete="organization" required maxLength={120} value={name} onChange={event=>setName(event.target.value)} placeholder="Ex. Cabinet Horizon"/></label>
   <label>Votre nom dans l’équipe<input autoComplete="name" required maxLength={120} value={displayName} onChange={event=>setDisplayName(event.target.value)} placeholder="Prénom et nom"/></label>
   {error&&<p role="alert" className="form-error">{error}</p>}
   <Button type="submit" disabled={busy}>{busy?'Création de l’espace…':'Continuer vers le paiement'}</Button>
  </form>
 </main>;
}

export function LinkResult({link,message}:{link:string;message:string}){const[copied,setCopied]=useState(false),[error,setError]=useState('');return <div className="ac-link-result"><p>{message}</p><label>Lien personnel d’invitation<input readOnly value={link} onFocus={e=>e.target.select()}/></label><Button variant="secondary" onClick={()=>{void navigator.clipboard.writeText(link).then(()=>setCopied(true)).catch(()=>setError('Sélectionnez le lien ci-dessus pour le copier.'))}}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Lien copié':'Copier le lien'}</Button><small>Partagez ce lien uniquement avec son destinataire.</small>{error&&<p role="status">{error}</p>}</div>}
function Invitation(){
 const{isLoaded,isSignedIn,getToken}=useAuth(),{user}=useUser(),{signOut}=useClerk();
 const[displayName,setDisplayName]=useState('');
 const[token]=useState(()=>{const hash=window.location.hash.slice(1);if(hash&&/^[A-Za-z0-9_-]{40,100}$/.test(hash)){sessionStorage.setItem('tacivora_pending_invite',hash);history.replaceState(null,'','/invitation');return hash}return sessionStorage.getItem('tacivora_pending_invite')||''});
 const[info,setInfo]=useState<{cabinet:string;role:string;emailHint:string}|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[recipientMatches,setRecipientMatches]=useState<boolean|null>(null);
 useEffect(()=>{let active=true;setRecipientMatches(null);setError('');if(!token){setError('Ouvrez le lien personnel transmis par votre cabinet.');return}configureApi(false,()=>getToken());api('/invitations/preview','POST',{token}).then(v=>{if(active)setInfo(v)}).catch(e=>{if(active)setError(e.message)});if(isSignedIn)api('/invitations/check','POST',{token}).then(v=>{if(active)setRecipientMatches(v.recipientMatches===true)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[token,getToken,isSignedIn]);
 async function accept(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{await api('/invitations/accept','POST',{token,displayName});sessionStorage.removeItem('tacivora_pending_invite');go('/espace')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <main className="ac-invitation ac-narrow"><span className="ac-wizard-icon"><Users size={32}/></span><span className="eyebrow">VOUS AVEZ ÉTÉ INVITÉ</span><h1>{info?'Rejoindre '+info.cabinet:'Rejoindre un cabinet'}</h1>{info&&<><p>Cette invitation est destinée à <strong>{info.emailHint}</strong>. Connectez-vous avec cette adresse vérifiée pour rejoindre le cabinet.</p><span className="ac-invite-role">Rôle : {({manager:'Responsable de mission',contributor:'Collaborateur qui transmet',reader:'Collègue qui reprend'} as Record<string,string>)[info.role]}</span></>}{error&&<p className="form-error" role="alert">{error}</p>}{!isLoaded?<Loading/>:isSignedIn?<form onSubmit={accept}><p>Connecté avec {user?.primaryEmailAddress?.emailAddress}</p>{recipientMatches===false&&<p role="alert" className="form-error">Cette invitation concerne une autre adresse. Cliquez sur « Changer de compte » et connectez-vous avec l’adresse destinataire.</p>}{recipientMatches===null&&!error&&<p role="status">Vérification de l’adresse destinataire…</p>}<label className="ac-invite-name">Votre nom dans l’équipe<input required maxLength={120} value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name" placeholder="Prénom et nom"/></label><Button type="submit" disabled={busy||!info||recipientMatches!==true}>Accepter l’invitation</Button><Button variant="ghost" onClick={()=>{void signOut().then(()=>go('/invitation'))}}>Changer de compte</Button></form>:<div className="ac-invite-actions"><a className="button" href="/inscription">Créer mon compte</a><a className="button secondary" href="/connexion">J’ai déjà un compte</a></div>}</main>
}
