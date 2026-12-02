import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import { useStudyData } from '../hooks';
import type { AreaId } from '../types';

type Status = 'todas' | 'novas' | 'vistas' | 'erradas';

export default function Questoes() {
  const data = useStudyData();
  const nav = useNavigate();
  const [area, setArea] = useState<AreaId | ''>('');
  const [tema, setTema] = useState('');
  const [status, setStatus] = useState<Status>('todas');
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);

  const ultima = useMemo(() => {
    const m = new Map<string, boolean>();
    if (data) for (const a of [...data.attempts].sort((x, y) => x.em - y.em)) m.set(a.questionId, a.correta);
    return m;
  }, [data]);

  const filtradas = useMemo(() => {
    if (!data) return [];
    const b = busca.trim().toLowerCase();
    return data.questions.filter((q) => {
      if (area && q.area !== area) return false;
      if (tema && q.topicId !== tema) return false;
      if (status === 'novas' && ultima.has(q.id)) return false;
      if (status === 'vistas' && !ultima.has(q.id)) return false;
      if (status === 'erradas' && ultima.get(q.id) !== false) return false;
      if (b && !q.enunciado.toLowerCase().includes(b) && !(q.subtema ?? '').toLowerCase().includes(b)) return false;
      return true;
    });
  }, [data, area, tema, status, busca, ultima]);

  if (!data) return <p className="muted">Carregando…</p>;

  const temas = data.topics.filter((t) => !area || t.area === area).sort((a, b) => a.nome.localeCompare(b.nome));
  const bloco = filtradas.filter((q) => !q.anulada).slice(0, 20);

  return (
    <>
      <header className="page-head">
        <h1>Questões</h1>
        <p className="muted">{data.questions.length} no banco</p>
      </header>

      <section className="card filters">
        <select value={area} onChange={(e) => { setArea(e.target.value as AreaId | ''); setTema(''); }} aria-label="Área">
          <option value="">Todas as áreas</option>
          {AREA_IDS.map((a) => <option key={a} value={a}>{AREAS[a]}</option>)}
        </select>
        <select value={tema} onChange={(e) => setTema(e.target.value)} aria-label="Tema">
          <option value="">Todos os temas</option>
          {temas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Situação">
          <option value="todas">Todas</option>
          <option value="novas">Nunca feitas</option>
          <option value="vistas">Já feitas</option>
          <option value="erradas">Errei na última vez</option>
        </select>
        <input type="search" placeholder="Buscar no enunciado…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button
          className="btn primary"
          disabled={bloco.length === 0}
          onClick={() => nav('/sessao', { state: { ids: bloco.map((q) => q.id), titulo: 'Bloco personalizado' } })}
        >
          Estudar {bloco.length} {bloco.length === 1 ? 'questão' : 'questões'} deste filtro
        </button>
      </section>

      <p className="muted small">{filtradas.length} encontradas</p>
      <ul className="qlist">
        {filtradas.slice(0, 200).map((q) => {
          const u = ultima.get(q.id);
          return (
            <li key={q.id} className={q.anulada ? 'anulada' : ''}>
              <button className="qrow" onClick={() => setAberta(aberta === q.id ? null : q.id)}>
                <span className={`dot ${u === undefined ? '' : u ? 'ok' : 'nok'}`} aria-label={u === undefined ? 'nunca feita' : u ? 'acertou' : 'errou'} />
                <span className="qtext">
                  <span className="muted small">
                    {data.topicById.get(q.topicId)?.nome} · {q.instituicao} {q.ano ?? ''}
                    {q.anulada ? ' · anulada' : ''}
                  </span>
                  <span>{aberta === q.id ? q.enunciado : q.enunciado.slice(0, 140) + (q.enunciado.length > 140 ? '…' : '')}</span>
                </span>
              </button>
              {aberta === q.id && (
                <div className="qdetail">
                  <ol className="alts compact">
                    {Object.entries(q.alternativas).map(([L, t]) => (
                      <li key={L} className={L === q.gabarito ? 'certa' : ''}><strong>{L})</strong> {t}</li>
                    ))}
                  </ol>
                  {q.comentario && <div className="comentario">{q.comentario}</div>}
                  <div className="row">
                    <button className="btn small" onClick={() => db.questions.update(q.id, { anulada: !q.anulada })}>
                      {q.anulada ? 'Desmarcar anulada' : 'Marcar como anulada'}
                    </button>
                    <button
                      className="btn small danger"
                      onClick={async () => {
                        if (!confirm('Excluir esta questão e o histórico dela?')) return;
                        await db.transaction('rw', db.questions, db.cards, db.attempts, async () => {
                          await db.questions.delete(q.id);
                          await db.cards.delete(q.id);
                          await db.attempts.where('questionId').equals(q.id).delete();
                        });
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {filtradas.length > 200 && <p className="muted small">Mostrando as primeiras 200. Refine os filtros.</p>}
    </>
  );
}
