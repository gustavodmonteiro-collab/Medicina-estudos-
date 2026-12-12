import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_TOPICS, parseArea } from '../src/data/taxonomy';
import { parseImport } from '../src/lib/importer';
import { incidencias, rankTopics, scoreTopic } from '../src/lib/priority';
import { gradeFrom, newCard, retrievability, review, State } from '../src/lib/srs';
import { buildToday, diasAte } from '../src/lib/today';
import { DEFAULT_SETTINGS } from '../src/db';
import type { Attempt, ReviewCard } from '../src/types';
import { Rating } from 'ts-fsrs';

const exemplos = readFileSync(new URL('../src/data/exemplos.json', import.meta.url), 'utf8');
const NOW = new Date('2026-12-02T12:00:00');

describe('taxonomia', () => {
  it('reconhece as áreas em vários formatos', () => {
    expect(parseArea('Clínica Médica')).toBe('cm');
    expect(parseArea('CM')).toBe('cm');
    expect(parseArea('Cirurgia Geral')).toBe('cir');
    expect(parseArea('Ginecologia e Obstetrícia')).toBe('go');
    expect(parseArea('GO')).toBe('go');
    expect(parseArea('Pediatria')).toBe('ped');
    expect(parseArea('Medicina Preventiva e Social')).toBe('prev');
    expect(parseArea('Saúde Coletiva')).toBe('prev');
    expect(parseArea('Dermatologia')).toBeNull();
  });

  it('incidências somam 1 e áreas do ENARE valem 20% cada', () => {
    const inc = incidencias(DEFAULT_TOPICS, DEFAULT_SETTINGS.pesoAreas);
    const total = [...inc.values()].reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 6);
    const cm = DEFAULT_TOPICS.filter((t) => t.area === 'cm').reduce((s, t) => s + inc.get(t.id)!, 0);
    expect(cm).toBeCloseTo(0.2, 6);
  });
});

describe('importador', () => {
  it('importa todas as questões de exemplo sem erro', () => {
    const r = parseImport(exemplos, 'exemplos.json', DEFAULT_TOPICS, NOW.getTime());
    expect(r.errors).toEqual([]);
    expect(r.questions).toHaveLength(26);
    expect(r.newTopics).toEqual([]);
    // Todas mapeadas para temas da taxonomia
    const ids = new Set(DEFAULT_TOPICS.map((t) => t.id));
    for (const q of r.questions) expect(ids.has(q.topicId)).toBe(true);
  });

  it('importa CSV com ";" e aspas, e mapeia tema parcial', () => {
    const csv = [
      'Instituição;Ano;Área;Tema;Enunciado;A;B;C;D;Gabarito',
      'ENARE;2025;Clínica;cardio;"Enunciado; com ponto e vírgula";a;b;c;d;b',
    ].join('\n');
    const r = parseImport(csv, 'x.csv', DEFAULT_TOPICS);
    expect(r.errors).toEqual([]);
    expect(r.questions[0].topicId).toBe('cm.cardiologia');
    expect(r.questions[0].enunciado).toBe('Enunciado; com ponto e vírgula');
    expect(r.questions[0].gabarito).toBe('B');
  });

  it('cria tema custom quando não existe na taxonomia', () => {
    const csv = 'area,tema,enunciado,A,B,gabarito\nCM,Geriatria,Texto,x,y,A';
    const r = parseImport(csv, 'x.csv', DEFAULT_TOPICS);
    expect(r.newTopics).toHaveLength(1);
    expect(r.newTopics[0]).toMatchObject({ area: 'cm', nome: 'Geriatria', custom: true });
  });

  it('aponta erros por linha', () => {
    const csv = [
      'area,tema,enunciado,A,B,gabarito',
      'XYZ,Cardio,Texto 1,x,y,A',
      'CM,Cardio,,x,y,A',
      'CM,Cardio,Texto 3,x,y,E',
      'CM,Cardio,Texto 4,x,y,A',
      'CM,Cardio,Texto 4,x,y,A',
    ].join('\n');
    const r = parseImport(csv, 'x.csv', DEFAULT_TOPICS);
    expect(r.questions).toHaveLength(1);
    expect(r.errors.map((e) => e.linha)).toEqual([2, 3, 4, 6]);
  });

  it('id é estável: mesma questão → mesmo id', () => {
    const a = parseImport(exemplos, 'a.json', DEFAULT_TOPICS).questions[0].id;
    const b = parseImport(exemplos, 'b.json', DEFAULT_TOPICS).questions[0].id;
    expect(a).toBe(b);
  });
});

describe('FSRS', () => {
  it('converte resultado em nota', () => {
    expect(gradeFrom(false)).toBe(Rating.Again);
    expect(gradeFrom(true, 'chutei')).toBe(Rating.Hard);
    expect(gradeFrom(true, 'ok')).toBe(Rating.Good);
    expect(gradeFrom(true, 'facil')).toBe(Rating.Easy);
  });

  it('acertar espaça mais que errar', () => {
    const c0 = newCard(NOW);
    expect(retrievability(c0, NOW)).toBe(0);
    const certo = review(c0, true, 'facil', NOW);
    const errado = review(c0, false, undefined, NOW);
    expect(certo.due.getTime()).toBeGreaterThan(errado.due.getTime());
    expect(certo.state).not.toBe(State.New);
  });
});

describe('prioridade', () => {
  it('segue a ordem esperada', () => {
    const nunca = scoreTopic(1, { tentativas: 0, acertos: 0, retencao: null }).prioridade;
    const fracoEsquecido = scoreTopic(1, { tentativas: 10, acertos: 2, retencao: 0.3 }).prioridade;
    const fracoFresco = scoreTopic(1, { tentativas: 10, acertos: 2, retencao: 0.95 }).prioridade;
    const dominado = scoreTopic(1, { tentativas: 20, acertos: 19, retencao: 0.95 }).prioridade;
    expect(fracoEsquecido).toBeGreaterThan(nunca);
    expect(nunca).toBeGreaterThan(fracoFresco);
    expect(fracoFresco).toBeGreaterThan(dominado);
  });

  it('incidência pesa: tema de alta incidência vence o de baixa com mesmo desempenho', () => {
    const r = rankTopics(DEFAULT_TOPICS, [], [], DEFAULT_SETTINGS, NOW);
    const pos = (id: string) => r.findIndex((x) => x.topic.id === id);
    expect(pos('cir.trauma')).toBeLessThan(pos('cir.queimaduras'));
  });
});

describe('fila do dia', () => {
  const { questions } = parseImport(exemplos, 'exemplos.json', DEFAULT_TOPICS, NOW.getTime());
  const base = { questions, topics: DEFAULT_TOPICS, settings: { ...DEFAULT_SETTINGS, novasPorDia: 10 }, now: NOW };

  it('sem histórico: só questões novas, limitadas e variando temas', () => {
    const p = buildToday({ ...base, cards: [], attempts: [] });
    expect(p.revisoes).toHaveLength(0);
    expect(p.novas).toHaveLength(10);
    expect(new Set(p.novas.map((n) => n.topicId)).size).toBeGreaterThan(5);
    expect(p.minutosEstimados).toBe(20);
  });

  it('revisões vencidas entram e questões já vistas não voltam como novas', () => {
    const q = questions[0];
    const ontem = new Date(NOW.getTime() - 86_400_000);
    const card: ReviewCard = { questionId: q.id, topicId: q.topicId, card: review(newCard(ontem), false, undefined, ontem) };
    const attempt: Attempt = { questionId: q.id, topicId: q.topicId, area: q.area, marcada: 'A', correta: false, tempoSeg: 60, em: ontem.getTime() };
    const p = buildToday({ ...base, cards: [card], attempts: [attempt] });
    expect(p.revisoes.map((r) => r.questionId)).toEqual([q.id]);
    expect(p.novas.some((n) => n.questionId === q.id)).toBe(false);
  });

  it('desconta as novas já feitas hoje', () => {
    const feitas = questions.slice(0, 4).map((q): Attempt => ({
      questionId: q.id, topicId: q.topicId, area: q.area, marcada: q.gabarito, correta: true, tempoSeg: 30, em: NOW.getTime() - 3_600_000,
    }));
    const cards = questions.slice(0, 4).map((q): ReviewCard => ({ questionId: q.id, topicId: q.topicId, card: review(newCard(NOW), true, 'ok', NOW) }));
    const p = buildToday({ ...base, cards, attempts: feitas });
    expect(p.novasFeitasHoje).toBe(4);
    expect(p.novas).toHaveLength(6);
  });

  it('ignora questões anuladas', () => {
    const anuladas = questions.map((q) => ({ ...q, anulada: true }));
    const p = buildToday({ ...base, questions: anuladas, cards: [], attempts: [] });
    expect(p.novas).toHaveLength(0);
  });

  it('conta dias até a prova', () => {
    expect(diasAte('2026-12-12', NOW)).toBe(10);
  });
});

describe('banco oficial ENARE/ENAMED', () => {
  it('importa todas as questões sem erros e só com temas da taxonomia', async () => {
    const { default: banco } = await import('../src/data/enare-oficial.json');
    const { TOTAL_OFICIAIS } = await import('../src/data/oficial');
    const r = parseImport(JSON.stringify(banco), 'enare-oficial.json', DEFAULT_TOPICS);
    expect(r.errors).toEqual([]);
    expect(r.questions.length).toBe(TOTAL_OFICIAIS);
    expect(r.newTopics).toEqual([]);
    expect(new Set(r.questions.map((q) => q.id)).size).toBe(TOTAL_OFICIAIS);
    const porAno = new Map<number, number>();
    for (const q of r.questions) porAno.set(q.ano!, (porAno.get(q.ano!) ?? 0) + 1);
    expect([...porAno.keys()].sort()).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    for (const q of r.questions) {
      expect(q.alternativas[q.gabarito]).toBeTruthy();
      expect(Object.keys(q.alternativas).length).toBe(q.ano! >= 2025 ? 4 : 5);
    }
  });
});

describe('tema da taxonomia ausente no banco', () => {
  it('usa o peso padrão em vez do peso custom', () => {
    const semPsiq = DEFAULT_TOPICS.filter((t) => t.nome !== 'Psiquiatria');
    const r = parseImport('area,tema,enunciado,A,B,gabarito\nCM,Psiquiatria,Texto,x,y,A', 'x.csv', semPsiq);
    expect(r.newTopics).toHaveLength(1);
    expect(r.newTopics[0].custom).toBeFalsy();
    expect(r.newTopics[0].peso).toBe(DEFAULT_TOPICS.find((t) => t.nome === 'Psiquiatria')!.peso);
  });
});

describe('raio-X e simulado', () => {
  it('a incidência real puxa o tema que mais cai para cima', async () => {
    const { raioX } = await import('../src/lib/priority');
    const topics = DEFAULT_TOPICS.filter((t) => t.area === 'cm');
    const qs = Array.from({ length: 40 }, (_, i) => ({ id: `q${i}`, instituicao: 'ENAMED', area: 'cm', topicId: 'cm.reumatologia' }) as never);
    const sem = incidencias(topics, DEFAULT_SETTINGS.pesoAreas).get('cm.reumatologia')!;
    const com = incidencias(topics, DEFAULT_SETTINGS.pesoAreas, raioX(qs)).get('cm.reumatologia')!;
    expect(com).toBeGreaterThan(sem * 3);
  });

  it('monta simulado misto proporcional às áreas e corrige', async () => {
    const { montarSimulado, corrigir, provasDisponiveis } = await import('../src/lib/simulado');
    const { default: banco } = await import('../src/data/enare-oficial.json');
    const qs = parseImport(JSON.stringify(banco), 'b.json', DEFAULT_TOPICS).questions;
    const ids = montarSimulado(qs, [], DEFAULT_SETTINGS.pesoAreas, { fonte: 'misto', n: 50, soNovas: true });
    expect(ids).toHaveLength(50);
    expect(new Set(ids).size).toBe(50);
    const byId = new Map(qs.map((q) => [q.id, q]));
    const porArea = new Map<string, number>();
    for (const id of ids) porArea.set(byId.get(id)!.area, (porArea.get(byId.get(id)!.area) ?? 0) + 1);
    expect([...porArea.values()]).toEqual([10, 10, 10, 10, 10]);

    const prova = montarSimulado(qs, [], DEFAULT_SETTINGS.pesoAreas, { fonte: 'ENAMED 2026', n: 0, soNovas: false });
    expect(prova).toHaveLength(qs.filter((q) => q.instituicao === 'ENAMED' && q.ano === 2026 && !q.anulada).length);
    expect(prova[0]).toBe('enamed-2026-001');
    expect(provasDisponiveis(qs).map((p) => p.chave)[0]).toMatch(/2026/);

    const questoes = prova.slice(0, 3).map((id) => byId.get(id)!);
    const r = corrigir(questoes, { [questoes[0].id]: questoes[0].gabarito, [questoes[1].id]: questoes[1].gabarito === 'A' ? 'B' : 'A' });
    expect(r).toMatchObject({ total: 3, acertos: 1, brancos: 1, erradas: [questoes[1].id] });
  });
});
