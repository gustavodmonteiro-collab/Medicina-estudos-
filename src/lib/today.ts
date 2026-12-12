import type { Attempt, Question, ReviewCard, Settings, Topic } from '../types';
import { rankTopics, type TopicPriority } from './priority';

export const MINUTOS_POR_QUESTAO = 2;

export interface QueueItem {
  questionId: string;
  topicId: string;
  motivo: 'revisao' | 'novo';
}

export interface TodayPlan {
  revisoes: QueueItem[];
  novas: QueueItem[];
  /** Revisões vencidas que ficaram fora por causa do teto diário. */
  revisoesAdiadas: number;
  novasFeitasHoje: number;
  feitasHoje: number;
  minutosEstimados: number;
  ranking: TopicPriority[];
}

export function startOfDay(d: Date): number {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

export interface TodayInput {
  questions: Question[];
  cards: ReviewCard[];
  attempts: Attempt[];
  topics: Topic[];
  settings: Settings;
  now: Date;
}

/**
 * Monta a fila do dia:
 *  1. Revisões vencidas (FSRS), dos temas mais prioritários para os menos.
 *  2. Questões novas, distribuídas entre os temas de maior prioridade com
 *     retorno decrescente: cada nova questão de um mesmo tema "vale" menos,
 *     então a fila mistura temas em vez de despejar 20 questões de um só.
 */
export function buildToday({ questions, cards, attempts, topics, settings, now }: TodayInput): TodayPlan {
  const ranking = rankTopics(topics, attempts, cards, settings, now, questions);
  const prio = new Map(ranking.map((r) => [r.topic.id, r.prioridade]));
  const ativas = new Map(questions.filter((q) => !q.anulada).map((q) => [q.id, q]));
  const hoje = startOfDay(now);

  // Questões cuja primeira tentativa foi hoje contam como "novas feitas hoje".
  const primeira = new Map<string, number>();
  for (const a of attempts) {
    const p = primeira.get(a.questionId);
    if (p === undefined || a.em < p) primeira.set(a.questionId, a.em);
  }
  const novasFeitasHoje = [...primeira.values()].filter((t) => t >= hoje).length;
  const feitasHoje = attempts.filter((a) => a.em >= hoje).length;

  // 1. Revisões
  const vencidas = cards
    .filter((c) => ativas.has(c.questionId) && c.card.due.getTime() <= now.getTime())
    .sort((a, b) => (prio.get(b.topicId) ?? 0) - (prio.get(a.topicId) ?? 0) || a.card.due.getTime() - b.card.due.getTime());
  const revisoes = vencidas
    .slice(0, settings.revisoesPorDia)
    .map((c) => ({ questionId: c.questionId, topicId: c.topicId, motivo: 'revisao' as const }));

  // 2. Novas
  const vistas = new Set(cards.map((c) => c.questionId));
  const porTema = new Map<string, Question[]>();
  for (const q of ativas.values()) {
    if (vistas.has(q.id)) continue;
    const list = porTema.get(q.topicId) ?? [];
    list.push(q);
    porTema.set(q.topicId, list);
  }
  // Dentro do tema: provas mais recentes primeiro.
  for (const list of porTema.values()) list.sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0) || a.id.localeCompare(b.id));

  const vagas = Math.max(0, settings.novasPorDia - novasFeitasHoje);
  const usados = new Map<string, number>();
  const novas: QueueItem[] = [];
  while (novas.length < vagas) {
    let melhor: string | null = null;
    let melhorScore = -1;
    for (const [topicId, list] of porTema) {
      const k = usados.get(topicId) ?? 0;
      if (k >= list.length) continue;
      const score = (prio.get(topicId) ?? 0) / (1 + k);
      if (score > melhorScore) {
        melhorScore = score;
        melhor = topicId;
      }
    }
    if (!melhor) break;
    const k = usados.get(melhor) ?? 0;
    novas.push({ questionId: porTema.get(melhor)![k].id, topicId: melhor, motivo: 'novo' });
    usados.set(melhor, k + 1);
  }

  return {
    revisoes,
    novas,
    revisoesAdiadas: vencidas.length - revisoes.length,
    novasFeitasHoje,
    feitasHoje,
    minutosEstimados: (revisoes.length + novas.length) * MINUTOS_POR_QUESTAO,
    ranking,
  };
}

export function diasAte(dataIso: string, now: Date): number {
  const alvo = new Date(dataIso + 'T00:00:00');
  return Math.ceil((alvo.getTime() - startOfDay(now)) / 86_400_000);
}
