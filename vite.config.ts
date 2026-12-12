import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'

// Link previews (Messenger, Facebook, Viber) need absolute URLs. Vercel tells us the live domain at build time.
const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://oras-dtr.vercel.app'
const siteUrl = (): Plugin => ({ name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL) })

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    siteUrl(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        scope: '/',
        name: 'Oras · OJT Hours & DTR',
        short_name: 'Oras',
        description: 'Log OJT time in and out, see hours left, and print a DTR ready to sign. Works offline.',
        categories: ['productivity', 'education'],
        theme_color: '#0f8a73',
        background_color: '#f5f5f4',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          { src: 'screenshots/today.jpg', sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: 'Tap to time in and see your hours left' },
          { src: 'screenshots/calendar.jpg', sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: 'Every day at a glance' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}', '**/inter-latin-*.woff2'], globIgnores: ['og.png', 'screenshots/**'] },
    }),
  ],
})
