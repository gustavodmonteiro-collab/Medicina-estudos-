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
