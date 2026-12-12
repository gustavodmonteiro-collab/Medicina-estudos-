import { useMemo } from 'react';
import PrevisaoCard from '../components/PrevisaoCard';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import { pct, useNow, useStudyData, type StudyData } from '../hooks';
import { rankTopics } from '../lib/priority';
import { startOfDay } from '../lib/today';
import type { TipoErro } from '../types';

const ERRO_LABEL: Record<TipoErro, string> = {
  conteudo: 'Não sabia o conteúdo',
  leitura: 'Leitura / distração',
  'duvida-entre-duas': 'Dúvida entre duas',
};

/** O que mais cai: temas mais frequentes nas provas oficiais, por área. */
function RaioX({ data }: { data: StudyData }) {
  const porArea = useMemo(() => {
    const oficiais = data.questions.filter((q) => (q.instituicao === 'ENARE' || q.instituicao === 'ENAMED') && !q.anulada);
    return AREA_IDS.map((area) => {
      const xs = oficiais.filter((q) => q.area === area);
      const c = new Map<string, number>();
      for (const q of xs) c.set(q.topicId, (c.get(q.topicId) ?? 0) + 1);
      const temas = [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      return { area, n: xs.length, temas };
    }).filter((a) => a.n > 0);
  }, [data]);
  if (porArea.length === 0) return null;
  return (
    <section className="card">
      <h2>Raio-X: o que mais cai</h2>
      <p className="muted small">
        Temas mais frequentes nas provas oficiais carregadas (ENARE 2020–2024 e ENAMED 2025–2026). A fila usa essa incidência
        real, com peso maior para o ENAMED, o formato atual do acesso direto.
      </p>
      {porArea.map((a) => (
        <div key={a.area} className="raiox-area">
          <h3>{AREAS[a.area]} <span className="muted small">· {a.n} questões</span></h3>
          <ul className="raiox">
            {a.temas.map(([id, n]) => (
              <li key={id}>
                <span>{data.topicById.get(id)?.nome ?? id}</span>
                <div className={`bar inline area-${a.area}`}><span style={{ width: `${(n / a.temas[0][1]) * 100}%` }} /></div>
                <span className="muted small">{Math.round((n / a.n) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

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
    // Sequência de dias seguidos com estudo (hoje ainda pode estudar, então não quebra).
    const diasComEstudo = new Set(attempts.map((a) => startOfDay(new Date(a.em))));
    let streak = 0;
    let d = startOfDay(now);
    if (!diasComEstudo.has(d)) d = startOfDay(new Date(d - 12 * 3_600_000));
    while (diasComEstudo.has(d)) {
      streak++;
      d = startOfDay(new Date(d - 12 * 3_600_000));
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
      ranking: rankTopics(data.topics, data.attempts, data.cards, data.settings, now, data.questions),
    };
  }, [data, now]);

  if (!data || !stats) return <p className="muted">Carregando…</p>;
  if (stats.total === 0)
    return (
      <>
        <header className="page-head"><p className="eyebrow">Progresso</p><h1>Seu desempenho</h1></header>
        <p className="card muted">Resolva algumas questões e suas estatísticas aparecem aqui.</p>
        <RaioX data={data} />
      </>
    );

  const maxDia = Math.max(1, ...stats.dias.map((d) => d.n));
  const vistos = stats.ranking.filter((r) => r.tentativas > 0);

  return (
    <>
      <header className="page-head"><p className="eyebrow">Progresso</p><h1>Seu desempenho</h1></header>

      <PrevisaoCard data={data} now={now} />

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
                  <div className={`bar inline area-${a.area}`}><span style={{ width: `${(a.acc ?? 0) * 100}%` }} /></div>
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

      <RaioX data={data} />
    </>
  );
}
