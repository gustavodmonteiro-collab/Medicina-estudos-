import { getDownloads } from './cloud';
import exemplos from './data/exemplos.json';
import { BANCO_VERSAO } from './data/oficial';
import { db, getSettings, saveImport, saveSettings } from './db';
import { contentId, parseImport } from './lib/importer';
import type { Question } from './types';

export async function carregarExemplos() {
  const topics = await db.topics.toArray();
  const r = parseImport(JSON.stringify(exemplos), 'exemplos.json', topics);
  return saveImport(r.questions, r.newTopics);
}

/** Questões oficiais ENARE 2020–2024 e ENAMED 2025–2026 (carregadas sob demanda). */
export { TOTAL_OFICIAIS } from './data/oficial';

export async function carregarBancoOficial() {
  const [{ default: banco }, topics] = await Promise.all([import('./data/enare-oficial.json'), db.topics.toArray()]);
  const r = parseImport(JSON.stringify(banco), 'enare-oficial.json', topics);
  // Versões antigas do banco usavam id derivado do texto: migra o histórico para o id fixo.
  const migrar = new Map(r.questions.map((q) => [q.id, contentId(q.enunciado, q.alternativas)]));
  const orfa = (q: Question) => (q.instituicao === 'ENARE' || q.instituicao === 'ENAMED') && !/^(enare|enamed)-\d{4}-\d{3}$/.test(q.id);
  const res = await saveImport(r.questions, r.newTopics, undefined, { migrar, orfa });
  const s = await getSettings();
  if (s.bancoVersao !== BANCO_VERSAO) await saveSettings({ ...s, bancoVersao: BANCO_VERSAO });
  return res;
}

/** Quem já carregou o banco oficial recebe as correções e novidades sem precisar recarregar. */
export async function atualizarBancoOficialSeNecessario(): Promise<boolean> {
  const s = await getSettings();
  if ((s.bancoVersao ?? 0) >= BANCO_VERSAO) return false;
  const temOficial = await db.questions.where('instituicao').anyOf('ENARE', 'ENAMED').count();
  if (!temOficial) return false;
  await carregarBancoOficial();
  return true;
}

/**
 * Oferece um arquivo para salvar. Dentro do Claude usa a capacidade
 * `downloads` (o visualizador bloqueia links de download comuns).
 * Retorna uma mensagem de erro, ou null se deu certo.
 */
export async function baixarArquivo(nome: string, conteudo: string, tipo = 'application/json'): Promise<string | null> {
  const dl = getDownloads();
  if (dl) {
    try {
      await dl.save({ filename: nome, data: conteudo });
      return null;
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined') return 'Download cancelado.';
      if (code === 'host_unavailable') return 'Este app do Claude não salva arquivos. Abra no navegador ou no computador.';
      return 'Não foi possível baixar o arquivo aqui.';
    }
  }
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return null;
}
