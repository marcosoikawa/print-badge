/**
 * Utilitários para quebrar e ajustar texto dentro de uma caixa de dimensões
 * fixas. A lógica é agnóstica de unidade: recebe uma função `measure` que
 * devolve a largura de um texto para um dado tamanho de fonte, permitindo
 * reutilizar o mesmo algoritmo na pré-visualização (px via canvas) e no
 * PDF (pt via pdf-lib).
 */

export type MeasureFn = (text: string, fontSize: number) => number;

export interface FitResult {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

/** Quebra o texto em linhas que caibam em `maxWidth` para um dado tamanho. */
export function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: MeasureFn,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    }

    // Palavra isolada maior que a largura: quebra caractere a caractere.
    if (measure(word, fontSize) > maxWidth) {
      let chunk = '';
      for (const ch of word) {
        if (measure(chunk + ch, fontSize) <= maxWidth) {
          chunk += ch;
        } else {
          if (chunk) lines.push(chunk);
          chunk = ch;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export interface FitOptions {
  maxWidth: number;
  maxHeight: number;
  maxFontSize: number;
  minFontSize: number;
  measure: MeasureFn;
  lineHeightRatio?: number;
}

/**
 * Encontra o maior tamanho de fonte (entre min e max) que faz o texto,
 * já quebrado em linhas, caber dentro da caixa (largura e altura).
 */
export function fitText(text: string, options: FitOptions): FitResult {
  const {
    maxWidth,
    maxHeight,
    maxFontSize,
    minFontSize,
    measure,
    lineHeightRatio = 1.15,
  } = options;

  const safeText = text.trim() || ' ';

  for (let size = maxFontSize; size >= minFontSize; size -= 0.5) {
    const lines = wrapText(safeText, maxWidth, size, measure);
    const lineHeight = size * lineHeightRatio;
    const totalHeight = lines.length * lineHeight;
    const fitsWidth = lines.every((l) => measure(l, size) <= maxWidth + 0.5);
    if (totalHeight <= maxHeight && fitsWidth) {
      return { lines, fontSize: size, lineHeight };
    }
  }

  // Não coube nem no tamanho mínimo: usa o mínimo mesmo assim.
  const lines = wrapText(safeText, maxWidth, minFontSize, measure);
  return {
    lines,
    fontSize: minFontSize,
    lineHeight: minFontSize * lineHeightRatio,
  };
}
