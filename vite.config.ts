import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// `npm run build`          → PWA instalável (dist/)
// `npm run build:artifact` → página única para abrir como artefato no Claude (dist-artifact/)
export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact';
  return {
    // `base` relativo permite publicar em qualquer subcaminho (GitHub Pages, Netlify, Vercel).
    base: './',
    define: {
      'import.meta.env.VITE_TARGET': JSON.stringify(artifact ? 'artifact' : 'pwa'),
    },
    build: artifact
      ? {
          outDir: 'dist-artifact',
          assetsInlineLimit: 100_000_000,
          cssCodeSplit: false,
          modulePreload: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {},
    plugins: [
      react(),
      VitePWA({
        disable: artifact,
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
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
          globPatterns: ['**/*.{js,css,html,svg,png,json}'],
          navigateFallback: 'index.html',
        },
      }),
    ],
  };
});
