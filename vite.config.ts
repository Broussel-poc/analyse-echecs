import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Sur GitHub Pages, l'appli est servie sous /analyse-echecs/
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pieces/*.svg', 'icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,wasm,png}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/stockfish\//]
      },
      manifest: {
        name: 'Analyse échecs',
        short_name: 'Analyse échecs',
        description: 'Analyse de mes parties Chess.com avec Stockfish',
        lang: 'fr',
        theme_color: '#1D6B57',
        background_color: '#F7F6F2',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  test: { environment: 'node' }
});
