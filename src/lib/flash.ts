import type { Question } from '../types';

const LIMITE = 320;

function cortar(t: string, n = LIMITE): string {
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
}

/**
 * Texto do flashcard de uma questão errada. Usa o ponto-chave revisado
 * (`q.flash`) quando existe; senão monta um a partir da pergunta final do
 * enunciado e da alternativa correta.
 */
export function textoFlash(q: Question): { frente: string; verso: string } {
  if (q.flash?.frente && q.flash?.verso) return { frente: q.flash.frente, verso: q.flash.verso };
  const frases = q.enunciado.match(/[^.?!]+[.?!:]*/g)?.map((f) => f.trim()).filter(Boolean) ?? [q.enunciado];
  let frente = frases[frases.length - 1] ?? q.enunciado;
  // Pergunta curta ("Qual a conduta?") precisa do contexto da frase anterior.
  if (frente.length < 80 && frases.length > 1) frente = `${frases[frases.length - 2]} ${frente}`;
  const certa = q.alternativas[q.gabarito] ?? '';
  const verso = `${q.gabarito}) ${certa}` + (q.comentario ? `\n\n${cortar(q.comentario)}` : '');
  return { frente: cortar(frente), verso };
}
