import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { StudyDB, ensureSeed, exportBackup, recordAnswer, restoreBackup, saveImport } from '../src/db';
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
    expect(await saveImport(r.questions, r.newTopics, d)).toEqual({ novas: 26, atualizadas: 0 });
    expect(await saveImport(r.questions, r.newTopics, d)).toEqual({ novas: 0, atualizadas: 26 });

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
