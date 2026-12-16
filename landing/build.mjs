import react from '@vitejs/plugin-react';
import {build} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const base={root,configFile:false,envDir:false,logLevel:'warn',plugins:[react()]};
// Generate markup from editable React before the client build; never patch its output.
await build({...base,publicDir:false,build:{ssr:'src/ssr.tsx',outDir:'.ssr',rollupOptions:{output:{entryFileNames:'render.mjs'}}}});
const {render}=await import('./.ssr/render.mjs');
const prerender={name:'tacivora-public-home',transformIndexHtml:{order:'pre',handler(html){
 if(!html.includes('<!--landing-ssr-->'))throw Error('Missing SSR slot');
 return html.replace('<!--landing-ssr-->',()=>render());
}}};
await build({...base,plugins:[react(),prerender]});
