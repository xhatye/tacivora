import serverless from 'serverless-http';
import {createCloudApp} from './cloud-app.mjs';
const handle=serverless(createCloudApp());
// Native Netlify functions provide Blobs context and load ESM without a legacy require wrapper.
export async function handleNetlifyRequest(request,context={}){
 const url=new URL(request.url),query={};
 for(const key of new Set(url.searchParams.keys()))query[key]=url.searchParams.getAll(key);
 const result=await handle({path:url.pathname,httpMethod:request.method,headers:{...Object.fromEntries(request.headers),'x-tacivora-client-ip':context.ip||'unknown'},multiValueQueryStringParameters:query,body:Buffer.from(await request.arrayBuffer()).toString('base64'),isBase64Encoded:true,requestContext:{identity:{sourceIp:context.ip||'127.0.0.1'}}},{});
 const headers=new Headers(result.headers||{});
 for(const [key,values]of Object.entries(result.multiValueHeaders||{})){headers.delete(key);for(const value of values)headers.append(key,value)}
 return new Response(request.method==='HEAD'||[204,304].includes(result.statusCode)?null:Buffer.from(result.body||'',result.isBase64Encoded?'base64':'utf8'),{status:result.statusCode,headers});
}
