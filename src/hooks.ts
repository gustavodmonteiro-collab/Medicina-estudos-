import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, DEFAULT_SETTINGS } from './db';
import { reviveCard } from './lib/srs';
import { buildToday, type TodayPlan } from './lib/today';
import type { Attempt, Flashcard, Question, ReviewCard, Settings, Topic } from './types';

export interface StudyData {
  questions: Question[];
  topics: Topic[];
  attempts: Attempt[];
  cards: ReviewCard[];
  flashcards: Flashcard[];
  settings: Settings;
  topicById: Map<string, Topic>;
  questionById: Map<string, Question>;
}

/** Carrega tudo do IndexedDB e re-renderiza quando algo muda. `undefined` enquanto carrega. */
export function useStudyData(): StudyData | undefined {
  const raw = useLiveQuery(async () => {
    const [questions, topics, attempts, cards, settings, flashcards] = await Promise.all([
      db.questions.toArray(),
      db.topics.toArray(),
      db.attempts.toArray(),
      db.cards.toArray(),
      db.settings.get('singleton'),
      db.flashcards.toArray(),
    ]);
    return { questions, topics, attempts, cards, settings, flashcards };
  });
  return useMemo(() => {
    if (!raw) return undefined;
    return {
      ...raw,
      cards: raw.cards.map((c) => ({ ...c, card: reviveCard(c.card) })),
      flashcards: raw.flashcards.map((f) => ({ ...f, card: reviveCard(f.card) })),
      settings: raw.settings ?? DEFAULT_SETTINGS,
      topicById: new Map(raw.topics.map((t) => [t.id, t])),
      questionById: new Map(raw.questions.map((q) => [q.id, q])),
    };
  }, [raw]);
}

/** Recalcula a fila a cada minuto (revisões vencem ao longo do dia). */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function useToday(data: StudyData | undefined): TodayPlan | undefined {
  const now = useNow();
  return useMemo(() => (data ? buildToday({ ...data, now }) : undefined), [data, now]);
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function pct(x: number | null | undefined): string {
  return x === null || x === undefined ? '—' : `${Math.round(x * 100)}%`;
}
