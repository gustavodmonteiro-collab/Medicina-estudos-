import Dexie, { type DexieOptions, type EntityTable } from 'dexie';
import type { Card } from 'ts-fsrs';
import { DEFAULT_TOPICS } from './data/taxonomy';
import { makeScheduler, newCard, review, reviveCard } from './lib/srs';
import { bucketOf, dayKey } from './lib/syncKeys';
import { textoFlash } from './lib/flash';
import type { Attempt, Confianca, Flashcard, Letra, Question, ReviewCard, Settings, TipoErro, Topic } from './types';
import type { Grade } from 'ts-fsrs';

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
  flashcards!: EntityTable<Flashcard, 'questionId'>;

  constructor(name = 'residencia-estudos', options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({
      questions: 'id, area, topicId, instituicao, ano',
      topics: 'id, area',
      attempts: '++id, questionId, topicId, area, em',
      cards: 'questionId, topicId',
      settings: 'id',
    });
    this.version(2).stores({ flashcards: 'questionId, topicId, area' });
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
  | { kind: 'flash'; bucket: number }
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

export interface Registro extends ReviewCard {
  attemptId: number;
  /** Estado FSRS antes desta resposta (para reavaliar se a confiança mudar). */
  base: Card;
  em: number;
}

/** Registra a tentativa e reagenda a questão no FSRS. */
export async function recordAnswer(r: Resposta, d: StudyDB = db): Promise<Registro> {
  const now = r.now ?? new Date();
  const correta = r.marcada === r.question.gabarito;
  const settings = await getSettings(d);
  const rc = await d.transaction('rw', [d.attempts, d.cards, d.flashcards], async () => {
    const attemptId = await d.attempts.add({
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
    if (!correta && !(await d.flashcards.get(r.question.id))) {
      await d.flashcards.add({
        questionId: r.question.id,
        topicId: r.question.topicId,
        area: r.question.area,
        ...textoFlash(r.question),
        card: newCard(now),
        criadoEm: now.getTime(),
      });
    }
    return { ...card, attemptId: attemptId as number, base, em: now.getTime() };
  });
  emit({ kind: 'answer', day: dayKey(now.getTime()), bucket: bucketOf(r.question.id) });
  return rc;
}

/**
 * Completa uma resposta já salva com a confiança (acerto) ou o tipo de erro.
 * A resposta é gravada assim que o gabarito aparece, para não se perder se
 * você sair da tela; este passo só refina o agendamento.
 */
export async function refineAnswer(reg: Registro, extra: { confianca?: Confianca; tipoErro?: TipoErro }, d: StudyDB = db): Promise<void> {
  const settings = await getSettings(d);
  await d.transaction('rw', d.attempts, d.cards, async () => {
    const a = await d.attempts.get(reg.attemptId);
    if (!a) return;
    await d.attempts.update(reg.attemptId, a.correta ? { confianca: extra.confianca } : { tipoErro: extra.tipoErro });
    if (a.correta && extra.confianca) {
      const card = review(reviveCard(reg.base), true, extra.confianca, new Date(reg.em), settings.retencaoAlvo);
      await d.cards.put({ questionId: reg.questionId, topicId: reg.topicId, card });
    }
  });
  emit({ kind: 'answer', day: dayKey(reg.em), bucket: bucketOf(reg.questionId) });
}

export interface SaveImportOptions {
  /** Ids antigos a migrar: novoId → idAntigo. O histórico do antigo passa para o novo. */
  migrar?: Map<string, string>;
  /** Questões antigas que podem ser removidas se nunca foram respondidas. */
  orfa?: (q: Question) => boolean;
}

/**
 * Salva questões importadas. Questões já existentes (mesmo id) são atualizadas
 * sem perder o histórico; se o tema mudou, o histórico acompanha o novo tema.
 */
export async function saveImport(questions: Question[], newTopics: Topic[], d: StudyDB = db, opts: SaveImportOptions = {}) {
  let mexeuHistorico = false;
  const r = await d.transaction('rw', [d.questions, d.topics, d.attempts, d.cards, d.flashcards], async () => {
    const ids = questions.map((q) => q.id);
    const antes = new Map((await d.questions.bulkGet(ids)).filter((q): q is Question => !!q).map((q) => [q.id, q]));
    let migradas = 0;

    for (const q of questions) {
      const velho = antes.get(q.id);
      if (velho) {
        q.criadaEm = velho.criadaEm;
        if (velho.anulada && q.anulada === undefined) q.anulada = true; // respeita "anulada" marcada à mão
        if (velho.temaEditado) Object.assign(q, { topicId: velho.topicId, area: velho.area, temaEditado: true });
        if (velho.topicId !== q.topicId || velho.area !== q.area) {
          await d.attempts.where('questionId').equals(q.id).modify({ topicId: q.topicId, area: q.area });
          await d.cards.where('questionId').equals(q.id).modify({ topicId: q.topicId });
          await d.flashcards.where('questionId').equals(q.id).modify({ topicId: q.topicId, area: q.area });
          mexeuHistorico = true;
        }
        continue;
      }
      const idAntigo = opts.migrar?.get(q.id);
      const antigo = idAntigo && idAntigo !== q.id ? await d.questions.get(idAntigo) : undefined;
      if (antigo) {
        q.criadaEm = antigo.criadaEm;
        if (antigo.anulada) q.anulada = true;
        await d.attempts.where('questionId').equals(antigo.id).modify({ questionId: q.id, topicId: q.topicId, area: q.area });
        const card = await d.cards.get(antigo.id);
        if (card) {
          await d.cards.delete(antigo.id);
          await d.cards.put({ ...card, questionId: q.id, topicId: q.topicId });
        }
        const fc = await d.flashcards.get(antigo.id);
        if (fc) {
          await d.flashcards.delete(antigo.id);
          await d.flashcards.put({ ...fc, questionId: q.id, topicId: q.topicId, area: q.area });
        }
        await d.questions.delete(antigo.id);
        migradas++;
        mexeuHistorico = true;
      }
    }

    let removidas = 0;
    if (opts.orfa) {
      const novos = new Set(ids);
      const candidatas = (await d.questions.toArray()).filter((q) => !novos.has(q.id) && opts.orfa!(q));
      for (const q of candidatas) {
        if ((await d.attempts.where('questionId').equals(q.id).count()) === 0) {
          await d.questions.delete(q.id);
          await d.cards.delete(q.id);
          await d.flashcards.delete(q.id);
          removidas++;
        }
      }
    }

    if (newTopics.length) await d.topics.bulkPut(newTopics);
    await d.questions.bulkPut(questions);
    return { novas: questions.length - antes.size - migradas, atualizadas: antes.size + migradas, removidas };
  });
  emit(mexeuHistorico ? { kind: 'all' } : { kind: 'questions' });
  return r;
}

/** Troca o tema (e a área) de uma questão; o histórico vai junto. */
export async function setTema(id: string, topic: Topic, d: StudyDB = db) {
  await d.transaction('rw', [d.questions, d.attempts, d.cards, d.flashcards], async () => {
    await d.questions.update(id, { topicId: topic.id, area: topic.area, temaEditado: true });
    await d.attempts.where('questionId').equals(id).modify({ topicId: topic.id, area: topic.area });
    await d.cards.where('questionId').equals(id).modify({ topicId: topic.id });
    await d.flashcards.where('questionId').equals(id).modify({ topicId: topic.id, area: topic.area });
  });
  emit({ kind: 'all' });
}

export async function setAnulada(id: string, anulada: boolean, d: StudyDB = db) {
  await d.questions.update(id, { anulada });
  emit({ kind: 'questions' });
}

/** Exclui a questão e todo o histórico dela. */
export async function deleteQuestion(id: string, d: StudyDB = db) {
  await d.transaction('rw', [d.questions, d.cards, d.attempts, d.flashcards], async () => {
    await d.questions.delete(id);
    await d.cards.delete(id);
    await d.flashcards.delete(id);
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
  /** Ausente em backups antigos. */
  flashcards?: Flashcard[];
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
    flashcards: await d.flashcards.toArray(),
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
  await d.transaction('rw', [d.questions, d.topics, d.attempts, d.cards, d.settings, d.flashcards], async () => {
    await Promise.all([d.questions.clear(), d.topics.clear(), d.attempts.clear(), d.cards.clear(), d.settings.clear(), d.flashcards.clear()]);
    await d.questions.bulkAdd(b.questions);
    await d.topics.bulkAdd(b.topics.length ? b.topics : DEFAULT_TOPICS);
    await d.attempts.bulkAdd(b.attempts.map(({ id: _id, ...a }) => a));
    await d.cards.bulkAdd(b.cards.map((c) => ({ ...c, card: reviveCard(c.card) })));
    await d.settings.bulkAdd(b.settings.length ? b.settings : [DEFAULT_SETTINGS]);
    await d.flashcards.bulkAdd((b.flashcards ?? []).map((f) => ({ ...f, card: reviveCard(f.card) })));
  });
  if (!silent) emit({ kind: 'all' });
}

export async function restoreBackup(b: Backup, d: StudyDB = db): Promise<void> {
  if (b?.app !== 'residencia-estudos') throw new Error('Arquivo não é um backup deste app.');
  await replaceAll(b, {}, d);
}

/** Apaga só o histórico de estudo (mantém questões e temas). */
export async function resetProgress(d: StudyDB = db): Promise<void> {
  await d.transaction('rw', [d.attempts, d.cards, d.flashcards], async () => {
    await d.attempts.clear();
    await d.cards.clear();
    await d.flashcards.clear();
  });
  emit({ kind: 'all' });
}

/** Volta ao estado inicial: sem questões, sem histórico, ajustes padrão. */
export async function wipeAll(d: StudyDB = db): Promise<void> {
  await replaceAll({ questions: [], topics: DEFAULT_TOPICS, attempts: [], cards: [], settings: [DEFAULT_SETTINGS] }, {}, d);
}

/* ---------- Flashcards ---------- */

/** Revisa um flashcard (1 = errei, 2 = difícil, 3 = bom, 4 = fácil). */
export async function reviewFlash(questionId: string, nota: Grade, now = new Date(), d: StudyDB = db): Promise<void> {
  const settings = await getSettings(d);
  const f = await d.flashcards.get(questionId);
  if (!f) return;
  const card = makeScheduler(settings.retencaoAlvo).next(reviveCard(f.card), now, nota).card;
  await d.flashcards.update(questionId, { card });
  emit({ kind: 'flash', bucket: bucketOf(questionId) });
}

export async function updateFlash(questionId: string, texto: { frente: string; verso: string }, d: StudyDB = db) {
  await d.flashcards.update(questionId, texto);
  emit({ kind: 'flash', bucket: bucketOf(questionId) });
}

export async function deleteFlash(questionId: string, d: StudyDB = db) {
  await d.flashcards.delete(questionId);
  emit({ kind: 'flash', bucket: bucketOf(questionId) });
}

/** Cria flashcards para as questões que você errou na última tentativa e ainda não têm um. */
export async function criarFlashDosErros(d: StudyDB = db): Promise<number> {
  const n = await d.transaction('rw', [d.questions, d.attempts, d.flashcards], async () => {
    const ultima = new Map<string, Attempt>();
    for (const a of await d.attempts.orderBy('em').toArray()) ultima.set(a.questionId, a);
    const ja = new Set((await d.flashcards.toCollection().primaryKeys()) as string[]);
    const ids = [...ultima.values()].filter((a) => !a.correta && !ja.has(a.questionId)).map((a) => a.questionId);
    const qs = (await d.questions.bulkGet(ids)).filter((q): q is Question => !!q);
    const now = new Date();
    await d.flashcards.bulkAdd(
      qs.map((q) => ({ questionId: q.id, topicId: q.topicId, area: q.area, ...textoFlash(q), card: newCard(now), criadoEm: now.getTime() })),
    );
    return qs.length;
  });
  if (n) emit({ kind: 'all' });
  return n;
}
