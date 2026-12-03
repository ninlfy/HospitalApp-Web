import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig(({mode}) => {
  const pages = mode === 'pages';
  return {
    plugins: [vue()],
    base: pages ? '/HospitalApp-Web/' : '/',
    define: {'import.meta.env.VITE_PAGES_DEMO': JSON.stringify(String(pages))},
    build: {outDir: pages ? 'dist/pages' : 'dist/client'},
    server: {proxy: {'/api': 'http://127.0.0.1:3000'}},
  };
});
