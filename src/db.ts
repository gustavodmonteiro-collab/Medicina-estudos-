import Dexie, { type EntityTable } from 'dexie';
import { DEFAULT_TOPICS } from './data/taxonomy';
import { newCard, review, reviveCard } from './lib/srs';
import type { Attempt, Confianca, Letra, Question, ReviewCard, Settings, TipoErro, Topic } from './types';

/**
 * Banco local (IndexedDB). Tudo funciona offline; a Fase 3 adiciona a
 * sincronização com a nuvem a partir destas mesmas tabelas.
 */
export class StudyDB extends Dexie {
  questions!: EntityTable<Question, 'id'>;
  topics!: EntityTable<Topic, 'id'>;
  attempts!: EntityTable<Attempt, 'id'>;
  cards!: EntityTable<ReviewCard, 'questionId'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'residencia-estudos') {
    super(name);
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

export const db = new StudyDB();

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
  return d.transaction('rw', d.attempts, d.cards, async () => {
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
    const rc: ReviewCard = {
      questionId: r.question.id,
      topicId: r.question.topicId,
      card: review(base, correta, r.confianca, now, settings.retencaoAlvo),
    };
    await d.cards.put(rc);
    return rc;
  });
}

/** Salva questões importadas. Questões já existentes (mesmo id) são atualizadas, sem perder o histórico. */
export async function saveImport(questions: Question[], newTopics: Topic[], d: StudyDB = db) {
  return d.transaction('rw', d.questions, d.topics, async () => {
    const existentes = new Set((await d.questions.bulkGet(questions.map((q) => q.id))).filter(Boolean).map((q) => q!.id));
    if (newTopics.length) await d.topics.bulkPut(newTopics);
    await d.questions.bulkPut(questions);
    return { novas: questions.length - existentes.size, atualizadas: existentes.size };
  });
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

/** Substitui todos os dados pelo conteúdo do backup. */
export async function restoreBackup(b: Backup, d: StudyDB = db): Promise<void> {
  if (b?.app !== 'residencia-estudos') throw new Error('Arquivo não é um backup deste app.');
  await d.transaction('rw', [d.questions, d.topics, d.attempts, d.cards, d.settings], async () => {
    await Promise.all([d.questions.clear(), d.topics.clear(), d.attempts.clear(), d.cards.clear(), d.settings.clear()]);
    await d.questions.bulkAdd(b.questions);
    await d.topics.bulkAdd(b.topics);
    await d.attempts.bulkAdd(b.attempts);
    await d.cards.bulkAdd(b.cards.map((c) => ({ ...c, card: reviveCard(c.card) })));
    await d.settings.bulkAdd(b.settings);
  });
}

/** Apaga só o histórico de estudo (mantém questões e temas). */
export async function resetProgress(d: StudyDB = db): Promise<void> {
  await d.transaction('rw', d.attempts, d.cards, async () => {
    await d.attempts.clear();
    await d.cards.clear();
  });
}
