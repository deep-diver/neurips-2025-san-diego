import { defineConfig } from 'vite';
export default defineConfig({
  publicDir: 'static', base: './',
  optimizeDeps: { entries: ['index.html', 'tools/faces.html'] },
  server: {watch:{ignored:['**/tmp/**','**/.venv/**','**/*.app/**','**/release/**']},port: 5195, fs:{deny:['.env*','**/.git/**','**/tmp/**','**/.venv/**','**/*.app/**','**/release/**']}},
  build: {target: 'es2022', chunkSizeWarningLimit: 920, rollupOptions: {
    output:{ manualChunks(id) { if(id.includes('node_modules/three/'))return 'three' } }
  }}
});
