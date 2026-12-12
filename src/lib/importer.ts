import Papa from 'papaparse';
import { DEFAULT_TOPICS, PESO_TEMA_CUSTOM, parseArea, slug, topicId } from '../data/taxonomy';
import { LETRAS, type AreaId, type Estilo, type Letra, type Question, type Topic } from '../types';

export interface ImportError {
  /** Linha (CSV) ou índice + 1 (JSON). */
  linha: number;
  msg: string;
}

export interface ImportResult {
  questions: Question[];
  newTopics: Topic[];
  errors: ImportError[];
}

const ESTILOS: Estilo[] = ['conduta', 'diagnostico', 'fisiopatologia', 'epidemiologia', 'etica-sus', 'outro'];

/** Hash estável (cyrb53) → id da questão. */
export function hashId(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'q' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function normalizeForHash(s: string): string {
  return slug(s);
}

type Raw = Record<string, unknown>;

/** Normaliza as chaves: "Enunciado" → "enunciado", "Comentário" → "comentario". */
function normKeys(row: Raw): Raw {
  const out: Raw = {};
  for (const [k, v] of Object.entries(row)) out[slug(k).replace(/-/g, '_')] = v;
  return out;
}

function str(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

/** Encontra o tema na taxonomia; se não existir, cria um tema "custom". */
function resolveTopic(area: AreaId, temaRaw: string, topics: Map<string, Topic>, created: Map<string, Topic>): Topic {
  const s = slug(temaRaw);
  const inArea = [...topics.values(), ...created.values()].filter((t) => t.area === area);
  const exact = inArea.find((t) => slug(t.nome) === s);
  if (exact) return exact;
  // Correspondência parcial: "cardio" → Cardiologia; "Gastroenterologia" → "Gastroenterologia e Hepatologia".
  if (s.length >= 4) {
    const partial = inArea.find((t) => slug(t.nome).startsWith(s) || s.startsWith(slug(t.nome)));
    if (partial) return partial;
  }
  // Tema da taxonomia padrão que ainda não existe neste banco (ex.: criado numa versão nova do app).
  const padrao = DEFAULT_TOPICS.find((t) => t.area === area && slug(t.nome) === s);
  const t: Topic = padrao ? { ...padrao } : { id: topicId(area, temaRaw), area, nome: temaRaw.trim(), peso: PESO_TEMA_CUSTOM, custom: true };
  created.set(t.id, t);
  return t;
}

function readAlternativas(r: Raw): Partial<Record<Letra, string>> {
  const alts: Partial<Record<Letra, string>> = {};
  const fromObj = r.alternativas;
  if (Array.isArray(fromObj)) {
    fromObj.forEach((v, i) => {
      if (i < LETRAS.length && str(v)) alts[LETRAS[i]] = str(v);
    });
  } else if (fromObj && typeof fromObj === 'object') {
    for (const [k, v] of Object.entries(fromObj as Raw)) {
      const L = k.trim().toUpperCase() as Letra;
      if (LETRAS.includes(L) && str(v)) alts[L] = str(v);
    }
  }
  for (const L of LETRAS) {
    const v = str(r[L.toLowerCase()] ?? r[`alternativa_${L.toLowerCase()}`]);
    if (v) alts[L] = v;
  }
  return alts;
}

/** Id derivado do conteúdo (usado quando a linha não traz `id`). */
export function contentId(enunciado: string, alternativas: Partial<Record<Letra, string>>): string {
  const letras = Object.keys(alternativas) as Letra[]; // mesma ordem de antes: ids antigos continuam iguais
  return hashId(normalizeForHash(enunciado) + '|' + letras.map((L) => normalizeForHash(alternativas[L]!)).join('|'));
}

function readFlash(r: Raw): Question['flash'] {
  const f = (r.flash && typeof r.flash === 'object' ? r.flash : {}) as Raw;
  const frente = str(f.frente ?? r.flash_frente);
  const verso = str(f.verso ?? r.flash_verso);
  return frente && verso ? { frente, verso } : undefined;
}

function rowToQuestion(
  raw: Raw,
  linha: number,
  topics: Map<string, Topic>,
  created: Map<string, Topic>,
  now: number,
): Question | ImportError {
  const r = normKeys(raw);
  const enunciado = str(r.enunciado);
  if (!enunciado) return { linha, msg: 'Enunciado vazio' };

  const area = parseArea(str(r.area ?? r.grande_area));
  if (!area) return { linha, msg: `Área inválida: "${str(r.area)}" (use CM, Cirurgia, GO, Pediatria ou Preventiva)` };

  const tema = str(r.tema);
  if (!tema) return { linha, msg: 'Tema vazio' };

  const alternativas = readAlternativas(r);
  const letras = Object.keys(alternativas) as Letra[];
  if (letras.length < 2) return { linha, msg: 'Menos de 2 alternativas' };

  const gabarito = str(r.gabarito ?? r.resposta).toUpperCase() as Letra;
  if (!LETRAS.includes(gabarito)) return { linha, msg: `Gabarito inválido: "${str(r.gabarito)}"` };
  if (!alternativas[gabarito]) return { linha, msg: `Gabarito ${gabarito} não corresponde a nenhuma alternativa` };

  const topic = resolveTopic(area, tema, topics, created);
  const anoN = Number(str(r.ano));
  const estiloRaw = slug(str(r.estilo)) as Estilo;
  const anulada = ['sim', 's', 'true', '1', 'x'].includes(slug(str(r.anulada)));

  // Um `id` explícito (ex.: "enare-2023-014") mantém o histórico mesmo se o texto for corrigido depois.
  const idExplicito = str(r.id).replace(/[^\w.-]/g, '').slice(0, 80);
  return {
    id: idExplicito || contentId(enunciado, alternativas),
    instituicao: str(r.instituicao ?? r.banca) || 'Sem instituição',
    ano: Number.isFinite(anoN) && anoN > 1900 ? anoN : undefined,
    area,
    topicId: topic.id,
    subtema: str(r.subtema) || undefined,
    enunciado,
    alternativas,
    gabarito,
    comentario: str(r.comentario) || undefined,
    flash: readFlash(r),
    imagem: str(r.imagem) || undefined,
    estilo: ESTILOS.includes(estiloRaw) ? estiloRaw : undefined,
    anulada: anulada || undefined,
    criadaEm: now,
  };
}

function parseRows(text: string, filename: string): { rows: Raw[]; offset: number; errors: ImportError[] } {
  const isJson = filename.toLowerCase().endsWith('.json') || /^\s*[[{]/.test(text);
  if (isJson) {
    try {
      const data = JSON.parse(text);
      const rows = Array.isArray(data) ? data : Array.isArray(data?.questoes) ? data.questoes : null;
      if (!rows) return { rows: [], offset: 1, errors: [{ linha: 0, msg: 'JSON deve ser uma lista ou { "questoes": [...] }' }] };
      return { rows, offset: 1, errors: [] };
    } catch (e) {
      return { rows: [], offset: 1, errors: [{ linha: 0, msg: `JSON inválido: ${(e as Error).message}` }] };
    }
  }
  const parsed = Papa.parse<Raw>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    // Aceita "," e ";" (Excel em português exporta com ";").
    delimitersToGuess: [',', ';', '\t'],
  });
  const errors = parsed.errors.map((e) => ({ linha: (e.row ?? 0) + 2, msg: e.message }));
  return { rows: parsed.data, offset: 2, errors };
}

/**
 * Converte CSV/JSON em questões. Não grava nada: a tela de importação
 * mostra a prévia e só então salva.
 */
export function parseImport(text: string, filename: string, existingTopics: Topic[], now = Date.now()): ImportResult {
  const topics = new Map(existingTopics.map((t) => [t.id, t]));
  const created = new Map<string, Topic>();
  const { rows, offset, errors } = parseRows(text, filename);
  const questions: Question[] = [];
  const seen = new Set<string>();

  rows.forEach((row, i) => {
    const res = rowToQuestion(row, i + offset, topics, created, now);
    if ('msg' in res) errors.push(res);
    else if (seen.has(res.id)) errors.push({ linha: i + offset, msg: 'Questão duplicada no arquivo (ignorada)' });
    else {
      seen.add(res.id);
      questions.push(res);
    }
  });

  return { questions, newTopics: [...created.values()], errors };
}
