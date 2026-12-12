import type { Card } from 'ts-fsrs';

export type AreaId = 'cm' | 'cir' | 'go' | 'ped' | 'prev';

export type Letra = 'A' | 'B' | 'C' | 'D' | 'E';
export const LETRAS: Letra[] = ['A', 'B', 'C', 'D', 'E'];

/** Como a questão cobra o conteúdo. */
export type Estilo = 'conduta' | 'diagnostico' | 'fisiopatologia' | 'epidemiologia' | 'etica-sus' | 'outro';

export interface Topic {
  /** ex.: "cm.cardiologia" */
  id: string;
  area: AreaId;
  nome: string;
  /** Peso relativo do tema dentro da área (não precisa somar 1). */
  peso: number;
  /** Criado automaticamente pelo importador (tema fora da taxonomia padrão). */
  custom?: boolean;
}

export interface Question {
  /** Id fixo (ex.: enare-2023-014) ou hash do conteúdo: reimportar não duplica. */
  id: string;
  instituicao: string;
  ano?: number;
  area: AreaId;
  topicId: string;
  subtema?: string;
  enunciado: string;
  alternativas: Partial<Record<Letra, string>>;
  gabarito: Letra;
  comentario?: string;
  /** Ponto-chave em formato de flashcard (usado quando você erra a questão). */
  flash?: { frente: string; verso: string };
  /** Figura: chave do banco de imagens oficial ou URL/data URL própria. */
  imagem?: string;
  /** Tema trocado à mão: reimportações não sobrescrevem. */
  temaEditado?: boolean;
  estilo?: Estilo;
  /** Questão anulada pela banca: fica fora da fila. */
  anulada?: boolean;
  criadaEm: number;
}

/** Tipo de erro — base do "diagnóstico cognitivo" (Fase 4 automatiza). */
export type TipoErro = 'conteudo' | 'leitura' | 'duvida-entre-duas';

/** Autoavaliação depois de acertar. */
export type Confianca = 'chutei' | 'ok' | 'facil';

export interface Attempt {
  id?: number;
  questionId: string;
  topicId: string;
  area: AreaId;
  marcada: Letra;
  correta: boolean;
  confianca?: Confianca;
  tipoErro?: TipoErro;
  /** Tempo de resposta em segundos. */
  tempoSeg: number;
  em: number;
}

/** Estado FSRS de uma questão (criado na primeira tentativa). */
export interface ReviewCard {
  questionId: string;
  topicId: string;
  card: Card;
}

/** Flashcard criado automaticamente quando você erra uma questão. */
export interface Flashcard {
  /** Uma por questão: o id da questão de origem. */
  questionId: string;
  topicId: string;
  area: AreaId;
  frente: string;
  verso: string;
  card: Card;
  criadoEm: number;
}

export interface Settings {
  id: 'singleton';
  provaNome: string;
  /** ISO yyyy-mm-dd */
  dataProva: string;
  especialidade: string;
  /** Questões novas por dia. */
  novasPorDia: number;
  /** Teto de revisões por dia. */
  revisoesPorDia: number;
  /** Retenção desejada pelo FSRS (0.8–0.95). */
  retencaoAlvo: number;
  /** Pesos das áreas na prova (ENARE: 20% cada). */
  pesoAreas: Record<AreaId, number>;
  /** Versão do banco oficial já aplicada (atualização automática). */
  bancoVersao?: number;
}
