import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { atualizarBancoOficialSeNecessario } from './actions';
import App from './App';
import { startCloud } from './cloud';
import { ensureSeed, openDb } from './db';
import { IS_ARTIFACT } from './env';
import './styles.css';

async function boot() {
  if (!IS_ARTIFACT) {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
    // Pede ao navegador para não apagar o IndexedDB quando faltar espaço.
    navigator.storage?.persist?.().catch(() => {});
  }
  try {
    await openDb();
    await ensureSeed();
  } catch (e) {
    console.error(e);
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  // Depois de trazer os dados da nuvem, aplica a versão nova do banco oficial (se houver).
  startCloud()
    .then(() => atualizarBancoOficialSeNecessario())
    .catch((e) => console.error(e));
}

boot();
