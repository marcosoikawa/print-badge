/** Converte "#rrggbb" (ou "#rgb") para componentes 0..1 usados pelo pdf-lib. */
export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  let value = hex.replace('#', '').trim();
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const int = parseInt(value, 16);
  if (Number.isNaN(int) || value.length !== 6) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: ((int >> 16) & 255) / 255,
    g: ((int >> 8) & 255) / 255,
    b: (int & 255) / 255,
  };
}
