import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { carregarBancoOficial, carregarExemplos, TOTAL_OFICIAIS } from '../actions';
import { AREAS } from '../data/taxonomy';
import { pct, useStudyData, useToday } from '../hooks';
import { diasAte, MINUTOS_POR_QUESTAO } from '../lib/today';

export default function Hoje() {
  const data = useStudyData();
  const plan = useToday(data);
  const nav = useNavigate();
  const [carregando, setCarregando] = useState(false);

  if (!data || !plan) return <p className="muted">Carregando…</p>;

  const dias = diasAte(data.settings.dataProva, new Date());
  const fila = [...plan.revisoes, ...plan.novas];
  const estudar = (ids: string[], titulo: string) => nav('/sessao', { state: { ids, titulo } });

  if (data.questions.length === 0) {
    return (
      <>
        <Header dias={dias} prova={data.settings.provaNome} especialidade={data.settings.especialidade} />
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
  const maxP = top[0]?.prioridade || 1;

  return (
    <>
      <Header dias={dias} prova={data.settings.provaNome} especialidade={data.settings.especialidade} />

      <section className="card hero">
        <div className="kpis">
          <Kpi n={plan.revisoes.length} label="revisões" />
          <Kpi n={plan.novas.length} label="novas" />
          <Kpi n={plan.feitasHoje} label="feitas hoje" />
        </div>
        {fila.length > 0 ? (
          <>
            <button className="btn primary big" onClick={() => estudar(fila.map((f) => f.questionId), 'Fila de hoje')}>
              Começar a fila · {fila.length} questões · ~{plan.minutosEstimados} min
            </button>
            <button
              className="btn"
              onClick={() => estudar(fila.slice(0, 5).map((f) => f.questionId), 'Bloco rápido')}
            >
              Só tenho uns minutos: bloco de {Math.min(5, fila.length)} (~{Math.min(5, fila.length) * MINUTOS_POR_QUESTAO} min)
            </button>
          </>
        ) : (
          <p className="done">
            Fila de hoje concluída. {plan.novas.length === 0 && data.cards.length >= data.questions.length
              ? 'Você já viu todas as questões do banco: importe mais para continuar avançando.'
              : 'Volte amanhã, ou aumente o limite de novas em Ajustes.'}
          </p>
        )}
        {plan.revisoesAdiadas > 0 && (
          <p className="muted small">{plan.revisoesAdiadas} revisões vencidas ficaram para amanhã (teto diário).</p>
        )}
      </section>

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
                <span className="tag">{AREAS[t.topic.area]}</span>
              </div>
              <div className="bar">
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

function Header({ dias, prova, especialidade }: { dias: number; prova: string; especialidade: string }) {
  return (
    <header className="page-head">
      <h1>Hoje</h1>
      <p className="muted">
        {prova} · {especialidade} ·{' '}
        <strong>{dias > 0 ? `${dias} dias para a prova` : dias === 0 ? 'a prova é hoje!' : 'prova realizada'}</strong>
      </p>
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
