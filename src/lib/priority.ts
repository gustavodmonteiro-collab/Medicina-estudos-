import type { AreaId, Attempt, Question, ReviewCard, Settings, Topic } from '../types';
import { retrievability } from './srs';

/**
 * Fórmula de prioridade de um tema (quanto maior, mais cedo ele aparece):
 *
 *   P = incidência × (piso + fraqueza) × (piso + esquecimento)
 *
 * - incidência   = peso da área na prova × peso do tema dentro da área (0–1)
 * - fraqueza     = 1 − acurácia suavizada, (acertos + 1) / (tentativas + 2),
 *                  sobre as últimas `janela` tentativas. Sem dados → 0,5.
 * - esquecimento = 1 − retenção média FSRS das questões já vistas do tema.
 *                  Tema nunca estudado → 1.
 * - piso         = impede que um fator zerado anule os outros: um tema de
 *                  altíssima incidência continua aparecendo, mesmo dominado.
 *
 * Exemplos (piso 0,2), em múltiplos da incidência:
 *   nunca estudado: (0,2+0,5)×(0,2+1)   = 0,84
 *   fraco e esquecido: (0,2+0,8)×(0,2+0,7) = 0,90
 *   fraco, mas visto ontem: (0,2+0,8)×(0,2+0,1) = 0,30
 *   dominado e fresco: (0,2+0,1)×(0,2+0,05) = 0,075
 */
export const PRIORITY_CONFIG = {
  piso: 0.2,
  janela: 30,
  /** Quanto a incidência real das provas oficiais pesa contra a estimativa inicial (0–1). */
  pesoRaioX: 0.6,
  /** Mínimo de questões oficiais numa área para confiar na incidência real. */
  minRaioX: 30,
};

/** Instituições cujas provas definem a incidência real ("raio-X"). */
const OFICIAIS: Record<string, number> = { ENAMED: 2, ENARE: 1 }; // ENAMED pesa mais: é o formato atual do acesso direto

/**
 * Raio-X das provas: quantas questões oficiais caíram por tema (ENAMED com
 * peso maior, por ser o formato usado pelo ENARE desde 2025/26).
 */
export function raioX(questions: Question[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const q of questions) {
    const w = OFICIAIS[q.instituicao];
    if (!w || q.anulada) continue;
    out.set(q.topicId, (out.get(q.topicId) ?? 0) + w);
  }
  return out;
}

export interface TopicStats {
  topicId: string;
  tentativas: number;
  acertos: number;
  /** Acurácia bruta sobre a janela (null se nunca tentou). */
  acuracia: number | null;
  /** Retenção média FSRS das questões vistas (null se nenhuma). */
  retencao: number | null;
  ultimaTentativa: number | null;
}

export interface TopicPriority extends TopicStats {
  topic: Topic;
  incidencia: number;
  fraqueza: number;
  esquecimento: number;
  prioridade: number;
}

export function incidencias(topics: Topic[], pesoAreas: Record<AreaId, number>, observadas?: Map<string, number>): Map<string, number> {
  const somaAreas = Object.values(pesoAreas).reduce((a, b) => a + b, 0) || 1;
  const somaPorArea = new Map<AreaId, number>();
  const obsPorArea = new Map<AreaId, number>();
  for (const t of topics) {
    somaPorArea.set(t.area, (somaPorArea.get(t.area) ?? 0) + t.peso);
    obsPorArea.set(t.area, (obsPorArea.get(t.area) ?? 0) + (observadas?.get(t.id) ?? 0));
  }
  const out = new Map<string, number>();
  for (const t of topics) {
    const area = (pesoAreas[t.area] ?? 0) / somaAreas;
    let dentro = t.peso / (somaPorArea.get(t.area) || 1);
    const obsArea = obsPorArea.get(t.area) ?? 0;
    if (observadas && obsArea >= PRIORITY_CONFIG.minRaioX) {
      const real = (observadas.get(t.id) ?? 0) / obsArea;
      dentro = (1 - PRIORITY_CONFIG.pesoRaioX) * dentro + PRIORITY_CONFIG.pesoRaioX * real;
    }
    out.set(t.id, area * dentro);
  }
  return out;
}

export function topicStats(topics: Topic[], attempts: Attempt[], cards: ReviewCard[], now: Date, retencaoAlvo = 0.9): Map<string, TopicStats> {
  const byTopic = new Map<string, Attempt[]>();
  for (const a of attempts) {
    const list = byTopic.get(a.topicId) ?? [];
    list.push(a);
    byTopic.set(a.topicId, list);
  }
  const retByTopic = new Map<string, number[]>();
  for (const c of cards) {
    if (c.card.reps === 0) continue;
    const r = retrievability(c.card, now, retencaoAlvo);
    const list = retByTopic.get(c.topicId) ?? [];
    list.push(r);
    retByTopic.set(c.topicId, list);
  }

  const out = new Map<string, TopicStats>();
  for (const t of topics) {
    const all = (byTopic.get(t.id) ?? []).sort((a, b) => a.em - b.em);
    const recent = all.slice(-PRIORITY_CONFIG.janela);
    const acertos = recent.filter((a) => a.correta).length;
    const rets = retByTopic.get(t.id) ?? [];
    out.set(t.id, {
      topicId: t.id,
      tentativas: recent.length,
      acertos,
      acuracia: recent.length ? acertos / recent.length : null,
      retencao: rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null,
      ultimaTentativa: all.length ? all[all.length - 1].em : null,
    });
  }
  return out;
}

export function scoreTopic(incidencia: number, s: Pick<TopicStats, 'tentativas' | 'acertos' | 'retencao'>) {
  const { piso } = PRIORITY_CONFIG;
  const fraqueza = 1 - (s.acertos + 1) / (s.tentativas + 2);
  const esquecimento = s.retencao === null ? 1 : 1 - s.retencao;
  return { fraqueza, esquecimento, prioridade: incidencia * (piso + fraqueza) * (piso + esquecimento) };
}

/** Todos os temas, do mais para o menos prioritário. */
export function rankTopics(
  topics: Topic[],
  attempts: Attempt[],
  cards: ReviewCard[],
  settings: Pick<Settings, 'pesoAreas' | 'retencaoAlvo'>,
  now: Date,
  questions?: Question[],
): TopicPriority[] {
  const inc = incidencias(topics, settings.pesoAreas, questions ? raioX(questions) : undefined);
  const stats = topicStats(topics, attempts, cards, now, settings.retencaoAlvo);
  return topics
    .map((topic) => {
      const s = stats.get(topic.id)!;
      const incidencia = inc.get(topic.id) ?? 0;
      return { ...s, topic, incidencia, ...scoreTopic(incidencia, s) };
    })
    .sort((a, b) => b.prioridade - a.prioridade);
}
