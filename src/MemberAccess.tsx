import {useState} from 'react';
import {Check,FolderOpen,Search,ShieldCheck} from 'lucide-react';
import {Avatar,Button,Empty,Modal} from './ui';
import {ROLE_LABELS,type State,type User} from './types';
import {normalizeSearch} from './workspace-search';
import './member-access.css';

type Mutation=(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>;
const roles={
  reader:'Consulter les fiches validées et suivre la reprise des dossiers attribués.',
  contributor:'Documenter les dossiers attribués, importer des pièces et préparer des consignes.',
  manager:'Piloter les passations et valider les consignes sur les dossiers attribués.',
};
type EditableRole=keyof typeof roles;

export function MemberAccessDialog({data,member,mutate,onClose}:{
  data:State;member:User;mutate:Mutation;onClose:()=>void;
}){
  const [role,setRole]=useState<EditableRole>(member.role==='admin'?'manager':member.role);
  const [access,setAccess]=useState(member.access??[]);
  const [query,setQuery]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirmRevoke,setConfirmRevoke]=useState(false);
  const visible=data.clients.filter(client=>normalizeSearch(client.name+' '+client.reference).includes(normalizeSearch(query)));
  const allVisible=visible.every(client=>access.includes(client.id));
  const unchanged=role===member.role&&access.length===(member.access??[]).length&&access.every(id=>member.access?.includes(id));
  async function save(active:boolean){
    setBusy(true);
    setError('');
    try{
      await mutate('/members/'+member.id,'PATCH',{version:member.version,access,role,active},active?'Droits mis à jour.':'Accès au cabinet désactivé.');
      onClose();
    }catch(error){
      setError((error as Error).message);
    }finally{setBusy(false);}
  }
  return <Modal title={'Accès de '+member.name} subtitle="Choisissez le rôle, puis les dossiers auxquels il s’applique."
    onClose={()=>{if(!busy)onClose()}}
    footer={<div className="modal-actions">
      {confirmRevoke?<>
        <Button variant="secondary" disabled={busy} onClick={()=>setConfirmRevoke(false)}>Annuler la désactivation</Button>
        <Button variant="danger" disabled={busy} onClick={()=>void save(false)}>Confirmer la désactivation</Button>
      </>:<>
        <Button variant="secondary" disabled={busy} onClick={()=>setConfirmRevoke(true)}>Désactiver l’accès</Button>
        <Button disabled={busy||unchanged} onClick={()=>void save(true)}><Check size={15}/>Enregistrer les droits</Button>
      </>}
    </div>}>
    <div className="form-stack member-access-form">
      {confirmRevoke?<p role="alert">Une fois l’accès désactivé, {member.name} ne pourra plus accéder au cabinet.</p>:<>
        <label>Rôle dans le cabinet<select aria-label="Rôle dans le cabinet" value={role} onChange={event=>setRole(event.target.value as EditableRole)}>
          {(Object.keys(roles) as EditableRole[]).map(id=><option key={id} value={id}>{ROLE_LABELS[id]}</option>)}
        </select></label>
        <p className="member-access-description"><ShieldCheck size={16}/>{roles[role]}</p>
        <fieldset className="member-access-fieldset">
          <legend>Dossiers autorisés · {access.length}</legend>
          <label className="member-access-search"><Search size={15}/><input type="search" aria-label="Filtrer les dossiers autorisés"
            value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom ou référence"/></label>
          <button type="button" className="text-button" disabled={!visible.length} onClick={()=>{
            const shown=new Set(visible.map(client=>client.id));
            setAccess(previous=>allVisible?previous.filter(id=>!shown.has(id)):[...new Set([...previous,...shown])]);
          }}>{allVisible?'Décocher les dossiers affichés':'Cocher les dossiers affichés'}</button>
          <div className="member-access-checkboxes">
            {visible.map(client=><label key={client.id}><input type="checkbox" checked={access.includes(client.id)}
              onChange={event=>setAccess(previous=>event.target.checked?[...previous,client.id]:previous.filter(id=>id!==client.id))}/>
              <span>{client.name}<small>{client.reference}</small></span>
            </label>)}
            {!visible.length&&<p>Aucun dossier correspondant.</p>}
          </div>
        </fieldset>
        {!access.length&&<p className="muted">Ce membre n’aura accès à aucun dossier.</p>}
      </>}
      {error&&<p className="form-error" role="alert">{error}</p>}
    </div>
  </Modal>;
}

export function DossierAccess({data,mutate}:{data:State;mutate:Mutation}){
  const [selected,setSelected]=useState(data.clients[0]?.id??'');
  const [showWithoutAccess,setShowWithoutAccess]=useState(false);
  const [member,setMember]=useState<User|null>(null);
  const dossier=data.clients.find(item=>item.id===selected)??data.clients[0];
  if(!dossier)return <Empty icon={<FolderOpen/>} title="Aucun dossier à administrer" description="Les dossiers apparaîtront ici après leur création."/>;
  const hasAccess=(user:User)=>user.role==='admin'||user.access?.includes(dossier.id);
  const members=data.members.filter(user=>showWithoutAccess||hasAccess(user));
  return <section className="panel member-by-dossier">
    <h2>Qui a accès à ce dossier ?</h2>
    <div className="member-by-dossier-controls">
      <label>Dossier client<select aria-label="Dossier client" value={dossier.id} onChange={event=>setSelected(event.target.value)}>
        {data.clients.map(item=><option key={item.id} value={item.id}>{item.name} · {item.reference}</option>)}
      </select></label>
      <label className="member-access-toggle"><input type="checkbox" checked={showWithoutAccess}
        onChange={event=>setShowWithoutAccess(event.target.checked)}/>Afficher aussi les membres sans accès</label>
    </div>
    <ul className="member-by-dossier-list">
      {members.map(user=><li key={user.id}>
        <Avatar user={user} small/>
        <div><strong>{user.name}</strong><small>{ROLE_LABELS[user.role]} · {user.role==='admin'?'Tous les dossiers':hasAccess(user)?'Accès autorisé':'Aucun accès'}</small></div>
        {user.id!==data.user.id&&user.role!=='admin'&&<Button variant="secondary" onClick={()=>setMember(user)}>Gérer</Button>}
      </li>)}
    </ul>
    {member&&<MemberAccessDialog data={data} member={member} mutate={mutate} onClose={()=>setMember(null)}/>}
  </section>;
}
