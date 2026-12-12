import { AREA_IDS } from '../data/taxonomy';
import type { AreaId, Attempt, Letra, Question } from '../types';

/** Tempo por questão, como no ENAMED (100 questões em 5 horas). */
export const MINUTOS_POR_QUESTAO_SIMULADO = 3;

export interface ProvaDisponivel {
  chave: string; // "ENAMED 2026"
  n: number;
}

export const chaveProva = (q: Question) => `${q.instituicao} ${q.ano ?? ''}`.trim();

/** Provas com pelo menos 20 questões no banco, da mais recente para a mais antiga. */
export function provasDisponiveis(questions: Question[]): ProvaDisponivel[] {
  const c = new Map<string, number>();
  for (const q of questions) if (!q.anulada) c.set(chaveProva(q), (c.get(chaveProva(q)) ?? 0) + 1);
  return [...c.entries()]
    .filter(([, n]) => n >= 20)
    .map(([chave, n]) => ({ chave, n }))
    .sort((a, b) => b.chave.slice(-4).localeCompare(a.chave.slice(-4)) || a.chave.localeCompare(b.chave));
}

function embaralhar<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface ConfigSimulado {
  /** Chave de uma prova ("ENARE 2023") ou "misto". */
  fonte: string;
  /** Tamanho do simulado misto. */
  n: number;
  /** No misto, prioriza questões nunca respondidas. */
  soNovas: boolean;
}

/**
 * Monta a lista de questões. Prova específica: todas, na ordem original.
 * Misto: sorteio proporcional ao peso das áreas, preferindo as nunca feitas.
 */
export function montarSimulado(
  questions: Question[],
  attempts: Attempt[],
  pesoAreas: Record<AreaId, number>,
  cfg: ConfigSimulado,
  rand: () => number = Math.random,
): string[] {
  const ativas = questions.filter((q) => !q.anulada);
  if (cfg.fonte !== 'misto') {
    const num = (q: Question) => Number(q.subtema?.match(/\d+/)?.[0] ?? 0);
    return ativas.filter((q) => chaveProva(q) === cfg.fonte).sort((a, b) => num(a) - num(b) || a.id.localeCompare(b.id)).map((q) => q.id);
  }
  const feitas = new Set(attempts.map((a) => a.questionId));
  const somaPesos = AREA_IDS.reduce((s, a) => s + (pesoAreas[a] ?? 0), 0) || 1;
  // Cotas por área (maiores restos para fechar o total).
  const brutas = AREA_IDS.map((a) => ({ a, x: (cfg.n * (pesoAreas[a] ?? 0)) / somaPesos }));
  const cotas = new Map(brutas.map(({ a, x }) => [a, Math.floor(x)]));
  let falta = cfg.n - [...cotas.values()].reduce((s, v) => s + v, 0);
  for (const { a } of [...brutas].sort((p, q) => (q.x % 1) - (p.x % 1))) {
    if (falta-- <= 0) break;
    cotas.set(a, cotas.get(a)! + 1);
  }
  const escolhidas: Question[] = [];
  const sobra: Question[] = [];
  for (const a of AREA_IDS) {
    const daArea = ativas.filter((q) => q.area === a);
    const novas = embaralhar(daArea.filter((q) => !feitas.has(q.id)), rand);
    const vistas = embaralhar(daArea.filter((q) => feitas.has(q.id)), rand);
    const ordem = cfg.soNovas ? [...novas, ...vistas] : embaralhar(daArea, rand);
    escolhidas.push(...ordem.slice(0, cotas.get(a)));
    sobra.push(...ordem.slice(cotas.get(a)));
  }
  // Se alguma área não tinha questões suficientes, completa com as outras.
  if (escolhidas.length < cfg.n) escolhidas.push(...embaralhar(sobra, rand).slice(0, cfg.n - escolhidas.length));
  return embaralhar(escolhidas, rand).map((q) => q.id);
}

export interface ResultadoArea {
  area: AreaId;
  total: number;
  acertos: number;
  brancos: number;
}

export function corrigir(questoes: Question[], respostas: Record<string, Letra>) {
  const porArea = new Map<AreaId, ResultadoArea>();
  let acertos = 0;
  let brancos = 0;
  for (const q of questoes) {
    const r = porArea.get(q.area) ?? { area: q.area, total: 0, acertos: 0, brancos: 0 };
    r.total++;
    const m = respostas[q.id];
    if (!m) {
      r.brancos++;
      brancos++;
    } else if (m === q.gabarito) {
      r.acertos++;
      acertos++;
    }
    porArea.set(q.area, r);
  }
  return {
    total: questoes.length,
    acertos,
    brancos,
    porArea: AREA_IDS.map((a) => porArea.get(a)).filter((r): r is ResultadoArea => !!r),
    erradas: questoes.filter((q) => respostas[q.id] && respostas[q.id] !== q.gabarito).map((q) => q.id),
  };
}
