import exemplos from './data/exemplos.json';
import { db, saveImport } from './db';
import { parseImport } from './lib/importer';

export async function carregarExemplos() {
  const topics = await db.topics.toArray();
  const r = parseImport(JSON.stringify(exemplos), 'exemplos.json', topics);
  return saveImport(r.questions, r.newTopics);
}

export function baixarArquivo(nome: string, conteudo: string, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
