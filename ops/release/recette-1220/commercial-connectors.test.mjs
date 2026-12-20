import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createStore} from '../server/store.mjs'
import {createApp} from '../server/app.mjs'
import {randomBytes} from 'node:crypto'
const initial='QA uniquement. Le contrôle des justificatifs est programmé vendredi.'
const folder={id:'chosen',name:'Collecte',displayName:'Collecte',folder:{},mimeType:'application/vnd.google-apps.folder'}
for(const provider of ['sharepoint','outlook','googledrive','onedrive']){
 test(provider+' : lecture, doublon, modification et déconnexion (fournisseur simulé)',async()=>{
 const original=globalThis.fetch
 const prefix=provider==='googledrive'?'TACIVORA_GOOGLE':'TACIVORA_MICROSOFT'
 process.env[prefix+'_CLIENT_ID']='qa'
 process.env[prefix+'_CLIENT_SECRET']='fake-secret'
 process.env.TACIVORA_CONNECTION_KEY=randomBytes(32).toString('base64')
 const store=createStore(':memory:')
 const requests=[]
 let fake=initial,revision='1'
 globalThis.fetch=async (input,opts)=>{
  const url=String(input),u=new URL(url)
  if(url.startsWith(base+'/'))return original(input,opts)
  requests.push(u.pathname)
  if(['login.microsoftonline.com','oauth2.googleapis.com'].includes(u.hostname))return Response.json({access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600})
  assert.equal(opts.headers.Authorization,'Bearer qa-token')
  if(u.hostname==='www.googleapis.com'){
   if(u.searchParams.has('alt'))return new Response(fake)
   if(u.searchParams.has('q'))return Response.json({files:u.searchParams.get('q').includes('mimeType =')?[folder]:[{id:'doc',name:'qa.txt',size:'95',parents:['chosen'],version:revision}]})
   if(/\/(chosen|root)$/.test(u.pathname))return Response.json(folder)
   return Response.json({id:'doc',version:revision,parents:['chosen']})
  }
  assert.equal(u.hostname,'graph.microsoft.com')
  if(url.includes('/me/messages/'))return Response.json({id:'message',parentFolderId:'chosen',changeKey:revision,subject:'Test',body:{contentType:'text',content:fake}})
  if(url.includes('/mailFolders/chosen/messages'))return Response.json({value:[{id:'message'}]})
  if(u.pathname.endsWith('/mailFolders'))return Response.json({value:[folder]})
  if(url.includes('/sites/')&&!url.includes('/drives'))return Response.json({id:'site'})
  if(u.pathname.endsWith('/drives'))return Response.json({value:[{id:'drive',name:'Documents'}]})
  if(url.includes('/children'))return Response.json({value:[{id:'doc',name:'qa.txt',size:80,file:{},eTag:revision}]})
  if(url.includes('/content'))return new Response(fake)
  if(url.includes('eTag'))return Response.json({eTag:revision})
  return Response.json(folder)
 }
 const server=createApp(store).listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port+'/api'
 try{
 let cookie
 async function post(path,data={},status=200){
  const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)})
  cookie??=r.headers.get('set-cookie')?.split(';')[0]
  const body=await r.json()
  assert.equal(r.status,status,path+' '+body.error+' '+requests.join(' '))
  return body
 }
 await post('/demo',{persona:'user-lea'})
 const row=store.get('client-atelier','clients')
 store.update(row.id,'clients',row.tenant,row.version,{...row,dataScope:'fictional'})
 const path='/clients/client-atelier/connections/'+provider+'/'
 const {url}=await post(path+'authorize')
 await post('/connections/complete',{code:'test',state:new URL(url).searchParams.get('state')})
 await post(path+'sync',{},409)
 const drive=['sharepoint','onedrive'].includes(provider)
 const list=await post(path+'browse',provider==='sharepoint'?{siteUrl:'https://test.sharepoint.com/sites/Collecte'}:{})
 if(drive)assert.equal(list.drives[0].id,'drive')
 else assert.equal(list.folders[0].id,'chosen')
 await post(path+'scope',{folderId:'chosen',...(drive?{driveId:'drive'}:{})})
 const first=await post(path+'sync')
 assert.equal(first.documents[0].status,'imported')
 const repeat=await post(path+'sync')
 assert.equal(repeat.documents[0].status,'unchanged')
 assert.equal(repeat.documents[0].id,first.documents[0].id)
 fake='La collecte a été avancée à mercredi. Confirmer la réception à Julie.'
 revision='2'
 const changed=await post(path+'sync')
 assert.equal(changed.documents[0].status,'updated')
 assert.equal(changed.documents[0].id,first.documents[0].id)
 assert.match(store.get(first.documents[0].id,'sources').text,/mercredi/)
 await post(path+'disconnect')
 const count=requests.length
 await post(path+'sync',{},409)
 assert.equal(requests.length,count)
 }finally{globalThis.fetch=original;server.close();await once(server,'close');store.close()}
 })
}
