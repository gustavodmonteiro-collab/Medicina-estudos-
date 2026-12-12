import type { AreaId, Attempt, Question, Settings, Topic } from '../types';
import { incidencias, raioX } from './priority';

/**
 * Previsão de nota: quanto você faria numa prova com a distribuição de temas
 * do ENARE, se fosse hoje.
 *
 * - Usa só a PRIMEIRA tentativa de cada questão (questão inédita = situação
 *   de prova; revisões infladas pela memória ficam de fora).
 * - Respostas recentes pesam mais (meia-vida de 45 dias).
 * - Acerto de cada tema é suavizado em direção à sua média geral, para que
 *   um tema com 2 questões não distorça a nota.
 * - Nota = Σ incidência do tema × acerto estimado do tema.
 */

export const PREVISAO_CONFIG = {
  meiaVidaDias: 45,
  /** Peso (em questões) da média geral na suavização de cada tema. */
  suavizacao: 4,
  /** Questões da prova (para a incerteza de amostragem). */
  questoesProva: 100,
  minTentativas: 20,
};

export interface Previsao {
  nota: number;
  /** Intervalo ~90%. */
  min: number;
  max: number;
  /** Fração da prova (por incidência) coberta por temas com ≥3 questões feitas. */
  cobertura: number;
  questoes: number;
  porArea: Record<AreaId, { nota: number; questoes: number }>;
}

const DIA = 86_400_000;

function primeiras(attempts: Attempt[]): Attempt[] {
  const m = new Map<string, Attempt>();
  for (const a of attempts) {
    const p = m.get(a.questionId);
    if (!p || a.em < p.em) m.set(a.questionId, a);
  }
  return [...m.values()];
}

export function preverNota(
  topics: Topic[],
  attempts: Attempt[],
  settings: Pick<Settings, 'pesoAreas'>,
  questions: Question[],
  ate: number = Date.now(),
): Previsao | null {
  const cfg = PREVISAO_CONFIG;
  const base = primeiras(attempts).filter((a) => a.em <= ate);
  if (base.length < cfg.minTentativas) return null;

  const inc = incidencias(topics, settings.pesoAreas, raioX(questions));
  const w = (a: Attempt) => Math.pow(0.5, (ate - a.em) / DIA / cfg.meiaVidaDias);

  let sw = 0;
  let sa = 0;
  const porTema = new Map<string, { w: number; a: number; n: number }>();
  for (const a of base) {
    const x = w(a);
    sw += x;
    sa += a.correta ? x : 0;
    const t = porTema.get(a.topicId) ?? { w: 0, a: 0, n: 0 };
    t.w += x;
    t.a += a.correta ? x : 0;
    t.n += 1;
    porTema.set(a.topicId, t);
  }
  const geral = sa / sw;
  const k = cfg.suavizacao;

  let nota = 0;
  let varTemas = 0;
  let cobertura = 0;
  let somaInc = 0;
  const area = new Map<AreaId, { s: number; i: number; n: number }>();
  for (const t of topics) {
    const i = inc.get(t.id) ?? 0;
    if (i <= 0) continue;
    const s = porTema.get(t.id) ?? { w: 0, a: 0, n: 0 };
    const p = (s.a + k * geral) / (s.w + k);
    nota += i * p;
    somaInc += i;
    varTemas += i * i * (p * (1 - p)) / (s.w + k);
    if (s.n >= 3) cobertura += i;
    const ar = area.get(t.area) ?? { s: 0, i: 0, n: 0 };
    ar.s += i * p;
    ar.i += i;
    ar.n += s.n;
    area.set(t.area, ar);
  }
  if (somaInc <= 0) return null;
  nota /= somaInc;
  cobertura /= somaInc;
  // Incerteza do seu nível + sorte da prova (quais questões caem).
  const sd = Math.sqrt(varTemas / (somaInc * somaInc) + (nota * (1 - nota)) / cfg.questoesProva);
  const porArea = {} as Previsao['porArea'];
  for (const [a, v] of area) porArea[a] = { nota: v.i ? v.s / v.i : 0, questoes: v.n };
  return {
    nota,
    min: Math.max(0, nota - 1.645 * sd),
    max: Math.min(1, nota + 1.645 * sd),
    cobertura,
    questoes: base.length,
    porArea,
  };
}

/** Nota prevista ao fim de cada uma das últimas `semanas` semanas (null se poucos dados naquela data). */
export function evolucaoSemanal(
  topics: Topic[],
  attempts: Attempt[],
  settings: Pick<Settings, 'pesoAreas'>,
  questions: Question[],
  now: Date,
  semanas = 8,
): { fim: number; nota: number | null }[] {
  const out: { fim: number; nota: number | null }[] = [];
  for (let i = semanas - 1; i >= 0; i--) {
    const fim = now.getTime() - i * 7 * DIA;
    out.push({ fim, nota: preverNota(topics, attempts, settings, questions, fim)?.nota ?? null });
  }
  return out;
}
