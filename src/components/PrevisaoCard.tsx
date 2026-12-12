import { useMemo } from 'react';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import type { StudyData } from '../hooks';
import { evolucaoSemanal, preverNota, PREVISAO_CONFIG } from '../lib/previsao';

const p100 = (x: number) => Math.round(x * 100);

/** Linha da nota prevista nas últimas semanas. */
function Evolucao({ pontos }: { pontos: { fim: number; nota: number | null }[] }) {
  const W = 320;
  const H = 110;
  const pad = { l: 28, r: 8, t: 10, b: 20 };
  const validos = pontos.map((p, i) => ({ ...p, i })).filter((p) => p.nota !== null) as { fim: number; nota: number; i: number }[];
  if (validos.length < 2) return <p className="muted small">A evolução semanal aparece depois de duas semanas com questões feitas.</p>;
  const notas = validos.map((p) => p.nota);
  const lo = Math.max(0, Math.floor((Math.min(...notas) - 0.05) * 10) / 10);
  const hi = Math.min(1, Math.ceil((Math.max(...notas) + 0.05) * 10) / 10);
  const x = (i: number) => pad.l + (i / (pontos.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
  const d = validos.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.nota).toFixed(1)}`).join(' ');
  const ult = validos[validos.length - 1];
  const delta = ult.nota - validos[0].nota;
  return (
    <figure className="evolucao">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Nota prevista nas últimas ${pontos.length} semanas: de ${p100(validos[0].nota)}% para ${p100(ult.nota)}%`}>
        {[lo, (lo + hi) / 2, hi].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} className="grid" />
            <text x={pad.l - 4} y={y(g) + 3} textAnchor="end" className="axis">{p100(g)}</text>
          </g>
        ))}
        <path d={`${d} L${x(ult.i)},${H - pad.b} L${x(validos[0].i)},${H - pad.b} Z`} className="area" />
        <path d={d} className="line" />
        {validos.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.nota)} r={p === ult ? 4 : 2.5} className="pt" />)}
        <text x={pad.l} y={H - 4} className="axis">{pontos.length} sem. atrás</text>
        <text x={W - pad.r} y={H - 4} textAnchor="end" className="axis">hoje</text>
      </svg>
      <figcaption className="small">
        <span className={delta >= 0 ? 'ok' : 'nok'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(p100(delta))} pontos</span>
        <span className="muted"> desde {new Date(validos[0].fim).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</span>
      </figcaption>
    </figure>
  );
}

export default function PrevisaoCard({ data, now, compacto = false }: { data: StudyData; now: Date; compacto?: boolean }) {
  const prev = useMemo(() => preverNota(data.topics, data.attempts, data.settings, data.questions, now.getTime()), [data, now]);
  const evo = useMemo(
    () => (compacto ? [] : evolucaoSemanal(data.topics, data.attempts, data.settings, data.questions, now)),
    [data, now, compacto],
  );

  if (!prev) {
    const feitas = new Set(data.attempts.map((a) => a.questionId)).size;
    return (
      <section className="card previsao vazia">
        <p className="eyebrow">Previsão de nota</p>
        <p className="muted small">
          Faça mais {PREVISAO_CONFIG.minTentativas - feitas} questões inéditas para a plataforma estimar sua nota no {data.settings.provaNome}.
        </p>
        <div className="bar"><span style={{ width: `${(feitas / PREVISAO_CONFIG.minTentativas) * 100}%` }} /></div>
      </section>
    );
  }

  return (
    <section className="card previsao">
      <p className="eyebrow">Previsão de nota · {data.settings.provaNome}</p>
      <div className="previsao-head">
        <span className="previsao-n">{p100(prev.nota)}<small>%</small></span>
        <span className="muted small">
          provável entre <strong>{p100(prev.min)}%</strong> e <strong>{p100(prev.max)}%</strong>
          <br />
          base: {prev.questoes} questões inéditas · cobre {p100(prev.cobertura)}% da prova
        </span>
      </div>
      <div className="faixa" aria-hidden="true">
        <span className="faixa-int" style={{ left: `${prev.min * 100}%`, width: `${(prev.max - prev.min) * 100}%` }} />
        <span className="faixa-pt" style={{ left: `${prev.nota * 100}%` }} />
      </div>
      {!compacto && (
        <>
          <Evolucao pontos={evo} />
          <ul className="previsao-areas">
            {AREA_IDS.map((a) => {
              const x = prev.porArea[a];
              if (!x) return null;
              return (
                <li key={a}>
                  <span className={`area-dot area-${a}`} />
                  <span>{AREAS[a]}</span>
                  <span className="muted small">{x.questoes} q.</span>
                  <strong>{p100(x.nota)}%</strong>
                </li>
              );
            })}
          </ul>
          <p className="muted small">
            Considera só a primeira vez que você respondeu cada questão (como na prova), com mais peso para as respostas
            recentes e a incidência real de cada tema. Áreas com poucas questões ficam perto da sua média geral — a
            faixa estreita conforme você resolve mais.
          </p>
        </>
      )}
    </section>
  );
}
