import type { FontFamily, TemplateState } from './types';
import defaultBadgeImageUrl from './assets/ai-insights-build-2026.png';

/** Dimensões finais do crachá dobrado, em milímetros (retrato). */
export const BADGE_WIDTH_MM = 105;
export const BADGE_HEIGHT_MM = 140;

/**
 * Altura da folha impressa (frente + verso). O crachá é impresso em 105 × 280 mm
 * e dobrado ao meio (linha em BADGE_HEIGHT_MM), resultando no tamanho final
 * de 105 × 140 mm com verso.
 */
export const BADGE_SHEET_HEIGHT_MM = BADGE_HEIGHT_MM * 2;

/** Dimensões da folha A4 (retrato), em milímetros. Comportam 2 crachás lado a lado. */
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

/** Dimensões fixas da área reservada ao nome, em milímetros. */
export const NAME_BOX_WIDTH_MM = 70;
export const COMPANY_TEXT_SIDE_MARGIN_MM = 2;
// A área branca da arte é de 70 × 50 mm. Nome, cargo (apenas para Speaker/
// Microsoft) e empresa são distribuídos dentro dessa altura.
export const NAME_BOX_HEIGHT_MM = 50;

/** Margem de segurança (mm) aplicada quando a impressão NÃO é "sem borda". */
export const SAFE_MARGIN_MM = 4;

/** Opções de faixa (categoria) disponíveis na aba de geração. */
export const FAIXA_OPTIONS = ['Participante', 'Speaker', 'Microsoft'] as const;

/**
 * Cor de fundo da faixa por categoria (chave normalizada sem acento/caixa):
 * Speaker → vermelho, Participante → azul, Microsoft → vermelho.
 */
export const FAIXA_COLORS: Record<string, string> = {
  participante: '#2563eb',
  speaker: '#dc2626',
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

/** Categorias cujo crachá exibe o cargo (função) do participante. */
const CARGO_FAIXAS = new Set(['speaker', 'palestrante', 'microsoft']);

/** Indica se o cargo deve ser exibido para a categoria informada. */
export function shouldShowCargo(faixa: string | undefined): boolean {
  if (!faixa) return false;
  const key = faixa
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return CARGO_FAIXAS.has(key);
}

/** Chave usada para persistir o template no localStorage. */
export const STORAGE_KEY = 'print-badge:template:v5';

/** Mapa de família de fonte para pilha de fontes CSS (pré-visualização). */
export const FONT_CSS: Record<FontFamily, string> = {
  Helvetica: 'Helvetica, Arial, sans-serif',
  Times: '"Times New Roman", Times, serif',
  Courier: '"Courier New", Courier, monospace',
};

/** Template inicial usado na primeira execução. */
export const DEFAULT_TEMPLATE: TemplateState = {
  imageDataUrl: defaultBadgeImageUrl,
  imageType: 'png',
  // Centraliza a área do nome horizontalmente e a posiciona um pouco abaixo do meio.
  nameBox: {
    x: (BADGE_WIDTH_MM - NAME_BOX_WIDTH_MM) / 2,
    y: 48,
  },
  nameStyle: {
    family: 'Helvetica',
    bold: true,
    size: 16,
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
