import { useLiveQuery } from 'dexie-react-hooks';
import type { ReactNode } from 'react';
import { HashRouter, Link, MemoryRouter, NavLink, Route, Routes } from 'react-router-dom';
import Icon from './components/Icon';
import { db } from './db';
import { retrySync, useCloudStatus } from './cloud';
import { IS_ARTIFACT } from './env';
import { useOnline } from './hooks';
import Ajustes from './pages/Ajustes';
import Desempenho from './pages/Desempenho';
import Hoje from './pages/Hoje';
import Importar from './pages/Importar';
import Questoes from './pages/Questoes';
import Revisar from './pages/Revisar';
import Sessao from './pages/Sessao';
import Simulado from './pages/Simulado';

const NAV = [
  { to: '/', label: 'Hoje', icon: 'home' },
  { to: '/questoes', label: 'Questões', icon: 'list' },
  { to: '/simulado', label: 'Simulado', icon: 'timer' },
  { to: '/revisar', label: 'Revisar', icon: 'cards' },
  { to: '/desempenho', label: 'Progresso', icon: 'chart' },
];

/** Flashcards vencidos (badge da aba Revisar). */
function useFlashVencidos(): number {
  return (
    useLiveQuery(async () => {
      const agora = Date.now();
      return (await db.flashcards.toArray()).filter((f) => new Date(f.card.due).getTime() <= agora).length;
    }) ?? 0
  );
}

function TopBar() {
  const cloud = useCloudStatus();
  const nuvem =
    cloud.state === 'synced' ? 'Salvo na nuvem' : cloud.state === 'saving' || cloud.state === 'connecting' ? 'Salvando…' : '';
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true">R</span>
        <span>Residência</span>
      </Link>
      {nuvem && <span className={`sync ${cloud.state}`} title={nuvem}><span className="sync-dot" />{nuvem}</span>}
      <nav className="topbar-actions" aria-label="Ferramentas">
        <NavLink to="/importar" className="icon-btn" aria-label="Importar questões" title="Importar questões"><Icon name="upload" /></NavLink>
        <NavLink to="/ajustes" className="icon-btn" aria-label="Ajustes" title="Ajustes"><Icon name="settings" /></NavLink>
      </nav>
    </header>
  );
}

function StatusBar() {
  const online = useOnline();
  const cloud = useCloudStatus();
  if (!online)
    return (
      <div className="statusbar warn" role="status">
        {IS_ARTIFACT
          ? 'Sem internet. Suas respostas serão salvas na nuvem quando a conexão voltar.'
          : 'Sem internet: tudo continua funcionando, seus dados ficam salvos no aparelho.'}
      </div>
    );
  if (cloud.state === 'error')
    return (
      <div className="statusbar warn" role="status">
        {cloud.msg}{' '}
        <button className="link light" onClick={retrySync}>Tentar de novo</button>
      </div>
    );
  return null;
}

/** No Claude, a URL do artefato não carrega rotas: usa navegação em memória. */
function Router({ children }: { children: ReactNode }) {
  return IS_ARTIFACT ? <MemoryRouter>{children}</MemoryRouter> : <HashRouter>{children}</HashRouter>;
}

export default function App() {
  const vencidos = useFlashVencidos();
  return (
    <Router>
      <TopBar />
      <StatusBar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Hoje />} />
          <Route path="/sessao" element={<Sessao />} />
          <Route path="/questoes" element={<Questoes />} />
          <Route path="/simulado" element={<Simulado />} />
          <Route path="/revisar" element={<Revisar />} />
          <Route path="/desempenho" element={<Desempenho />} />
          <Route path="/importar" element={<Importar />} />
          <Route path="/ajustes" element={<Ajustes />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Navegação principal">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="nav-ic">
              <Icon name={n.icon} size={22} />
              {n.to === '/revisar' && vencidos > 0 && <span className="badge">{vencidos > 99 ? '99+' : vencidos}</span>}
            </span>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </Router>
  );
}
