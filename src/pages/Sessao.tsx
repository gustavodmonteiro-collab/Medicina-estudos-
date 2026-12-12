import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Figura from '../components/Figura';
import { recordAnswer, refineAnswer, type Registro } from '../db';
import { AREAS } from '../data/taxonomy';
import { useStudyData } from '../hooks';
import { buildToday } from '../lib/today';
import type { Confianca, Letra, Question, TipoErro } from '../types';

interface SessionState {
  ids: string[];
  titulo: string;
}

const CONFIANCA: { v: Confianca; label: string }[] = [
  { v: 'chutei', label: 'Chutei' },
  { v: 'ok', label: 'Sabia' },
  { v: 'facil', label: 'Fácil demais' },
];

const ERROS: { v: TipoErro; label: string }[] = [
  { v: 'conteudo', label: 'Não sabia o conteúdo' },
  { v: 'leitura', label: 'Li errado / distração' },
  { v: 'duvida-entre-duas', label: 'Fiquei entre duas' },
];

export default function Sessao() {
  const data = useStudyData();
  const location = useLocation();
  const nav = useNavigate();

  // A lista da sessão é fixada ao abrir (não muda enquanto você responde).
  const [sessao, setSessao] = useState<SessionState | null>(() => (location.state as SessionState) ?? null);
  useEffect(() => {
    if (!sessao && data) {
      const p = buildToday({ ...data, now: new Date() });
      setSessao({ ids: [...p.revisoes, ...p.novas].map((x) => x.questionId), titulo: 'Fila de hoje' });
    }
  }, [sessao, data]);

  const questoes = useMemo(
    () => (sessao && data ? sessao.ids.map((id) => data.questionById.get(id)).filter((q): q is Question => !!q) : []),
    [sessao, data],
  );

  const [idx, setIdx] = useState(0);
  const [resultados, setResultados] = useState<boolean[]>([]);

  if (!data || !sessao) return <p className="muted">Carregando…</p>;

  if (questoes.length === 0) {
    return (
      <section className="card">
        <h2>Nada para estudar agora</h2>
        <Link className="btn" to="/">Voltar</Link>
      </section>
    );
  }

  if (idx >= questoes.length) {
    const acertos = resultados.filter(Boolean).length;
    return (
      <section className="card center">
        <h2>{sessao.titulo}: concluído</h2>
        <p className="big-number">
          {acertos}/{resultados.length}
        </p>
        <p className="muted">{resultados.length ? Math.round((acertos / resultados.length) * 100) : 0}% de acerto</p>
        <div className="stack">
          <button className="btn primary" onClick={() => nav('/')}>Voltar para Hoje</button>
          <Link className="btn" to="/desempenho">Ver desempenho</Link>
        </div>
      </section>
    );
  }

  const q = questoes[idx];
  return (
    <>
      <div className="session-top">
        <button className="link" onClick={() => nav(-1)} aria-label="Sair da sessão">✕ Sair</button>
        <span className="muted small">
          {sessao.titulo} · {idx + 1}/{questoes.length}
        </span>
      </div>
      <div className="progress"><span style={{ width: `${(idx / questoes.length) * 100}%` }} /></div>
      <QuestionView
        key={q.id + idx}
        q={q}
        temaNome={data.topicById.get(q.topicId)?.nome ?? q.topicId}
        jaVista={data.cards.some((c) => c.questionId === q.id)}
        onDone={(correta) => {
          setResultados((r) => [...r, correta]);
          setIdx((i) => i + 1);
          window.scrollTo(0, 0);
        }}
        onSkip={() => setIdx((i) => i + 1)}
      />
    </>
  );
}

function QuestionView({
  q,
  temaNome,
  jaVista,
  onDone,
  onSkip,
}: {
  q: Question;
  temaNome: string;
  jaVista: boolean;
  onDone: (correta: boolean) => void;
  onSkip: () => void;
}) {
  const [marcada, setMarcada] = useState<Letra | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const inicio = useRef(Date.now());
  const tempo = useRef(0);
  const letras = (Object.keys(q.alternativas) as Letra[]).sort();
  const correta = marcada === q.gabarito;

  const registro = useRef<Promise<Registro> | null>(null);

  // A resposta é gravada já ao revelar o gabarito (acerto conta como "Sabia"),
  // para não se perder se você sair da sessão antes de classificar.
  const revelar = () => {
    if (!marcada || revelada) return;
    tempo.current = (Date.now() - inicio.current) / 1000;
    setRevelada(true);
    registro.current = recordAnswer({ question: q, marcada, tempoSeg: tempo.current, confianca: marcada === q.gabarito ? 'ok' : undefined });
  };

  const finalizar = async (extra: { confianca?: Confianca; tipoErro?: TipoErro }) => {
    if (!marcada || salvando || !registro.current) return;
    setSalvando(true);
    const reg = await registro.current;
    if (extra.tipoErro || (extra.confianca && extra.confianca !== 'ok')) await refineAnswer(reg, extra);
    onDone(correta);
  };

  // Atalhos de teclado: A–E marcam, Enter responde, 1–3 classificam.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (revelada) {
        const i = Number(e.key) - 1;
        const opcoes = correta ? CONFIANCA.map((c) => ({ confianca: c.v })) : ERROS.map((c) => ({ tipoErro: c.v }));
        if (i >= 0 && i < opcoes.length) finalizar(opcoes[i]);
        return;
      }
      const L = e.key.toUpperCase() as Letra;
      if (letras.includes(L)) setMarcada(L);
      if (e.key === 'Enter') revelar();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  return (
    <article className="card question">
      <div className="q-meta">
        <span className={`tag area-${q.area}`}>{AREAS[q.area]}</span>
        <span className="tag">{temaNome}</span>
        <span className="tag subtle">
          {q.instituicao}
          {q.ano ? ` ${q.ano}` : ''}
        </span>
        {jaVista && <span className="tag review">revisão</span>}
      </div>
      <p className="enunciado">{q.enunciado}</p>
      <Figura chave={q.imagem} />
      <ol className="alts">
        {letras.map((L) => {
          let cls = 'alt';
          if (marcada === L) cls += ' marcada';
          if (revelada && L === q.gabarito) cls += ' certa';
          if (revelada && marcada === L && L !== q.gabarito) cls += ' errada';
          return (
            <li key={L}>
              <button className={cls} disabled={revelada} onClick={() => setMarcada(L)} aria-pressed={marcada === L}>
                <span className="letra">{L}</span>
                <span>{q.alternativas[L]}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {!revelada ? (
        <div className="row">
          <button className="btn" onClick={onSkip}>Pular</button>
          <button className="btn primary grow" disabled={!marcada} onClick={revelar}>Responder</button>
        </div>
      ) : (
        <div className="feedback">
          <p className={correta ? 'ok' : 'nok'}>
            {correta ? '✓ Correta' : `✗ Incorreta: gabarito ${q.gabarito}`}
            <span className="muted small"> · {Math.round(tempo.current)} s</span>
          </p>
          {q.comentario && <div className="comentario">{q.comentario}</div>}
          <p className="muted small">
            {correta ? 'Como foi? (isso ajusta quando a questão volta)' : 'Por que você errou? (alimenta seu padrão de erros)'}
          </p>
          <div className="choices">
            {correta
              ? CONFIANCA.map((c) => (
                  <button key={c.v} className="btn" disabled={salvando} onClick={() => finalizar({ confianca: c.v })}>
                    {c.label}
                  </button>
                ))
              : ERROS.map((c) => (
                  <button key={c.v} className="btn" disabled={salvando} onClick={() => finalizar({ tipoErro: c.v })}>
                    {c.label}
                  </button>
                ))}
          </div>
        </div>
      )}
    </article>
  );
}
