/**
 * Fator de conversão de milímetros para pontos tipográficos (usado no PDF).
 * 1 mm = 2,8346 pt (1 pt = 1/72 polegada).
 */
export const MM_TO_PT = 2.834645669;

/** Converte milímetros para pontos (unidade do PDF). */
export const mmToPt = (mm: number): number => mm * MM_TO_PT;

/** Converte pontos para milímetros. */
export const ptToMm = (pt: number): number => pt / MM_TO_PT;

/**
 * Densidade de pixels por milímetro usada na pré-visualização em tela (96 dpi).
 * 1 mm = 3,7795 px a 96 dpi.
 */
export const PX_PER_MM_96 = 3.779527559;

/** Converte milímetros para pixels de tela dado um fator de escala (px por mm). */
export const mmToPx = (mm: number, scale: number): number => mm * scale;

/**
 * Converte um tamanho de fonte em pontos para pixels na pré-visualização,
 * respeitando a escala atual (px por mm) para manter proporção com o PDF.
 */
export const ptToPx = (pt: number, scale: number): number =>
  (pt / MM_TO_PT) * scale;
