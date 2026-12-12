// Builds a single self-contained HTML file for quick demos (no service worker).
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [
    react(), tailwindcss(), viteSingleFile(),
    { name: 'no-pwa', resolveId: (id) => (id === 'virtual:pwa-register' ? '\0no-pwa' : null), load: (id) => (id === '\0no-pwa' ? 'export const registerSW = () => {}' : null) },
  ],
  build: { outDir: 'dist-demo' },
})
