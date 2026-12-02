import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { Confianca } from '../types';

export { State };

const cache = new Map<number, ReturnType<typeof fsrs>>();

export function makeScheduler(retencaoAlvo = 0.9) {
  const hit = cache.get(retencaoAlvo);
  if (hit) return hit;
  const s = fsrs(
    generatorParameters({
      request_retention: retencaoAlvo,
      // Até a prova não faz sentido agendar além de ~1 ano.
      maximum_interval: 365,
      enable_fuzz: true,
    }),
  );
  cache.set(retencaoAlvo, s);
  return s;
}

/**
 * Converte o resultado da questão em nota FSRS.
 * - Errou → Again
 * - Acertou no chute → Hard (não conta como domínio)
 * - Acertou → Good
 * - Acertou fácil → Easy
 */
export function gradeFrom(correta: boolean, confianca?: Confianca): Grade {
  if (!correta) return Rating.Again;
  if (confianca === 'chutei') return Rating.Hard;
  if (confianca === 'facil') return Rating.Easy;
  return Rating.Good;
}

export function newCard(now: Date): Card {
  return createEmptyCard(now);
}

export function review(card: Card, correta: boolean, confianca: Confianca | undefined, now: Date, retencaoAlvo = 0.9): Card {
  return makeScheduler(retencaoAlvo).next(card, now, gradeFrom(correta, confianca)).card;
}

/** Probabilidade (0–1) de lembrar agora. Cartão nunca revisado → 0. */
export function retrievability(card: Card, now: Date, retencaoAlvo = 0.9): number {
  if (card.state === State.New) return 0;
  return makeScheduler(retencaoAlvo).get_retrievability(card, now, false);
}

/** Dexie guarda Date normalmente, mas backups em JSON viram string: reidrata. */
export function reviveCard(c: Card): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}
