import {createCloudApp} from '../server/cloud-app.mjs';
const app=createCloudApp();
export default function handler(req,res){
 const url=new URL(req.url,'https://tacivora.vercel.app');
 const route=url.searchParams.get('route');
 if(route){url.searchParams.delete('route');req.url='/api/'+route+(url.searchParams.size?'?'+url.searchParams.toString():'')}
 return app(req,res);
}
