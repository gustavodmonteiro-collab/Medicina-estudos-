import { useSyncExternalStore } from 'react';
import { db, onChange, replaceAll, type Change } from './db';
import { reviveCard } from './lib/srs';
import { bucketOf, dayKey, dayRange, N_BUCKETS } from './lib/syncKeys';
import type { Attempt, Flashcard, Question, ReviewCard, Settings, Topic } from './types';

/**
 * Sincronização com a nuvem quando o app roda como artefato no Claude
 * (capacidade `db`). Os dados ficam na área privada do usuário:
 * `data/users/<id>/…`, que nem o dono do artefato consegue ler.
 *
 * Documentos (cada um ≤ 256 KiB):
 *   head            { rev, updatedAt, qsParts }
 *   settings        { settings }
 *   topics          { topics }
 *   qs-<n>          { questions }   blocos do banco de questões
 *   att-<aaaa-mm-dd>{ attempts }    respostas de um dia
 *   cards-<0..15>   { cards, flash } estado FSRS e flashcards, agrupados por hash
 *
 * O IndexedDB local continua sendo a fonte de leitura da interface; a
 * nuvem é a cópia durável. Ao abrir: se a nuvem já tem dados, ela vence;
 * senão, os dados locais sobem. Cada mudança envia só os documentos afetados.
 */

/* ---------- Tipos mínimos do runtime (ver artifact-capabilities) ---------- */
interface DocSnap { id: string; exists: boolean; data(): Record<string, unknown> | undefined }
interface DocRef { get(): Promise<DocSnap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface CollRef { doc(id: string): DocRef; limit(n: number): { get(): Promise<{ docs: DocSnap[] }> } }
interface CloudDB { collection(path: string): CollRef }
interface CloudUser { id(): Promise<string | null> }
interface Downloads { save(r: { filename: string; data: string | Blob }): Promise<{ status: string }> }
interface ClaudeRuntime { use(name: string): Promise<unknown> }
declare global {
  interface Window { claude?: ClaudeRuntime }
}

export type CloudStatus =
  | { state: 'off' }
  | { state: 'connecting' }
  | { state: 'synced'; at: number }
  | { state: 'saving' }
  | { state: 'error'; msg: string };

let status: CloudStatus = { state: 'off' };
const subs = new Set<() => void>();
function setStatus(s: CloudStatus) {
  status = s;
  subs.forEach((f) => f());
}
export function useCloudStatus(): CloudStatus {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => status,
  );
}

let coll: CollRef | null = null;
let qsParts = 0;

const CHUNK_BYTES = 180_000;

function chunk<T>(items: T[]): T[][] {
  const out: T[][] = [];
  let cur: T[] = [];
  let size = 0;
  for (const it of items) {
    const s = JSON.stringify(it).length * 1.1 + 2;
    if (cur.length && size + s > CHUNK_BYTES) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(it);
    size += s;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** JSON puro (Datas viram texto, `undefined` some). */
const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function errMsg(e: unknown): string {
  const code = (e as { code?: string })?.code;
  if (code === 'quota_exceeded') return 'Espaço na nuvem esgotado. Exclua questões antigas ou faça backup.';
  if (code === 'revoked' || code === 'not_granted') return 'Sem permissão para salvar na nuvem nesta visualização.';
  return (e as { message?: string })?.message ?? 'Falha ao salvar na nuvem.';
}

/* ---------- Envio ---------- */

async function pushQuestions(c: CollRef) {
  const [questions, topics] = await Promise.all([db.questions.toArray(), db.topics.toArray()]);
  await c.doc('topics').set({ topics: plain(topics) });
  const parts = chunk(plain(questions));
  for (let i = 0; i < parts.length; i++) await c.doc(`qs-${i}`).set({ questions: parts[i] });
  for (let i = parts.length; i < qsParts; i++) await c.doc(`qs-${i}`).delete();
  qsParts = parts.length;
}

async function pushDay(c: CollRef, key: string) {
  const [ini, fim] = dayRange(key);
  const atts = await db.attempts.where('em').between(ini, fim, true, false).toArray();
  if (atts.length) await c.doc(`att-${key}`).set({ attempts: plain(atts.map(({ id: _id, ...a }) => a)) });
  else await c.doc(`att-${key}`).delete();
}

async function pushBucket(c: CollRef, b: number) {
  const cards = (await db.cards.toArray()).filter((x) => bucketOf(x.questionId) === b);
  const flash = (await db.flashcards.toArray()).filter((x) => bucketOf(x.questionId) === b);
  await c.doc(`cards-${b}`).set({ cards: plain(cards), flash: plain(flash) });
}

async function pushSettings(c: CollRef) {
  const s = await db.settings.get('singleton');
  if (s) await c.doc('settings').set({ settings: plain(s) });
}

async function pushHead(c: CollRef) {
  await c.doc('head').set({ v: 1, rev: Date.now(), updatedAt: new Date().toISOString(), qsParts });
}

/** Reescreve tudo e apaga documentos que não deveriam mais existir. */
async function pushAll(c: CollRef) {
  const existentes = (await c.limit(1000).get()).docs.map((d) => d.id);
  await pushSettings(c);
  await pushQuestions(c);
  const dias = new Set((await db.attempts.toArray()).map((a) => dayKey(a.em)));
  for (const d of dias) await pushDay(c, d);
  for (let b = 0; b < N_BUCKETS; b++) await pushBucket(c, b);
  for (const id of existentes) {
    if (id.startsWith('att-') && !dias.has(id.slice(4))) await c.doc(id).delete();
    if (id.startsWith('qs-') && Number(id.slice(3)) >= qsParts) await c.doc(id).delete();
  }
  await pushHead(c);
}

/* ---------- Leitura ---------- */

async function pullAll(c: CollRef) {
  const docs = (await c.limit(1000).get()).docs.filter((d) => d.exists);
  const questions: Question[] = [];
  const attempts: Attempt[] = [];
  const cards: ReviewCard[] = [];
  const flashcards: Flashcard[] = [];
  let topics: Topic[] = [];
  let settings: Settings[] = [];
  for (const d of docs) {
    const x = d.data() ?? {};
    if (d.id === 'head') qsParts = Number(x.qsParts) || 0;
    else if (d.id === 'settings') settings = [x.settings as Settings];
    else if (d.id === 'topics') topics = x.topics as Topic[];
    else if (d.id.startsWith('qs-')) questions.push(...((x.questions as Question[]) ?? []));
    else if (d.id.startsWith('att-')) attempts.push(...((x.attempts as Attempt[]) ?? []));
    else if (d.id.startsWith('cards-')) {
      cards.push(...((x.cards as ReviewCard[]) ?? []).map((k) => ({ ...k, card: reviveCard(k.card) })));
      flashcards.push(...((x.flash as Flashcard[]) ?? []));
    }
  }
  attempts.sort((a, b) => a.em - b.em);
  await replaceAll({ questions, topics, attempts, cards, settings, flashcards }, { silent: true });
}

/* ---------- Fila de envio ---------- */

const pend = { all: false, questions: false, settings: false, days: new Set<string>(), buckets: new Set<number>() };
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

function queue(ch: Change) {
  if (ch.kind === 'all') pend.all = true;
  else if (ch.kind === 'questions') pend.questions = true;
  else if (ch.kind === 'settings') pend.settings = true;
  else if (ch.kind === 'flash') pend.buckets.add(ch.bucket);
  else {
    pend.days.add(ch.day);
    pend.buckets.add(ch.bucket);
  }
  if (!coll) return;
  setStatus({ state: 'saving' });
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 1200);
}

async function flush() {
  timer = null;
  const c = coll;
  if (!c || flushing) {
    if (c) timer = setTimeout(flush, 800);
    return;
  }
  flushing = true;
  const job = { all: pend.all, questions: pend.questions, settings: pend.settings, days: [...pend.days], buckets: [...pend.buckets] };
  pend.all = pend.questions = pend.settings = false;
  pend.days.clear();
  pend.buckets.clear();
  try {
    if (job.all) await pushAll(c);
    else {
      if (job.settings) await pushSettings(c);
      if (job.questions) await pushQuestions(c);
      for (const d of job.days) await pushDay(c, d);
      for (const b of job.buckets) await pushBucket(c, b);
      await pushHead(c);
    }
    setStatus({ state: 'synced', at: Date.now() });
  } catch (e) {
    // Devolve o trabalho para a fila; tenta de novo na próxima mudança ou ao reconectar.
    pend.all ||= job.all;
    pend.questions ||= job.questions;
    pend.settings ||= job.settings;
    job.days.forEach((d) => pend.days.add(d));
    job.buckets.forEach((b) => pend.buckets.add(b));
    setStatus({ state: 'error', msg: errMsg(e) });
  } finally {
    flushing = false;
  }
}

export function retrySync() {
  if (coll && !timer) flush();
}

/* ---------- Início ---------- */

let downloads: Downloads | null = null;
export function getDownloads() {
  return downloads;
}

export async function startCloud(): Promise<void> {
  onChange(queue);
  const rt = window.claude;
  if (!rt?.use) return;
  setStatus({ state: 'connecting' });
  rt.use('downloads').then((d) => (downloads = (d as Downloads) ?? null)).catch(() => {});
  try {
    const [cdb, user] = (await Promise.all([rt.use('db'), rt.use('user')])) as [CloudDB | null, CloudUser | null];
    const uid = user ? await user.id() : null;
    if (!cdb || !uid) {
      setStatus({ state: 'error', msg: 'Faça login no Claude para salvar seu progresso na nuvem.' });
      return;
    }
    const c = cdb.collection(`data/users/${uid}`);
    const head = await c.doc('head').get();
    if (head.exists) {
      await pullAll(c);
      // Mudanças feitas antes da conexão foram substituídas pela nuvem.
      pend.all = pend.questions = pend.settings = false;
      pend.days.clear();
      pend.buckets.clear();
    } else {
      const temDados = (await db.questions.count()) > 0 || (await db.attempts.count()) > 0;
      if (temDados) await pushAll(c);
    }
    coll = c;
    setStatus({ state: 'synced', at: Date.now() });
    window.addEventListener('online', retrySync);
    if (pend.all || pend.questions || pend.settings || pend.days.size) flush();
  } catch (e) {
    setStatus({ state: 'error', msg: errMsg(e) });
  }
}
