import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// `base` relativo permite publicar em qualquer subcaminho (GitHub Pages, Netlify, Vercel).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'modelo-importacao.csv', 'modelo-importacao.json'],
      manifest: {
        name: 'Residência — Estudo Adaptativo',
        short_name: 'Residência',
        description: 'Fila de estudo adaptativa para a residência médica (ENARE).',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f1720',
        theme_color: '#0f766e',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,csv}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
});
