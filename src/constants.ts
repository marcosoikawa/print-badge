import type { FontFamily, TemplateState } from './types';

/** Dimensões finais do crachá dobrado, em milímetros (retrato). */
export const BADGE_WIDTH_MM = 105;
export const BADGE_HEIGHT_MM = 130;

/**
 * Altura da folha impressa (frente + verso). O crachá é impresso em 105 × 260 mm
 * e dobrado ao meio (linha em BADGE_HEIGHT_MM), resultando no tamanho final
 * de 105 × 130 mm com verso.
 */
export const BADGE_SHEET_HEIGHT_MM = BADGE_HEIGHT_MM * 2;

/** Dimensões da folha A4 (retrato), em milímetros. Comportam 2 crachás lado a lado. */
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

/** Dimensões fixas da área reservada ao nome, em milímetros. */
export const NAME_BOX_WIDTH_MM = 70;
export const NAME_BOX_HEIGHT_MM = 50;

/** Margem de segurança (mm) aplicada quando a impressão NÃO é "sem borda". */
export const SAFE_MARGIN_MM = 4;

/** Opções de faixa (categoria) disponíveis na aba de geração. */
export const FAIXA_OPTIONS = ['Participante', 'Palestrante', 'Microsoft'] as const;

/**
 * Cor de fundo da faixa por categoria (chave normalizada sem acento/caixa):
 * Palestrante → vermelho, Participante → azul, Microsoft → vermelho.
 */
export const FAIXA_COLORS: Record<string, string> = {
  participante: '#2563eb',
  palestrante: '#dc2626',
  microsoft: '#dc2626',
};

/** Resolve a cor da faixa a partir da categoria, com fallback informado. */
export function resolveFaixaColor(
  faixa: string | undefined,
  fallback: string,
): string {
  if (!faixa) return fallback;
  const key = faixa
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return FAIXA_COLORS[key] ?? fallback;
}

/** Chave usada para persistir o template no localStorage. */
export const STORAGE_KEY = 'print-badge:template:v2';

/** Mapa de família de fonte para pilha de fontes CSS (pré-visualização). */
export const FONT_CSS: Record<FontFamily, string> = {
  Helvetica: 'Helvetica, Arial, sans-serif',
  Times: '"Times New Roman", Times, serif',
  Courier: '"Courier New", Courier, monospace',
};

/** Template inicial usado na primeira execução. */
export const DEFAULT_TEMPLATE: TemplateState = {
  imageDataUrl: null,
  imageType: null,
  // Centraliza a área do nome horizontalmente e a posiciona um pouco abaixo do meio.
  nameBox: {
    x: (BADGE_WIDTH_MM - NAME_BOX_WIDTH_MM) / 2,
    y: 45,
  },
  nameStyle: {
    family: 'Helvetica',
    bold: true,
    size: 28,
    color: '#111111',
    align: 'center',
  },
  companyStyle: {
    family: 'Helvetica',
    bold: false,
    size: 16,
    color: '#333333',
    align: 'center',
  },
  companyGap: 4,
  faixa: {
    enabled: true,
    // Faixa horizontal próxima ao rodapé do crachá.
    y: 108,
    height: 14,
    bgColor: '#2563eb',
    style: {
      family: 'Helvetica',
      bold: true,
      size: 18,
      color: '#ffffff',
      align: 'center',
    },
  },
};
