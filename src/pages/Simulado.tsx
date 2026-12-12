import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Figura from '../components/Figura';
import { recordAnswer } from '../db';
import { AREAS } from '../data/taxonomy';
import { pct, useNow, useStudyData, type StudyData } from '../hooks';
import { corrigir, MINUTOS_POR_QUESTAO_SIMULADO, montarSimulado, provasDisponiveis } from '../lib/simulado';
import type { Letra, Question } from '../types';

interface Andamento {
  titulo: string;
  ids: string[];
  respostas: Record<string, Letra>;
  marcadas: string[]; // "voltar depois"
  fim: number; // horário-limite (ms)
  idx: number;
}

interface Entregue {
  titulo: string;
  ids: string[];
  respostas: Record<string, Letra>;
  minutos: number;
}

const CHAVE = 'residencia-simulado';

// O progresso fica no aparelho para sobreviver a um recarregamento no meio da prova.
function lerAndamento(): Andamento | null {
  try {
    const s = localStorage.getItem(CHAVE);
    return s ? (JSON.parse(s) as Andamento) : null;
  } catch {
    return null;
  }
}
function gravarAndamento(a: Andamento | null) {
  try {
    if (a) localStorage.setItem(CHAVE, JSON.stringify(a));
    else localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento: o simulado segue só em memória */
  }
}

function relogio(ms: number): string {
  const t = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Simulado() {
  const data = useStudyData();
  const [andamento, setAndamento] = useState<Andamento | null>(() => lerAndamento());
  const [entregue, setEntregue] = useState<Entregue | null>(null);

  const atualizar = (a: Andamento | null) => {
    setAndamento(a);
    gravarAndamento(a);
  };

  if (!data) return <p className="muted">Carregando…</p>;

  if (entregue) return <Resultado e={entregue} questionById={data.questionById} onNovo={() => setEntregue(null)} />;

  if (andamento) {
    return (
      <Prova
        a={andamento}
        questionById={data.questionById}
        onChange={atualizar}
        onEntregar={async (a) => {
          atualizar(null); // tira do armazenamento antes de gravar, para não gravar duas vezes
          const questoes = a.ids.map((id) => data.questionById.get(id)).filter((q): q is Question => !!q);
          const minutos = Math.round((a.ids.length * MINUTOS_POR_QUESTAO_SIMULADO * 60_000 - Math.max(0, a.fim - Date.now())) / 60_000);
          const porQuestao = (minutos * 60) / Math.max(1, Object.keys(a.respostas).length);
          for (const q of questoes) {
            const m = a.respostas[q.id];
            if (m) await recordAnswer({ question: q, marcada: m, tempoSeg: porQuestao });
          }
          setEntregue({ titulo: a.titulo, ids: a.ids, respostas: a.respostas, minutos });
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <Config
      data={data}
      onStart={(titulo, ids) =>
        atualizar({ titulo, ids, respostas: {}, marcadas: [], idx: 0, fim: Date.now() + ids.length * MINUTOS_POR_QUESTAO_SIMULADO * 60_000 })
      }
    />
  );
}

function Config({ data, onStart }: { data: StudyData; onStart: (titulo: string, ids: string[]) => void }) {
  const provas = useMemo(() => provasDisponiveis(data.questions), [data.questions]);
  const [fonte, setFonte] = useState('misto');
  const [n, setN] = useState(50);
  const [soNovas, setSoNovas] = useState(true);
  const total = data.questions.filter((q) => !q.anulada).length;
  const tamanho = fonte === 'misto' ? Math.min(n, total) : (provas.find((p) => p.chave === fonte)?.n ?? 0);
  const minutos = tamanho * MINUTOS_POR_QUESTAO_SIMULADO;

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">Modo prova</p>
        <h1>Simulado</h1>
        <p className="muted">Prova cronometrada, sem gabarito até o fim, como no dia.</p>
      </header>
      {total < 20 ? (
        <p className="card muted">Carregue as provas oficiais em Importar para fazer simulados.</p>
      ) : (
        <section className="card form">
          <label htmlFor="fonte">Prova
            <select id="fonte" value={fonte} onChange={(e) => setFonte(e.target.value)}>
              <option value="misto">Misto: sorteio entre todas as provas</option>
              {provas.map((p) => <option key={p.chave} value={p.chave}>Refazer {p.chave} ({p.n} questões)</option>)}
            </select>
          </label>
          {fonte === 'misto' && (
            <>
              <label htmlFor="n">Número de questões
                <select id="n" value={n} onChange={(e) => setN(Number(e.target.value))}>
                  {[20, 50, 100].map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
                <span className="muted small">Distribuídas pelo peso das áreas (Ajustes).</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={soNovas} onChange={(e) => setSoNovas(e.target.checked)} />
                Priorizar questões que nunca fiz
              </label>
            </>
          )}
          <p className="small">
            <strong>{tamanho} questões</strong> · {relogio(minutos * 60_000).slice(0, -3).replace(':', 'h')}min
            <span className="muted"> ({MINUTOS_POR_QUESTAO_SIMULADO} min por questão, como no ENAMED)</span>
          </p>
          <button className="btn primary big" disabled={tamanho === 0} onClick={() => {
            const ids = montarSimulado(data.questions, data.attempts, data.settings.pesoAreas, { fonte, n, soNovas });
            onStart(fonte === 'misto' ? `Simulado misto (${ids.length})` : fonte, ids);
          }}>Começar simulado</button>
          <p className="muted small">
            Ao entregar, as respostas entram no seu histórico e na repetição espaçada. Se fechar o app, o simulado continua de onde parou.
          </p>
        </section>
      )}
    </>
  );
}

function Prova({ a, questionById, onChange, onEntregar }: {
  a: Andamento;
  questionById: Map<string, Question>;
  onChange: (a: Andamento) => void;
  onEntregar: (a: Andamento) => Promise<void>;
}) {
  const now = useNow(1000);
  const [grade, setGrade] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [entregando, setEntregando] = useState(false);
  const restante = a.fim - now.getTime();
  const q = questionById.get(a.ids[a.idx]);
  const respondidas = a.ids.filter((id) => a.respostas[id]).length;

  const entregar = async () => {
    if (entregando) return;
    setEntregando(true);
    await onEntregar(a);
  };
  // Tempo esgotado: entrega automaticamente.
  const entregou = useRef(false);
  useEffect(() => {
    if (restante <= 0 && !entregou.current) {
      entregou.current = true;
      entregar();
    }
  });

  const ir = (idx: number) => {
    onChange({ ...a, idx: Math.max(0, Math.min(a.ids.length - 1, idx)) });
    setGrade(false);
    window.scrollTo(0, 0);
  };
  const marcadaDepois = q ? a.marcadas.includes(q.id) : false;

  return (
    <>
      <div className="session-top">
        <span className={`simu-clock ${restante < 10 * 60_000 ? 'nok' : ''}`} aria-label="Tempo restante">⏱ {relogio(restante)}</span>
        <button className="link" onClick={() => setGrade(!grade)}>{respondidas}/{a.ids.length} respondidas ▾</button>
      </div>
      <div className="progress"><span style={{ width: `${(respondidas / a.ids.length) * 100}%` }} /></div>

      {grade && (
        <section className="card">
          <div className="simu-grid">
            {a.ids.map((id, i) => (
              <button key={id} onClick={() => ir(i)}
                className={`simu-cell${a.respostas[id] ? ' feita' : ''}${a.marcadas.includes(id) ? ' depois' : ''}${i === a.idx ? ' atual' : ''}`}>
                {i + 1}
              </button>
            ))}
          </div>
          <p className="muted small">Preenchida = respondida · borda laranja = voltar depois.</p>
        </section>
      )}

      {q ? (
        <article className="card question">
          <div className="q-meta">
            <span className="tag subtle">{a.titulo} · questão {a.idx + 1}</span>
          </div>
          <p className="enunciado">{q.enunciado}</p>
          <Figura chave={q.imagem} />
          <ol className="alts">
            {(Object.keys(q.alternativas) as Letra[]).sort().map((L) => (
              <li key={L}>
                <button className={`alt${a.respostas[q.id] === L ? ' marcada' : ''}`} aria-pressed={a.respostas[q.id] === L}
                  onClick={() => onChange({ ...a, respostas: { ...a.respostas, [q.id]: L } })}>
                  <span className="letra">{L}</span>
                  <span>{q.alternativas[L]}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="row">
            <button className="btn" disabled={a.idx === 0} onClick={() => ir(a.idx - 1)}>‹ Anterior</button>
            <button className={`btn small${marcadaDepois ? ' depois-on' : ''}`} onClick={() => onChange({
              ...a, marcadas: marcadaDepois ? a.marcadas.filter((x) => x !== q.id) : [...a.marcadas, q.id],
            })}>{marcadaDepois ? '★ Voltar depois' : '☆ Voltar depois'}</button>
            <button className="btn primary grow" disabled={a.idx === a.ids.length - 1} onClick={() => ir(a.idx + 1)}>Próxima ›</button>
          </div>
        </article>
      ) : (
        <p className="card muted">Questão não encontrada no banco (foi excluída?).</p>
      )}

      {!confirmar ? (
        <button className="btn big" onClick={() => setConfirmar(true)}>Entregar simulado</button>
      ) : (
        <div className="confirm">
          <span>
            Entregar agora? {a.ids.length - respondidas > 0 ? `${a.ids.length - respondidas} questões em branco.` : 'Todas respondidas.'}
          </span>
          <div className="row tight">
            <button className="btn small" onClick={() => setConfirmar(false)}>Continuar prova</button>
            <button className="btn small danger-solid" disabled={entregando} onClick={entregar}>{entregando ? 'Corrigindo…' : 'Sim, entregar'}</button>
          </div>
        </div>
      )}
    </>
  );
}

function Resultado({ e, questionById, onNovo }: { e: Entregue; questionById: Map<string, Question>; onNovo: () => void }) {
  const nav = useNavigate();
  const questoes = e.ids.map((id) => questionById.get(id)).filter((q): q is Question => !!q);
  const r = corrigir(questoes, e.respostas);
  const [aberta, setAberta] = useState<string | null>(null);

  return (
    <>
      <header className="page-head"><h1>{e.titulo}: resultado</h1></header>
      <section className="card center">
        <p className="big-number">{r.acertos}/{r.total}</p>
        <p className="muted">
          {pct(r.total ? r.acertos / r.total : 0)} de acerto · {r.brancos} em branco · {e.minutos} min
        </p>
      </section>
      <section className="card">
        <h2>Por área</h2>
        <table className="table">
          <thead><tr><th>Área</th><th>Acertos</th><th>%</th></tr></thead>
          <tbody>
            {r.porArea.map((x) => (
              <tr key={x.area}>
                <td>{AREAS[x.area]}</td>
                <td>{x.acertos}/{x.total}</td>
                <td><div className="bar inline"><span style={{ width: `${(x.acertos / x.total) * 100}%` }} /></div>{pct(x.acertos / x.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="stack">
        {r.erradas.length > 0 && (
          <button className="btn primary" onClick={() => nav('/sessao', { state: { ids: r.erradas, titulo: 'Erros do simulado' } })}>
            Refazer as {r.erradas.length} que errei
          </button>
        )}
        <button className="btn" onClick={onNovo}>Novo simulado</button>
      </div>
      <section className="card">
        <h2>Gabarito</h2>
        <ul className="qlist">
          {questoes.map((q, i) => {
            const m = e.respostas[q.id];
            const ok = m === q.gabarito;
            return (
              <li key={q.id}>
                <button className="qrow" onClick={() => setAberta(aberta === q.id ? null : q.id)}>
                  <span className={`dot ${!m ? '' : ok ? 'ok' : 'nok'}`} />
                  <span className="qtext">
                    <span className="muted small">
                      {i + 1}. {AREAS[q.area]} · você: {m ?? '—'} · gabarito: {q.gabarito}
                    </span>
                    <span>{aberta === q.id ? q.enunciado : q.enunciado.slice(0, 110) + '…'}</span>
                  </span>
                </button>
                {aberta === q.id && (
                  <div className="qdetail">
                    <Figura chave={q.imagem} />
                    <ol className="alts compact">
                      {(Object.keys(q.alternativas) as Letra[]).sort().map((L) => (
                        <li key={L} className={L === q.gabarito ? 'certa' : ''}><strong>{L})</strong> {q.alternativas[L]}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
