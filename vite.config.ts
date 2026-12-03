import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { watch: { ignored: ['**/release/**', '**/out/**'] } },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') } },
  build: {
    rollupOptions: {
      input: {
        control: new URL('./index.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
        output: new URL('./output.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
      }
    }
  }
})
