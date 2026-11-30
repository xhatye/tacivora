import {createCloudApp} from '../server/cloud-app.mjs';
const server=createCloudApp().listen(3017,'127.0.0.1',()=>console.log('Tacivora · API partagée : http://127.0.0.1:3017'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
