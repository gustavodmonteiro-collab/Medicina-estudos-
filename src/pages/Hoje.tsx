import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { carregarBancoOficial, carregarExemplos, TOTAL_OFICIAIS } from '../actions';
import Icon from '../components/Icon';
import PrevisaoCard from '../components/PrevisaoCard';
import { AREAS } from '../data/taxonomy';
import { pct, useNow, useStudyData, useToday } from '../hooks';
import { diasAte, MINUTOS_POR_QUESTAO } from '../lib/today';

export default function Hoje() {
  const data = useStudyData();
  const plan = useToday(data);
  const nav = useNavigate();
  const now = useNow();
  const [carregando, setCarregando] = useState(false);

  if (!data || !plan) return <p className="muted">Carregando…</p>;

  const dias = diasAte(data.settings.dataProva, new Date());
  const fila = [...plan.revisoes, ...plan.novas];
  const estudar = (ids: string[], titulo: string) => nav('/sessao', { state: { ids, titulo } });

  if (data.questions.length === 0) {
    return (
      <>
        <Header dias={dias} prova={data.settings.provaNome} especialidade={data.settings.especialidade} dataProva={data.settings.dataProva} />
        <section className="card">
          <h2>Comece por aqui</h2>
          <p>Seu banco de questões está vazio. Você pode:</p>
          <div className="stack">
            <button className="btn primary" disabled={carregando} onClick={async () => {
              setCarregando(true);
              try { await carregarBancoOficial(); } finally { setCarregando(false); }
            }}>
              {carregando ? 'Carregando…' : `Carregar ${TOTAL_OFICIAIS} questões oficiais (ENARE 2020–2024 + ENAMED 2025–2026)`}
            </button>
            <button className="btn" onClick={() => carregarExemplos()}>
              Carregar 26 questões de exemplo
            </button>
            <Link className="btn" to="/importar">
              Importar minhas questões (CSV ou JSON)
            </Link>
          </div>
          <p className="muted small">
            As oficiais vêm das provas e gabaritos definitivos publicados pela EBSERH e pelo INEP. As de exemplo são fictícias.
          </p>
        </section>
      </>
    );
  }

  const top = plan.ranking.slice(0, 8);
  const flashHoje = data.flashcards.filter((f) => f.card.due.getTime() <= now.getTime()).length;
  const TOTAL_PROVAS = new Set(data.questions.filter((q) => q.ano).map((q) => `${q.instituicao} ${q.ano}`)).size;
  const maxP = top[0]?.prioridade || 1;

  return (
    <>
      <Header dias={dias} prova={data.settings.provaNome} especialidade={data.settings.especialidade} dataProva={data.settings.dataProva} />

      <section className="card fila">
        <div className="fila-head">
          <h2>Fila de hoje</h2>
          {fila.length > 0 && <span className="muted small">~{plan.minutosEstimados} min</span>}
        </div>
        <div className="kpis">
          <Kpi n={plan.revisoes.length} label="revisões" />
          <Kpi n={plan.novas.length} label="novas" />
          <Kpi n={plan.feitasHoje} label="feitas hoje" />
        </div>
        {fila.length > 0 ? (
          <>
            <button className="btn primary big" onClick={() => estudar(fila.map((f) => f.questionId), 'Fila de hoje')}>
              <Icon name="bolt" /> Começar · {fila.length} questões
            </button>
            <button className="btn ghost" onClick={() => estudar(fila.slice(0, 5).map((f) => f.questionId), 'Bloco rápido')}>
              Só tenho uns minutos: bloco de {Math.min(5, fila.length)} (~{Math.min(5, fila.length) * MINUTOS_POR_QUESTAO} min)
            </button>
          </>
        ) : (
          <p className="done">
            <Icon name="check" /> Fila de hoje concluída.{' '}
            {plan.novas.length === 0 && data.cards.length >= data.questions.length
              ? 'Você já viu todas as questões do banco: importe mais para continuar avançando.'
              : 'Volte amanhã, ou aumente o limite de novas em Ajustes.'}
          </p>
        )}
        {plan.revisoesAdiadas > 0 && (
          <p className="muted small">{plan.revisoesAdiadas} revisões vencidas ficaram para amanhã (teto diário).</p>
        )}
      </section>

      <div className="tiles">
        <Link to="/revisar" className="tile">
          <Icon name="cards" size={22} />
          <span className="tile-n">{flashHoje}</span>
          <span className="tile-l">{flashHoje === 1 ? 'flashcard para revisar' : 'flashcards para revisar'}</span>
        </Link>
        <Link to="/simulado" className="tile">
          <Icon name="timer" size={22} />
          <span className="tile-n">{TOTAL_PROVAS}</span>
          <span className="tile-l">provas oficiais para simular</span>
        </Link>
      </div>

      <PrevisaoCard data={data} now={now} compacto />

      <section className="card">
        <h2>Prioridades agora</h2>
        <p className="muted small">
          Ordem = incidência na prova × sua fraqueza × quanto você já esqueceu. Os temas sobem e descem sozinhos.
        </p>
        <ul className="prio">
          {top.map((t) => (
            <li key={t.topic.id}>
              <div className="prio-head">
                <strong>{t.topic.nome}</strong>
                <span className={`tag area-${t.topic.area}`}>{AREAS[t.topic.area]}</span>
              </div>
              <div className={`bar area-${t.topic.area}`}>
                <span style={{ width: `${(t.prioridade / maxP) * 100}%` }} />
              </div>
              <div className="muted small">
                incidência {pct(t.incidencia)} · acerto {pct(t.acuracia)} ({t.tentativas}) · retenção {pct(t.retencao)}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Header({ dias, prova, especialidade, dataProva }: { dias: number; prova: string; especialidade: string; dataProva: string }) {
  const h = new Date().getHours();
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const data = new Date(dataProva + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <header className="countdown">
      <div>
        <p className="eyebrow light">{saud}</p>
        <h1>{prova} · {especialidade}</h1>
        <p className="countdown-sub"><Icon name="calendar" size={16} /> {data}</p>
      </div>
      <div className="countdown-n" aria-label={dias > 0 ? `${dias} dias para a prova` : 'prova'}>
        {dias > 0 ? (
          <>
            <strong>{dias}</strong>
            <span>{dias === 1 ? 'dia' : 'dias'}</span>
          </>
        ) : (
          <span>{dias === 0 ? 'É hoje!' : 'Prova realizada'}</span>
        )}
      </div>
    </header>
  );
}

function Kpi({ n, label }: { n: number; label: string }) {
  return (
    <div className="kpi">
      <span className="kpi-n">{n}</span>
      <span className="kpi-l">{label}</span>
    </div>
  );
}
