import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ensureSeed } from './db';
import './styles.css';

registerSW({ immediate: true });

// Pede ao navegador para não apagar o IndexedDB quando faltar espaço.
navigator.storage?.persist?.().catch(() => {});

ensureSeed().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
