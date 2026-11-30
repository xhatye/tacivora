import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');return {plugins:[react()],define:{'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY':JSON.stringify(env.VITE_CLERK_PUBLISHABLE_KEY||env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY||'')},server:{port:5173,strictPort:true,proxy:{'/api':'http://127.0.0.1:3017'}},build:{outDir:process.env.TACIVORA_BUILD_DIR||'dist',sourcemap:false,manifest:true}}});
