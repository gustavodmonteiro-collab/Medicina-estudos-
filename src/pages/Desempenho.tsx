import { useMemo } from 'react';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import { pct, useNow, useStudyData } from '../hooks';
import { rankTopics } from '../lib/priority';
import { startOfDay } from '../lib/today';
import type { TipoErro } from '../types';

const ERRO_LABEL: Record<TipoErro, string> = {
  conteudo: 'Não sabia o conteúdo',
  leitura: 'Leitura / distração',
  'duvida-entre-duas': 'Dúvida entre duas',
};

export default function Desempenho() {
  const data = useStudyData();
  const now = useNow();

  const stats = useMemo(() => {
    if (!data) return null;
    const { attempts } = data;
    const total = attempts.length;
    const acertos = attempts.filter((a) => a.correta).length;
    const semana = startOfDay(now) - 6 * 86_400_000;
    const ult7 = attempts.filter((a) => a.em >= semana);

    // Últimos 14 dias: questões/dia
    const dias = Array.from({ length: 14 }, (_, i) => {
      const ini = startOfDay(now) - (13 - i) * 86_400_000;
      const doDia = attempts.filter((a) => a.em >= ini && a.em < ini + 86_400_000);
      return { ini, n: doDia.length, ok: doDia.filter((a) => a.correta).length };
    });
    let streak = 0;
    for (let i = dias.length - 1; i >= 0; i--) {
      if (dias[i].n > 0) streak++;
      else if (i === dias.length - 1) continue; // hoje ainda pode estudar
      else break;
    }

    const porArea = AREA_IDS.map((area) => {
      const xs = attempts.filter((a) => a.area === area);
      return { area, n: xs.length, acc: xs.length ? xs.filter((a) => a.correta).length / xs.length : null };
    });

    const erros = attempts.filter((a) => !a.correta);
    const porErro = (Object.keys(ERRO_LABEL) as TipoErro[]).map((t) => ({
      t,
      n: erros.filter((a) => a.tipoErro === t).length,
    }));
    const tempoMedio = total ? attempts.reduce((s, a) => s + a.tempoSeg, 0) / total : 0;

    return {
      total, acertos, ult7, dias, streak, porArea, porErro, nErros: erros.length, tempoMedio,
      ranking: rankTopics(data.topics, data.attempts, data.cards, data.settings, now),
    };
  }, [data, now]);

  if (!data || !stats) return <p className="muted">Carregando…</p>;
  if (stats.total === 0)
    return (
      <>
        <header className="page-head"><h1>Desempenho</h1></header>
        <p className="card muted">Resolva algumas questões e suas estatísticas aparecem aqui.</p>
      </>
    );

  const maxDia = Math.max(1, ...stats.dias.map((d) => d.n));
  const vistos = stats.ranking.filter((r) => r.tentativas > 0);

  return (
    <>
      <header className="page-head"><h1>Desempenho</h1></header>

      <section className="card kpis wrap">
        <div className="kpi"><span className="kpi-n">{stats.total}</span><span className="kpi-l">questões</span></div>
        <div className="kpi"><span className="kpi-n">{pct(stats.acertos / stats.total)}</span><span className="kpi-l">acerto geral</span></div>
        <div className="kpi"><span className="kpi-n">{stats.ult7.length}</span><span className="kpi-l">últimos 7 dias</span></div>
        <div className="kpi"><span className="kpi-n">{stats.streak}</span><span className="kpi-l">dias seguidos</span></div>
        <div className="kpi"><span className="kpi-n">{Math.round(stats.tempoMedio)}s</span><span className="kpi-l">por questão</span></div>
      </section>

      <section className="card">
        <h2>Questões por dia (14 dias)</h2>
        <div className="spark" role="img" aria-label="Questões por dia nos últimos 14 dias">
          {stats.dias.map((d) => (
            <div key={d.ini} className="spark-col" title={`${new Date(d.ini).toLocaleDateString('pt-BR')}: ${d.n} questões, ${d.ok} acertos`}>
              <span className="spark-bar" style={{ height: `${(d.n / maxDia) * 100}%` }} />
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Por grande área</h2>
        <table className="table">
          <thead><tr><th>Área</th><th>Feitas</th><th>Acerto</th></tr></thead>
          <tbody>
            {stats.porArea.map((a) => (
              <tr key={a.area}>
                <td>{AREAS[a.area]}</td>
                <td>{a.n}</td>
                <td>
                  <div className="bar inline"><span style={{ width: `${(a.acc ?? 0) * 100}%` }} /></div>
                  {pct(a.acc)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Padrão dos seus erros</h2>
        {stats.nErros === 0 ? <p className="muted">Nenhum erro registrado ainda.</p> : (
          <ul className="errs">
            {stats.porErro.map((e) => (
              <li key={e.t}>
                <span>{ERRO_LABEL[e.t]}</span>
                <div className="bar inline"><span style={{ width: `${(e.n / stats.nErros) * 100}%` }} /></div>
                <span className="muted">{e.n}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">
          Muitos erros de leitura → treine blocos cronometrados com atenção ao enunciado. Muita dúvida entre duas → revise
          os comentários das alternativas. Falta de conteúdo → o tema sobe na fila automaticamente.
        </p>
      </section>

      <section className="card">
        <h2>Temas estudados</h2>
        <table className="table">
          <thead><tr><th>Tema</th><th>Feitas</th><th>Acerto</th><th>Retenção</th></tr></thead>
          <tbody>
            {vistos.map((r) => (
              <tr key={r.topic.id}>
                <td>{r.topic.nome}<br /><span className="muted small">{AREAS[r.topic.area]}</span></td>
                <td>{r.tentativas}</td>
                <td>{pct(r.acuracia)}</td>
                <td>{pct(r.retencao)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">Acerto considera as últimas 30 tentativas de cada tema. Retenção = chance estimada (FSRS) de lembrar hoje.</p>
      </section>
    </>
  );
}
