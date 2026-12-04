import type { AreaId, Topic } from '../types';

export const AREAS: Record<AreaId, string> = {
  cm: 'Clínica Médica',
  cir: 'Cirurgia',
  go: 'Ginecologia e Obstetrícia',
  ped: 'Pediatria',
  prev: 'Medicina Preventiva',
};

export const AREA_IDS = Object.keys(AREAS) as AreaId[];

/**
 * Pesos INICIAIS dos temas dentro de cada área.
 *
 * São estimativas de incidência para o ENARE (acesso direto), usadas
 * até existirem provas importadas suficientes. Na Fase 2 o "raio-X das
 * bancas" recalcula esses pesos a partir das provas reais. Todos podem
 * ser editados.
 */
const TEMAS: Record<AreaId, [string, number][]> = {
  cm: [
    ['Cardiologia', 16],
    ['Infectologia', 16],
    ['Endocrinologia', 12],
    ['Pneumologia', 10],
    ['Nefrologia', 10],
    ['Gastroenterologia e Hepatologia', 10],
    ['Hematologia', 8],
    ['Reumatologia', 7],
    ['Neurologia', 7],
    ['Emergência e Terapia Intensiva', 4],
    ['Psiquiatria', 6],
    ['Dermatologia', 3],
  ],
  cir: [
    ['Trauma', 25],
    ['Abdome Agudo', 15],
    ['Cirurgia do Aparelho Digestivo', 15],
    ['Pré e Pós-operatório', 10],
    ['Hérnias e Parede Abdominal', 8],
    ['Urologia', 7],
    ['Cirurgia Vascular', 6],
    ['Coloproctologia', 6],
    ['Cabeça e Pescoço', 5],
    ['Queimaduras', 3],
    ['Oncologia Cirúrgica', 4],
  ],
  go: [
    ['Pré-natal', 15],
    ['Síndromes Hipertensivas da Gestação', 12],
    ['Sangramentos da Gestação', 12],
    ['Oncologia Ginecológica e Rastreamento', 12],
    ['Trabalho de Parto e Parto', 10],
    ['Infecções Genitais e ISTs', 10],
    ['Ginecologia Endócrina', 8],
    ['Planejamento Familiar', 7],
    ['Diabetes Gestacional', 6],
    ['Climatério', 5],
    ['Mastologia', 5],
    ['Uroginecologia e Prolapso', 2],
  ],
  ped: [
    ['Neonatologia', 20],
    ['Imunizações', 12],
    ['Infecções Respiratórias', 12],
    ['Crescimento e Desenvolvimento', 10],
    ['Aleitamento e Nutrição', 10],
    ['Doenças Exantemáticas', 8],
    ['Diarreia e Desidratação', 8],
    ['Emergências Pediátricas', 8],
    ['Nefrologia Pediátrica', 5],
    ['Cardiologia Pediátrica', 4],
    ['Neurologia Pediátrica', 5],
    ['Gastroenterologia Pediátrica', 5],
    ['Infectologia Pediátrica', 5],
    ['Endocrinologia Pediátrica', 4],
    ['Adolescência', 4],
    ['Onco-hematologia Pediátrica', 4],
    ['Cirurgia Pediátrica', 3],
  ],
  prev: [
    ['Epidemiologia e Bioestatística', 20],
    ['SUS: Princípios e Legislação', 18],
    ['Estudos Epidemiológicos', 15],
    ['Atenção Primária e ESF', 12],
    ['Vigilância em Saúde', 12],
    ['Saúde do Trabalhador', 8],
    ['Ética Médica', 8],
    ['Testes Diagnósticos', 7],
    ['Populações Vulneráveis e Determinantes Sociais', 4],
  ],
};

export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function topicId(area: AreaId, nome: string): string {
  return `${area}.${slug(nome)}`;
}

export const DEFAULT_TOPICS: Topic[] = AREA_IDS.flatMap((area) =>
  TEMAS[area].map(([nome, peso]) => ({ id: topicId(area, nome), area, nome, peso })),
);

/** Peso dado a um tema criado pelo importador (fora da taxonomia). */
export const PESO_TEMA_CUSTOM = 3;

/** Aceita "Clínica Médica", "clinica", "CM", "GO", "Preventiva" etc. */
export function parseArea(raw: string): AreaId | null {
  const s = slug(raw);
  if (!s) return null;
  if ((AREA_IDS as string[]).includes(s)) return s as AreaId;
  if (s.startsWith('clinica') || s === 'clin') return 'cm';
  if (s.startsWith('cirurgia') || s === 'cirurgia-geral') return 'cir';
  if (s.startsWith('ginecologia') || s.startsWith('obstetricia') || s === 'gineco' || s === 'g-o') return 'go';
  if (s.startsWith('pediatria') || s === 'pedi') return 'ped';
  if (s.includes('preventiva') || s.includes('saude-coletiva') || s.includes('social') || s === 'mps')
    return 'prev';
  return null;
}
