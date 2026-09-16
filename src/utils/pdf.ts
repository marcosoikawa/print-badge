import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFEmbeddedPage,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import type { FontFamily, PersonRow, TemplateState, TextStyle } from '../types';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  BADGE_HEIGHT_MM,
  BADGE_SHEET_HEIGHT_MM,
  BADGE_WIDTH_MM,
  COMPANY_TEXT_SIDE_MARGIN_MM,
  NAME_BOX_HEIGHT_MM,
  NAME_BOX_WIDTH_MM,
  SAFE_MARGIN_MM,
  resolveFaixaColor,
  shouldShowCargo,
} from '../constants';
import { mmToPt, ptToMm } from './units';
import { fitText, type MeasureFn } from './fitText';
import { hexToRgb01 } from './color';

/** Carrega bytes de uma imagem enviada pelo usuário ou empacotada pelo Vite. */
async function imageSourceToBytes(source: string): Promise<Uint8Array> {
  if (!source.startsWith('data:')) {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`Não foi possível carregar a arte (${response.status}).`);
    }
    return new Uint8Array(await response.arrayBuffer());
  }

  const base64 = source.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Seleciona a fonte padrão do PDF correspondente ao estilo. */
function standardFontFor(family: FontFamily, bold: boolean): StandardFonts {
  switch (family) {
    case 'Times':
      return bold ? StandardFonts.TimesRomanBold : StandardFonts.TimesRoman;
    case 'Courier':
      return bold ? StandardFonts.CourierBold : StandardFonts.Courier;
    case 'Helvetica':
    default:
      return bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica;
  }
}

interface Transform {
  /** Escala uniforme aplicada ao conteúdo (1 = sem borda). */
  scale: number;
  /** Deslocamento X em pt a partir da borda esquerda da página. */
  offsetX: number;
  /** Deslocamento Y em pt a partir da borda inferior da página. */
  offsetY: number;
  pageHeightPt: number;
}

/**
 * Desenha um bloco de texto ajustado dentro de uma caixa definida em mm
 * (coordenadas com origem no canto superior esquerdo do design).
 */
function drawFittedText(
  page: PDFPage,
  text: string,
  box: { xMm: number; yMm: number; widthMm: number; heightMm: number },
  style: TextStyle,
  font: PDFFont,
  minFontSize: number,
  t: Transform,
): void {
  const measure: MeasureFn = (str, size) => font.widthOfTextAtSize(str, size);
  const maxWidthPt = mmToPt(box.widthMm);
  const maxHeightPt = mmToPt(box.heightMm);

  const fit = fitText(text, {
    maxWidth: maxWidthPt,
    maxHeight: maxHeightPt,
    maxFontSize: style.size,
    minFontSize,
    measure,
  });

  const color = hexToRgb01(style.color);
  const totalHeightPt = fit.lines.length * fit.lineHeight;
  // Topo do bloco (centralizado verticalmente na caixa), em pt-design a partir do topo.
  const blockTopPt = mmToPt(box.yMm) + (maxHeightPt - totalHeightPt) / 2;
  const boxLeftPt = mmToPt(box.xMm);

  fit.lines.forEach((line, index) => {
    const lineWidth = font.widthOfTextAtSize(line, fit.fontSize);
    let startXDesign: number;
    if (style.align === 'center') {
      startXDesign = boxLeftPt + (maxWidthPt - lineWidth) / 2;
    } else if (style.align === 'right') {
      startXDesign = boxLeftPt + (maxWidthPt - lineWidth);
    } else {
      startXDesign = boxLeftPt;
    }

    // Baseline medida a partir do topo do design.
    const baselineTopDesign =
      blockTopPt + index * fit.lineHeight + fit.fontSize * 0.8;

    const finalX = t.offsetX + startXDesign * t.scale;
    const finalY = t.pageHeightPt - t.offsetY - baselineTopDesign * t.scale;

    page.drawText(line, {
      x: finalX,
      y: finalY,
      size: fit.fontSize * t.scale,
      font,
      color: rgb(color.r, color.g, color.b),
    });
  });
}

export interface GenerateOptions {
  fullBleed: boolean;
  /** Texto padrão da faixa aplicado quando a linha não define uma categoria. */
  defaultFaixa?: string;
}

interface FaceFonts {
  nameFont: PDFFont;
  companyFont: PDFFont;
  faixaFont: PDFFont;
}

/**
 * Desenha uma face completa do crachá (fundo, nome, empresa e faixa) numa
 * página de 105 × 130 mm. Reutilizado para gerar a folha dobrável (frente/verso).
 */
function drawBadgeFace(
  page: PDFPage,
  template: TemplateState,
  row: PersonRow,
  options: GenerateOptions,
  image: PDFImage | undefined,
  fonts: FaceFonts,
  transform: Transform,
): void {
  const pageWidthPt = mmToPt(BADGE_WIDTH_MM);
  const pageHeightPt = mmToPt(BADGE_HEIGHT_MM);
  const scale = transform.scale;

  // Fundo branco (garante margem branca quando não é full bleed).
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidthPt,
    height: pageHeightPt,
    color: rgb(1, 1, 1),
  });

  if (image) {
    page.drawImage(image, {
      x: transform.offsetX,
      y: transform.offsetY,
      width: pageWidthPt * scale,
      height: pageHeightPt * scale,
    });
  }

  // Nome, cargo e empresa dividem a área branca de 70 × 50 mm: o nome ocupa a
  // parte superior e cargo/empresa são empilhados abaixo, sempre DENTRO dela.
  // O cargo só aparece para as categorias Speaker/Microsoft. Num crachá em
  // branco, esses textos são omitidos (mas a faixa continua sendo desenhada).
  const faixaText = (row.faixa?.trim() || options.defaultFaixa || '').trim();
  const fullName = row.blank
    ? ''
    : [row.nome, row.sobrenome]
        .map((s) => (s ?? '').trim())
        .filter(Boolean)
        .join(' ');
  const cargo =
    !row.blank && shouldShowCargo(faixaText) ? (row.cargo ?? '').trim() : '';
  const company = row.blank ? '' : (row.empresa ?? '').trim();
  const lineBlockMm = Math.max(6, ptToMm(template.companyStyle.size) * 1.4);
  const subLinesMm =
    (cargo ? lineBlockMm : 0) + (company ? lineBlockMm : 0);
  const gapMm = cargo || company ? template.companyGap : 0;
  const nameHeightMm = Math.max(6, NAME_BOX_HEIGHT_MM - gapMm - subLinesMm);

  if (fullName) {
    drawFittedText(
      page,
      fullName,
      {
        xMm: template.nameBox.x,
        yMm: template.nameBox.y,
        widthMm: NAME_BOX_WIDTH_MM,
        heightMm: nameHeightMm,
      },
      template.nameStyle,
      fonts.nameFont,
      8,
      transform,
    );
  }

  // Cargo (apenas Speaker/Microsoft) e empresa, empilhados logo abaixo do nome.
  let cursorMm = template.nameBox.y + nameHeightMm + gapMm;

  if (cargo) {
    drawFittedText(
      page,
      cargo,
      {
        xMm: template.nameBox.x + COMPANY_TEXT_SIDE_MARGIN_MM,
        yMm: cursorMm,
        widthMm: NAME_BOX_WIDTH_MM - 2 * COMPANY_TEXT_SIDE_MARGIN_MM,
        heightMm: lineBlockMm,
      },
      template.companyStyle,
      fonts.companyFont,
      7,
      transform,
    );
    cursorMm += lineBlockMm;
  }

  if (company) {
    drawFittedText(
      page,
      company,
      {
        xMm: template.nameBox.x + COMPANY_TEXT_SIDE_MARGIN_MM,
        yMm: cursorMm,
        widthMm: NAME_BOX_WIDTH_MM - 2 * COMPANY_TEXT_SIDE_MARGIN_MM,
        heightMm: lineBlockMm,
      },
      template.companyStyle,
      fonts.companyFont,
      7,
      transform,
    );
  }

  // Faixa de categoria (banda colorida com texto). A cor depende da categoria.
  if (template.faixa.enabled && faixaText) {
    const faixaBg = hexToRgb01(
      resolveFaixaColor(faixaText, template.faixa.bgColor),
    );
    const bandWidthPt = pageWidthPt * scale;
    const bandHeightPt = mmToPt(template.faixa.height) * scale;
    const bandBottomY =
      pageHeightPt -
      transform.offsetY -
      mmToPt(template.faixa.y + template.faixa.height) * scale;

    page.drawRectangle({
      x: transform.offsetX,
      y: bandBottomY,
      width: bandWidthPt,
      height: bandHeightPt,
      color: rgb(faixaBg.r, faixaBg.g, faixaBg.b),
    });

    drawFittedText(
      page,
      faixaText,
      {
        xMm: 2,
        yMm: template.faixa.y,
        widthMm: BADGE_WIDTH_MM - 4,
        heightMm: template.faixa.height,
      },
      template.faixa.style,
      fonts.faixaFont,
      7,
      transform,
    );
  }
}

/**
 * Desenha uma folha dobrável (frente embaixo + verso rotacionado em cima, com
 * marcas de dobra) num ponto (origem no canto inferior esquerdo) de uma página.
 */
function drawFoldableSheet(
  page: PDFPage,
  embedded: PDFEmbeddedPage,
  originXPt: number,
  originYPt: number,
  faceWidthPt: number,
  faceHeightPt: number,
  sheetHeightPt: number,
): void {
  // Frente: metade inferior, orientação normal.
  page.drawPage(embedded, {
    x: originXPt,
    y: originYPt,
    width: faceWidthPt,
    height: faceHeightPt,
  });

  // Verso: metade superior, rotacionado 180° para ficar legível após a dobra.
  page.drawPage(embedded, {
    x: originXPt + faceWidthPt,
    y: originYPt + sheetHeightPt,
    width: faceWidthPt,
    height: faceHeightPt,
    rotate: degrees(180),
  });

  // Marcas de dobra nas laterais, na linha central da folha.
  const foldY = originYPt + faceHeightPt;
  const tickPt = mmToPt(6);
  const foldColor = rgb(0.6, 0.6, 0.6);
  page.drawLine({
    start: { x: originXPt, y: foldY },
    end: { x: originXPt + tickPt, y: foldY },
    thickness: 0.5,
    color: foldColor,
    dashArray: [2, 2],
  });
  page.drawLine({
    start: { x: originXPt + faceWidthPt - tickPt, y: foldY },
    end: { x: originXPt + faceWidthPt, y: foldY },
    thickness: 0.5,
    color: foldColor,
    dashArray: [2, 2],
  });
}

/**
 * Gera um PDF em folhas A4 (retrato), com 2 crachás dobráveis lado a lado por
 * página. Cada crachá é impresso em 105 × 260 mm e, ao dobrar na linha central,
 * resulta no tamanho final de 105 × 130 mm com verso.
 */
export async function generateBadgesPdf(
  template: TemplateState,
  rows: PersonRow[],
  options: GenerateOptions,
): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create();
  // Documento auxiliar onde cada face (105 × 130 mm) é montada uma vez e depois
  // embutida (frente + verso) na folha final.
  const faceDoc = await PDFDocument.create();

  const faceWidthPt = mmToPt(BADGE_WIDTH_MM);
  const faceHeightPt = mmToPt(BADGE_HEIGHT_MM);
  const sheetHeightPt = mmToPt(BADGE_SHEET_HEIGHT_MM);

  const a4WidthPt = mmToPt(A4_WIDTH_MM);
  const a4HeightPt = mmToPt(A4_HEIGHT_MM);
  // Dois crachás de 105 mm ocupam exatamente a largura do A4 (210 mm).
  const slotXsMm = [0, BADGE_WIDTH_MM];
  // Centraliza verticalmente a folha de 260 mm no A4 de 297 mm.
  const originYPt = mmToPt((A4_HEIGHT_MM - BADGE_SHEET_HEIGHT_MM) / 2);

  // Escala/offset para a margem de segurança quando não for "sem borda".
  const margin = options.fullBleed ? 0 : SAFE_MARGIN_MM;
  const scale = (BADGE_WIDTH_MM - 2 * margin) / BADGE_WIDTH_MM;
  const contentHeightPt = faceHeightPt * scale;
  const transform: Transform = {
    scale,
    offsetX: mmToPt(margin),
    offsetY: (faceHeightPt - contentHeightPt) / 2,
    pageHeightPt: faceHeightPt,
  };

  // A imagem de fundo e as fontes são incorporadas uma única vez.
  let image: PDFImage | undefined;
  if (template.imageDataUrl) {
    const bytes = await imageSourceToBytes(template.imageDataUrl);
    image =
      template.imageType === 'png'
        ? await faceDoc.embedPng(bytes)
        : await faceDoc.embedJpg(bytes);
  }

  const fonts: FaceFonts = {
    nameFont: await faceDoc.embedFont(
      standardFontFor(template.nameStyle.family, template.nameStyle.bold),
    ),
    companyFont: await faceDoc.embedFont(
      standardFontFor(template.companyStyle.family, template.companyStyle.bold),
    ),
    faixaFont: await faceDoc.embedFont(
      standardFontFor(template.faixa.style.family, template.faixa.style.bold),
    ),
  };

  // Monta uma face por pessoa no documento auxiliar.
  for (const row of rows) {
    const face = faceDoc.addPage([faceWidthPt, faceHeightPt]);
    drawBadgeFace(face, template, row, options, image, fonts, transform);
  }

  // Embute as faces na folha final a partir dos bytes salvos. Usar embedPdf
  // (em vez de embedPage entre documentos) garante que a imagem de fundo seja
  // copiada corretamente para o PDF final.
  const faceBytes = await faceDoc.save();
  const embeddedFaces = await outDoc.embedPdf(
    faceBytes,
    rows.map((_, i) => i),
  );

  // Monta as páginas A4 com 2 crachás dobráveis lado a lado.
  for (let i = 0; i < rows.length; i += 2) {
    const page = outDoc.addPage([a4WidthPt, a4HeightPt]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: a4WidthPt,
      height: a4HeightPt,
      color: rgb(1, 1, 1),
    });

    let drawn = 0;
    for (let slot = 0; slot < slotXsMm.length; slot++) {
      const rowIndex = i + slot;
      if (rowIndex >= rows.length) break;
      const embedded = embeddedFaces[rowIndex];
      drawFoldableSheet(
        page,
        embedded,
        mmToPt(slotXsMm[slot]),
        originYPt,
        faceWidthPt,
        faceHeightPt,
        sheetHeightPt,
      );
      drawn++;
    }

    // Guia de corte vertical entre os dois crachás (quando há dois na página).
    if (drawn === 2) {
      const cutX = mmToPt(BADGE_WIDTH_MM);
      page.drawLine({
        start: { x: cutX, y: originYPt },
        end: { x: cutX, y: originYPt + sheetHeightPt },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
        dashArray: [3, 3],
      });
    }
  }

  return outDoc.save();
}
