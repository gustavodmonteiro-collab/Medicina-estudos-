/** Chaves usadas para dividir os dados em documentos na nuvem. */

export const N_BUCKETS = 16;

/** Grupo (0–15) do cartão FSRS de uma questão. */
export function bucketOf(questionId: string): number {
  let h = 0;
  for (let i = 0; i < questionId.length; i++) h = (h * 31 + questionId.charCodeAt(i)) >>> 0;
  return h % N_BUCKETS;
}

/** Dia local (yyyy-mm-dd) de um instante. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dayRange(key: string): [number, number] {
  const ini = new Date(key + 'T00:00:00').getTime();
  const fim = new Date(ini);
  fim.setDate(fim.getDate() + 1);
  return [ini, fim.getTime()];
}
