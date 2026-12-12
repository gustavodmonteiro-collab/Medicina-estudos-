import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { StudyDB, ensureSeed, exportBackup, recordAnswer, refineAnswer, restoreBackup, saveImport } from '../src/db';
import { contentId } from '../src/lib/importer';
import { DEFAULT_TOPICS } from '../src/data/taxonomy';
import { parseImport } from '../src/lib/importer';

const exemplos = readFileSync(new URL('../src/data/exemplos.json', import.meta.url), 'utf8');
let n = 0;
const freshDb = () => new StudyDB(`test-${n++}`);

describe('banco local', () => {
  it('semeia, importa sem duplicar, registra resposta e faz backup/restauração', async () => {
    const d = freshDb();
    await ensureSeed(d);
    await ensureSeed(d);
    expect(await d.topics.count()).toBe(DEFAULT_TOPICS.length);

    const r = parseImport(exemplos, 'exemplos.json', DEFAULT_TOPICS);
    expect(await saveImport(r.questions, r.newTopics, d)).toMatchObject({ novas: 26, atualizadas: 0 });
    expect(await saveImport(r.questions, r.newTopics, d)).toMatchObject({ novas: 0, atualizadas: 26 });

    const q = r.questions[0];
    const rc = await recordAnswer({ question: q, marcada: q.gabarito, confianca: 'ok', tempoSeg: 42 }, d);
    expect(rc.card.reps).toBe(1);
    await recordAnswer({ question: q, marcada: q.gabarito === 'A' ? 'B' : 'A', tipoErro: 'leitura', tempoSeg: 10 }, d);
    const atts = await d.attempts.toArray();
    expect(atts.map((a) => a.correta)).toEqual([true, false]);
    expect(atts[1].tipoErro).toBe('leitura');
    expect((await d.cards.get(q.id))!.card.reps).toBe(2);

    const backup = JSON.parse(JSON.stringify(await exportBackup(d)));
    const d2 = freshDb();
    await restoreBackup(backup, d2);
    expect(await d2.questions.count()).toBe(26);
    expect(await d2.attempts.count()).toBe(2);
    const c = await d2.cards.get(q.id);
    expect(c!.card.due).toBeInstanceOf(Date);
  });
});

describe('correções de histórico', () => {
  it('migra o histórico de um id antigo para o id fixo e remove órfãs sem histórico', async () => {
    const d = freshDb();
    await ensureSeed(d);
    const csv = 'instituicao,area,tema,enunciado,A,B,gabarito\nENARE,CM,Cardiologia,Texto um,x,y,A\nENARE,CM,Cardiologia,Texto dois,x,y,B';
    const antigo = parseImport(csv, 'a.csv', DEFAULT_TOPICS).questions;
    await saveImport(antigo, [], d);
    await recordAnswer({ question: antigo[0], marcada: 'A', tempoSeg: 5 }, d);

    // Nova versão: id fixo e texto da segunda questão corrigido.
    const csv2 = 'id,instituicao,area,tema,enunciado,A,B,gabarito\nenare-2020-001,ENARE,CM,Pneumologia,Texto um,x,y,A\nenare-2020-002,ENARE,CM,Cardiologia,Texto dois corrigido,x,y,B';
    const novo = parseImport(csv2, 'b.csv', DEFAULT_TOPICS).questions;
    const migrar = new Map(novo.map((q) => [q.id, contentId(q.enunciado, q.alternativas)]));
    const r = await saveImport(novo, [], d, { migrar, orfa: (q) => !q.id.startsWith('enare-') });
    expect(r).toEqual({ novas: 1, atualizadas: 1, removidas: 1 });
    expect((await d.questions.toArray()).map((q) => q.id).sort()).toEqual(['enare-2020-001', 'enare-2020-002']);
    const att = (await d.attempts.toArray())[0];
    expect(att.questionId).toBe('enare-2020-001');
    expect(att.topicId).toBe('cm.pneumologia');
    expect((await d.cards.get('enare-2020-001'))!.topicId).toBe('cm.pneumologia');
  });

  it('leva o histórico junto quando o tema da questão muda', async () => {
    const d = freshDb();
    await ensureSeed(d);
    const q1 = parseImport('id,area,tema,enunciado,A,B,gabarito\nx1,CM,Cardiologia,T,a,b,A', 'a.csv', DEFAULT_TOPICS).questions;
    await saveImport(q1, [], d);
    await recordAnswer({ question: q1[0], marcada: 'B', tempoSeg: 5 }, d);
    const q2 = parseImport('id,area,tema,enunciado,A,B,gabarito\nx1,CM,Nefrologia,T,a,b,A', 'a.csv', DEFAULT_TOPICS).questions;
    await saveImport(q2, [], d);
    expect((await d.attempts.toArray())[0].topicId).toBe('cm.nefrologia');
  });

  it('grava a resposta ao revelar e refina depois com a confiança', async () => {
    const d = freshDb();
    await ensureSeed(d);
    const [q] = parseImport('id,area,tema,enunciado,A,B,gabarito\nx1,CM,Cardiologia,T,a,b,A', 'a.csv', DEFAULT_TOPICS).questions;
    await saveImport([q], [], d);
    const reg = await recordAnswer({ question: q, marcada: 'A', confianca: 'ok', tempoSeg: 5 }, d);
    const okDue = (await d.cards.get(q.id))!.card.due.getTime();
    await refineAnswer(reg, { confianca: 'chutei' }, d);
    expect((await d.attempts.toArray())[0].confianca).toBe('chutei');
    expect(await d.attempts.count()).toBe(1);
    expect((await d.cards.get(q.id))!.card.due.getTime()).toBeLessThanOrEqual(okDue);
  });
});

describe('flashcards e previsão', () => {
  it('errar cria flashcard (uma vez), revisar reagenda, trocar tema acompanha, backup preserva', async () => {
    const { reviewFlash, setTema, criarFlashDosErros } = await import('../src/db');
    const d = freshDb();
    await ensureSeed(d);
    const r = parseImport(exemplos, 'exemplos.json', DEFAULT_TOPICS);
    await saveImport(r.questions, r.newTopics, d);
    const [q1, q2] = r.questions;
    const errada = (q: typeof q1) => (q.gabarito === 'A' ? 'B' : 'A');
    await recordAnswer({ question: q1, marcada: q1.gabarito, tempoSeg: 5 }, d);
    expect(await d.flashcards.count()).toBe(0);
    await recordAnswer({ question: q1, marcada: errada(q1), tempoSeg: 5 }, d);
    await recordAnswer({ question: q1, marcada: errada(q1), tempoSeg: 5 }, d);
    expect(await d.flashcards.count()).toBe(1);
    const f = (await d.flashcards.get(q1.id))!;
    expect(f.verso).toContain(q1.alternativas[q1.gabarito]!);

    await reviewFlash(q1.id, 3, new Date(), d);
    expect(new Date((await d.flashcards.get(q1.id))!.card.due).getTime()).toBeGreaterThan(Date.now());

    const outro = DEFAULT_TOPICS.find((t) => t.area === 'prev')!;
    await setTema(q1.id, outro, d);
    expect((await d.flashcards.get(q1.id))!).toMatchObject({ topicId: outro.id, area: 'prev' });

    // Erro registrado antes de existir flashcard (versões antigas): cria sob demanda.
    await d.attempts.add({ questionId: q2.id, topicId: q2.topicId, area: q2.area, marcada: errada(q2), correta: false, tempoSeg: 3, em: Date.now() });
    expect(await criarFlashDosErros(d)).toBe(1);
    expect(await criarFlashDosErros(d)).toBe(0);

    const d2 = freshDb();
    await restoreBackup(JSON.parse(JSON.stringify(await exportBackup(d))), d2);
    expect(await d2.flashcards.count()).toBe(2);
    expect((await d2.flashcards.get(q1.id))!.card.due).toBeInstanceOf(Date);
  });

  it('usa o ponto-chave revisado do banco oficial no flashcard', async () => {
    const { textoFlash } = await import('../src/lib/flash');
    const banco = JSON.parse(readFileSync(new URL('../src/data/enare-oficial.json', import.meta.url), 'utf8'));
    const qs = parseImport(JSON.stringify(banco), 'b.json', DEFAULT_TOPICS).questions;
    const q = qs.find((x) => x.id === 'enare-2023-001')!;
    expect(q.comentario).toMatch(/MELD/);
    expect(textoFlash(q).frente).toMatch(/Child-Pugh/);
    const semFlash = qs.find((x) => !x.flash)!;
    expect(textoFlash(semFlash).verso.startsWith(`${semFlash.gabarito})`)).toBe(true);
  });

  it('prevê a nota pela primeira tentativa e mostra evolução', async () => {
    const { preverNota, evolucaoSemanal } = await import('../src/lib/previsao');
    const { DEFAULT_SETTINGS } = await import('../src/db');
    const qs = parseImport(exemplos, 'exemplos.json', DEFAULT_TOPICS).questions;
    const now = new Date('2026-06-01T12:00:00');
    const mk = (i: number, correta: boolean, diasAtras: number) => ({
      questionId: `q${i}`, topicId: qs[i % qs.length].topicId, area: qs[i % qs.length].area,
      marcada: 'A' as const, correta, tempoSeg: 60, em: now.getTime() - diasAtras * 86_400_000,
    });
    expect(preverNota(DEFAULT_TOPICS, [mk(1, true, 1)], DEFAULT_SETTINGS, qs, now.getTime())).toBeNull();
    // Mês passado: 40% de acerto; última semana: 90%.
    const atts = [
      ...Array.from({ length: 30 }, (_, i) => mk(i, i % 5 < 2, 30)),
      ...Array.from({ length: 30 }, (_, i) => mk(100 + i, i % 10 < 9, 2)),
      // Revisão acertada de questão já vista não conta.
      ...Array.from({ length: 30 }, (_, i) => mk(i, true, 1)),
    ];
    const p = preverNota(DEFAULT_TOPICS, atts, DEFAULT_SETTINGS, qs, now.getTime())!;
    expect(p.questoes).toBe(60);
    expect(p.nota).toBeGreaterThan(0.55);
    expect(p.nota).toBeLessThan(0.8);
    expect(p.min).toBeLessThan(p.nota);
    expect(p.max).toBeGreaterThan(p.nota);
    const evo = evolucaoSemanal(DEFAULT_TOPICS, atts, DEFAULT_SETTINGS, qs, now, 8);
    expect(evo).toHaveLength(8);
    expect(evo[0].nota).toBeNull();
    expect(evo[7].nota!).toBeGreaterThan(evo[5].nota!);
  });
});
