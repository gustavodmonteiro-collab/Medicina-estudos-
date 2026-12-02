import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import { useOnline } from './hooks';
import Ajustes from './pages/Ajustes';
import Desempenho from './pages/Desempenho';
import Hoje from './pages/Hoje';
import Importar from './pages/Importar';
import Questoes from './pages/Questoes';
import Sessao from './pages/Sessao';

const NAV = [
  { to: '/', label: 'Hoje', icon: '◉' },
  { to: '/questoes', label: 'Questões', icon: '☰' },
  { to: '/desempenho', label: 'Desempenho', icon: '▤' },
  { to: '/importar', label: 'Importar', icon: '⇪' },
  { to: '/ajustes', label: 'Ajustes', icon: '⚙' },
];

function OfflineBadge() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offline" role="status">
      Sem internet: tudo continua funcionando, seus dados ficam salvos no aparelho.
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <OfflineBadge />
      <main className="container">
        <Routes>
          <Route path="/" element={<Hoje />} />
          <Route path="/sessao" element={<Sessao />} />
          <Route path="/questoes" element={<Questoes />} />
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
    </HashRouter>
  );
}
