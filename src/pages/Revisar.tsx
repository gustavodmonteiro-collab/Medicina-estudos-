import { useMemo, useState } from 'react';
import { Rating, type Grade } from 'ts-fsrs';
import ConfirmButton from '../components/ConfirmButton';
import Icon from '../components/Icon';
import { criarFlashDosErros, deleteFlash, reviewFlash, updateFlash } from '../db';
import { AREAS } from '../data/taxonomy';
import { useNow, useStudyData } from '../hooks';
import { makeScheduler } from '../lib/srs';
import type { Flashcard } from '../types';

const NOTAS: { g: Grade; label: string; cls: string }[] = [
  { g: Rating.Again, label: 'Errei', cls: 'nok' },
  { g: Rating.Hard, label: 'Difícil', cls: 'warn' },
  { g: Rating.Good, label: 'Bom', cls: 'ok' },
  { g: Rating.Easy, label: 'Fácil', cls: 'easy' },
];

/** "10 min", "3 d", "2 meses". */
export function intervalo(de: Date, ate: Date): string {
  const min = Math.max(1, Math.round((ate.getTime() - de.getTime()) / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} d`;
  const m = Math.round(d / 30);
  return m < 12 ? `${m} ${m === 1 ? 'mês' : 'meses'}` : `${Math.round(m / 12)} a`;
}

export default function Revisar() {
  const data = useStudyData();
  const now = useNow(30_000);
  const [virado, setVirado] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const [lista, setLista] = useState(false);
  const [msg, setMsg] = useState('');

  const vencidos = useMemo(
    () => (data?.flashcards ?? []).filter((f) => f.card.due.getTime() <= now.getTime()).sort((a, b) => a.card.due.getTime() - b.card.due.getTime()),
    [data, now],
  );
  const semFlash = useMemo(() => {
    if (!data) return 0;
    const ultima = new Map<string, boolean>();
    for (const a of [...data.attempts].sort((x, y) => x.em - y.em)) ultima.set(a.questionId, a.correta);
    const tem = new Set(data.flashcards.map((f) => f.questionId));
    return [...ultima].filter(([id, ok]) => !ok && !tem.has(id) && data.questionById.has(id)).length;
  }, [data]);

  if (!data) return <p className="muted">Carregando…</p>;

  const atual = vencidos[0];
  const total = data.flashcards.length;
  const proximo = data.flashcards.reduce<Date | null>((m, f) => (!m || f.card.due < m ? f.card.due : m), null);
  const previa = atual ? makeScheduler(data.settings.retencaoAlvo).repeat(atual.card, now) : null;

  const responder = async (g: Grade) => {
    if (!atual) return;
    await reviewFlash(atual.questionId, g);
    setVirado(false);
    setFeitos((n) => n + 1);
  };

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">Flashcards</p>
        <h1>Revisar erros</h1>
        <p className="muted">Cada questão que você erra vira um cartão com o ponto-chave. Revise no momento certo para não errar de novo.</p>
      </header>

      {semFlash > 0 && (
        <section className="card callout">
          <p><strong>{semFlash}</strong> {semFlash === 1 ? 'questão errada ainda não tem' : 'questões erradas ainda não têm'} flashcard.</p>
          <button className="btn small primary" onClick={async () => setMsg(`${await criarFlashDosErros()} flashcards criados.`)}>
            Criar agora
          </button>
          {msg && <p className="muted small">{msg}</p>}
        </section>
      )}

      {atual ? (
        <section className="card flash-card">
          <div className="flash-top">
            <span className={`tag area-${atual.area}`}>{data.topicById.get(atual.topicId)?.nome ?? AREAS[atual.area]}</span>
            <span className="muted small">{vencidos.length} para hoje{feitos ? ` · ${feitos} feitos` : ''}</span>
          </div>
          <p className="flash-frente">{atual.frente}</p>
          {virado ? (
            <>
              <div className="flash-verso">{atual.verso}</div>
              <div className="notas">
                {NOTAS.map((n) => (
                  <button key={n.g} className={`btn nota ${n.cls}`} onClick={() => responder(n.g)}>
                    {n.label}
                    {previa && <span className="small">{intervalo(now, previa[n.g].card.due)}</span>}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className="btn primary big" onClick={() => setVirado(true)}>Mostrar resposta</button>
          )}
        </section>
      ) : (
        <section className="card empty">
          <Icon name="check" size={36} />
          <h2>{total === 0 ? 'Nenhum flashcard ainda' : 'Tudo revisado por agora'}</h2>
          <p className="muted">
            {total === 0
              ? 'Quando você errar uma questão, o ponto-chave dela aparece aqui.'
              : proximo
                ? `Próximo cartão em ${intervalo(now, proximo)}. ${feitos ? `Você revisou ${feitos} agora.` : ''}`
                : ''}
          </p>
        </section>
      )}

      {total > 0 && (
        <section className="card">
          <button className="row-btn" onClick={() => setLista(!lista)} aria-expanded={lista}>
            <span>Todos os flashcards ({total})</span>
            <Icon name={lista ? 'up' : 'down'} />
          </button>
          {lista && (
            <ul className="flash-lista">
              {[...data.flashcards].sort((a, b) => b.criadoEm - a.criadoEm).map((f) => (
                <FlashItem key={f.questionId} f={f} tema={data.topicById.get(f.topicId)?.nome ?? ''} quando={intervalo(now, f.card.due)} vencido={f.card.due <= now} />
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function FlashItem({ f, tema, quando, vencido }: { f: Flashcard; tema: string; quando: string; vencido: boolean }) {
  const [edit, setEdit] = useState(false);
  const [frente, setFrente] = useState(f.frente);
  const [verso, setVerso] = useState(f.verso);
  return (
    <li>
      <div className="muted small">{tema} · {vencido ? 'para hoje' : `em ${quando}`}</div>
      {edit ? (
        <div className="stack">
          <textarea className="plain" rows={3} value={frente} onChange={(e) => setFrente(e.target.value)} aria-label="Frente" />
          <textarea className="plain" rows={4} value={verso} onChange={(e) => setVerso(e.target.value)} aria-label="Verso" />
          <div className="row tight">
            <button className="btn small primary" onClick={async () => { await updateFlash(f.questionId, { frente, verso }); setEdit(false); }}>Salvar</button>
            <button className="btn small" onClick={() => setEdit(false)}>Cancelar</button>
          </div>
        </div>
      ) : (
        <>
          <p><strong>{f.frente}</strong></p>
          <p className="muted pre">{f.verso}</p>
          <div className="row tight">
            <button className="btn small" onClick={() => setEdit(true)}>Editar</button>
            <ConfirmButton className="btn small danger" pergunta="Excluir este flashcard?" onConfirm={() => deleteFlash(f.questionId)}>Excluir</ConfirmButton>
          </div>
        </>
      )}
    </li>
  );
}
