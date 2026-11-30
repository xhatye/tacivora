import {createStore} from './store.mjs';
import {createApp} from './app.mjs';
const host=process.env.HOST||'127.0.0.1';const port=Number(process.env.PORT||3017);const demo=process.env.DEMO_MODE!=='false';
if(!demo){console.error('La mise en service avec données réelles est bloquée : authentification de production, antivirus et revue sécurité requis.');process.exit(1)}
const store=createStore();const app=createApp(store,{demo});const server=app.listen(port,host,()=>console.log(`Tacivora API : http://${host}:${port} · données fictives uniquement`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{store.close();process.exit(0)}));
