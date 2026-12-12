import type { ReactNode } from 'react';
import { HashRouter, MemoryRouter, NavLink, Route, Routes } from 'react-router-dom';
import { retrySync, useCloudStatus } from './cloud';
import { IS_ARTIFACT } from './env';
import { useOnline } from './hooks';
import Ajustes from './pages/Ajustes';
import Desempenho from './pages/Desempenho';
import Hoje from './pages/Hoje';
import Importar from './pages/Importar';
import Questoes from './pages/Questoes';
import Sessao from './pages/Sessao';
import Simulado from './pages/Simulado';

const NAV = [
  { to: '/', label: 'Hoje', icon: '◉' },
  { to: '/questoes', label: 'Questões', icon: '☰' },
  { to: '/simulado', label: 'Simulado', icon: '⏱' },
  { to: '/desempenho', label: 'Progresso', icon: '▤' },
  { to: '/importar', label: 'Importar', icon: '⇪' },
  { to: '/ajustes', label: 'Ajustes', icon: '⚙' },
];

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
  return (
    <Router>
      <StatusBar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Hoje />} />
          <Route path="/sessao" element={<Sessao />} />
          <Route path="/questoes" element={<Questoes />} />
          <Route path="/simulado" element={<Simulado />} />
          <Route path="/desempenho" element={<Desempenho />} />
          <Route path="/importar" element={<Importar />} />
          <Route path="/ajustes" element={<Ajustes />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Navegação principal">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span aria-hidden="true">{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </Router>
  );
}
