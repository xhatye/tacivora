import { build } from 'vite';
await build({
  configLoader: 'runner',
  mode: 'offline',
  envFile: false,
  define: {
    'import.meta.env.VITE_TACIVORA_EDGE_URL': JSON.stringify(''),
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('')
  },
  build: {outDir: 'reconciled-dist', rollupOptions: {input: 'workspace.html'}}
});
