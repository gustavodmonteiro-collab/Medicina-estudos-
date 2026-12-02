import Dexie, { type DexieOptions, type EntityTable } from 'dexie';
import { DEFAULT_TOPICS } from './data/taxonomy';
import { newCard, review, reviveCard } from './lib/srs';
import { bucketOf, dayKey } from './lib/syncKeys';
import type { Attempt, Confianca, Letra, Question, ReviewCard, Settings, TipoErro, Topic } from './types';

/**
 * Banco local (IndexedDB). Tudo funciona offline. Quando o app roda como
 * artefato no Claude, `cloud.ts` espelha estas tabelas na nuvem.
 */
export class StudyDB extends Dexie {
  questions!: EntityTable<Question, 'id'>;
  topics!: EntityTable<Topic, 'id'>;
  attempts!: EntityTable<Attempt, 'id'>;
  cards!: EntityTable<ReviewCard, 'questionId'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'residencia-estudos', options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({
      questions: 'id, area, topicId, instituicao, ano',
      topics: 'id, area',
      attempts: '++id, questionId, topicId, area, em',
      cards: 'questionId, topicId',
      settings: 'id',
    });
  }
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'singleton',
  provaNome: 'ENARE',
  dataProva: '2027-10-01',
  especialidade: 'Clínica Médica',
  novasPorDia: 20,
  revisoesPorDia: 100,
  retencaoAlvo: 0.9,
  // ENARE (acesso direto): as cinco grandes áreas com o mesmo peso.
  pesoAreas: { cm: 20, cir: 20, go: 20, ped: 20, prev: 20 },
};

// `let`: se o IndexedDB estiver bloqueado, `openDb` troca por um banco em memória.
// eslint-disable-next-line import/no-mutable-exports
export let db = new StudyDB();

/** Abre o banco; se o navegador bloquear o IndexedDB, usa memória (a nuvem guarda os dados). */
export async function openDb(): Promise<'indexeddb' | 'memoria'> {
  try {
    await db.open();
    return 'indexeddb';
  } catch {
    const { indexedDB, IDBKeyRange } = await import('fake-indexeddb');
    db = new StudyDB('residencia-estudos', { indexedDB, IDBKeyRange });
    await db.open();
    return 'memoria';
  }
}

/* ---------- Avisos de mudança (consumidos pela sincronização) ---------- */

export type Change =
  | { kind: 'answer'; day: string; bucket: number }
  | { kind: 'questions' }
  | { kind: 'settings' }
  | { kind: 'all' };

const listeners = new Set<(c: Change) => void>();
export function onChange(fn: (c: Change) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit(c: Change) {
  for (const fn of listeners) fn(c);
}

/* ---------- Operações ---------- */

/** Cria a taxonomia e as configurações na primeira abertura. */
export async function ensureSeed(d: StudyDB = db): Promise<void> {
  await d.transaction('rw', d.topics, d.settings, async () => {
    if ((await d.topics.count()) === 0) await d.topics.bulkAdd(DEFAULT_TOPICS);
    if (!(await d.settings.get('singleton'))) await d.settings.add(DEFAULT_SETTINGS);
  });
}

export async function getSettings(d: StudyDB = db): Promise<Settings> {
  return (await d.settings.get('singleton')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings, d: StudyDB = db): Promise<void> {
  await d.settings.put(s);
  emit({ kind: 'settings' });
}

export interface Resposta {
  question: Question;
  marcada: Letra;
  confianca?: Confianca;
  tipoErro?: TipoErro;
  tempoSeg: number;
  now?: Date;
}

/** Registra a tentativa e reagenda a questão no FSRS. */
export async function recordAnswer(r: Resposta, d: StudyDB = db): Promise<ReviewCard> {
  const now = r.now ?? new Date();
  const correta = r.marcada === r.question.gabarito;
  const settings = await getSettings(d);
  const rc = await d.transaction('rw', d.attempts, d.cards, async () => {
    await d.attempts.add({
      questionId: r.question.id,
      topicId: r.question.topicId,
      area: r.question.area,
      marcada: r.marcada,
      correta,
      confianca: correta ? r.confianca : undefined,
      tipoErro: correta ? undefined : r.tipoErro,
      tempoSeg: Math.round(r.tempoSeg),
      em: now.getTime(),
    });
    const atual = await d.cards.get(r.question.id);
    const base = atual ? reviveCard(atual.card) : newCard(now);
    const card: ReviewCard = {
      questionId: r.question.id,
      topicId: r.question.topicId,
      card: review(base, correta, r.confianca, now, settings.retencaoAlvo),
    };
    await d.cards.put(card);
    return card;
  });
  emit({ kind: 'answer', day: dayKey(now.getTime()), bucket: bucketOf(r.question.id) });
  return rc;
}

/** Salva questões importadas. Questões já existentes (mesmo id) são atualizadas, sem perder o histórico. */
export async function saveImport(questions: Question[], newTopics: Topic[], d: StudyDB = db) {
  const r = await d.transaction('rw', d.questions, d.topics, async () => {
    const existentes = new Set((await d.questions.bulkGet(questions.map((q) => q.id))).filter(Boolean).map((q) => q!.id));
    if (newTopics.length) await d.topics.bulkPut(newTopics);
    await d.questions.bulkPut(questions);
    return { novas: questions.length - existentes.size, atualizadas: existentes.size };
  });
  emit({ kind: 'questions' });
  return r;
}

export async function setAnulada(id: string, anulada: boolean, d: StudyDB = db) {
  await d.questions.update(id, { anulada });
  emit({ kind: 'questions' });
}

/** Exclui a questão e todo o histórico dela. */
export async function deleteQuestion(id: string, d: StudyDB = db) {
  await d.transaction('rw', d.questions, d.cards, d.attempts, async () => {
    await d.questions.delete(id);
    await d.cards.delete(id);
    await d.attempts.where('questionId').equals(id).delete();
  });
  emit({ kind: 'all' });
}

export interface Backup {
  app: 'residencia-estudos';
  versao: 1;
  exportadoEm: string;
  questions: Question[];
  topics: Topic[];
  attempts: Attempt[];
  cards: ReviewCard[];
  settings: Settings[];
}

export async function exportBackup(d: StudyDB = db): Promise<Backup> {
  return {
    app: 'residencia-estudos',
    versao: 1,
    exportadoEm: new Date().toISOString(),
    questions: await d.questions.toArray(),
    topics: await d.topics.toArray(),
    attempts: await d.attempts.toArray(),
    cards: await d.cards.toArray(),
    settings: await d.settings.toArray(),
  };
}

/**
 * Substitui todos os dados. `silent` é usado pela sincronização ao trazer
 * dados da nuvem (não deve disparar um novo envio).
 */
export async function replaceAll(
  b: Omit<Backup, 'app' | 'versao' | 'exportadoEm'>,
  { silent = false } = {},
  d: StudyDB = db,
): Promise<void> {
  await d.transaction('rw', [d.questions, d.topics, d.attempts, d.cards, d.settings], async () => {
    await Promise.all([d.questions.clear(), d.topics.clear(), d.attempts.clear(), d.cards.clear(), d.settings.clear()]);
    await d.questions.bulkAdd(b.questions);
    await d.topics.bulkAdd(b.topics.length ? b.topics : DEFAULT_TOPICS);
    await d.attempts.bulkAdd(b.attempts.map(({ id: _id, ...a }) => a));
    await d.cards.bulkAdd(b.cards.map((c) => ({ ...c, card: reviveCard(c.card) })));
    await d.settings.bulkAdd(b.settings.length ? b.settings : [DEFAULT_SETTINGS]);
  });
  if (!silent) emit({ kind: 'all' });
}

export async function restoreBackup(b: Backup, d: StudyDB = db): Promise<void> {
  if (b?.app !== 'residencia-estudos') throw new Error('Arquivo não é um backup deste app.');
  await replaceAll(b, {}, d);
}

/** Apaga só o histórico de estudo (mantém questões e temas). */
export async function resetProgress(d: StudyDB = db): Promise<void> {
  await d.transaction('rw', d.attempts, d.cards, async () => {
    await d.attempts.clear();
    await d.cards.clear();
  });
  emit({ kind: 'all' });
}

/** Volta ao estado inicial: sem questões, sem histórico, ajustes padrão. */
export async function wipeAll(d: StudyDB = db): Promise<void> {
  await replaceAll({ questions: [], topics: DEFAULT_TOPICS, attempts: [], cards: [], settings: [DEFAULT_SETTINGS] }, {}, d);
}
