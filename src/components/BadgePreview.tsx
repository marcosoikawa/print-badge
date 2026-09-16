import { useMemo, useRef } from 'react';
import type { TemplateState, TextStyle } from '../types';
import {
  BADGE_HEIGHT_MM,
  BADGE_SHEET_HEIGHT_MM,
  BADGE_WIDTH_MM,
  COMPANY_TEXT_SIDE_MARGIN_MM,
  FONT_CSS,
  NAME_BOX_HEIGHT_MM,
  NAME_BOX_WIDTH_MM,
  resolveFaixaColor,
  shouldShowCargo,
} from '../constants';
import { mmToPx, ptToMm, ptToPx } from '../utils/units';
import { fitText, type MeasureFn } from '../utils/fitText';

// Canvas único (fora do componente) usado apenas para medir texto.
const measureCanvas =
  typeof document !== 'undefined' ? document.createElement('canvas') : null;
const measureCtx = measureCanvas ? measureCanvas.getContext('2d') : null;

function cssFont(style: TextStyle, sizePx: number): string {
  return `${style.bold ? 'bold ' : ''}${sizePx}px ${FONT_CSS[style.family]}`;
}

function makeMeasure(style: TextStyle): MeasureFn {
  return (text, size) => {
    if (!measureCtx) return text.length * size * 0.5;
    measureCtx.font = cssFont(style, size);
    return measureCtx.measureText(text).width;
  };
}

interface TextBlockProps {
  text: string;
  style: TextStyle;
  scale: number;
  leftMm: number;
  topMm: number;
  widthMm: number;
  heightMm: number;
  minFontPt: number;
}

/** Renderiza um bloco de texto ajustado dentro de uma caixa (px na tela). */
function TextBlock({
  text,
  style,
  scale,
  leftMm,
  topMm,
  widthMm,
  heightMm,
  minFontPt,
}: TextBlockProps) {
  const fit = useMemo(() => {
    const measure = makeMeasure(style);
    return fitText(text, {
      maxWidth: mmToPx(widthMm, scale),
      maxHeight: mmToPx(heightMm, scale),
      maxFontSize: ptToPx(style.size, scale),
      minFontSize: ptToPx(minFontPt, scale),
      measure,
    });
  }, [text, style, scale, widthMm, heightMm, minFontPt]);

  const alignItems =
    style.align === 'center'
      ? 'center'
      : style.align === 'right'
        ? 'flex-end'
        : 'flex-start';

  return (
    <div
      style={{
        position: 'absolute',
        left: mmToPx(leftMm, scale),
        top: mmToPx(topMm, scale),
        width: mmToPx(widthMm, scale),
        height: mmToPx(heightMm, scale),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems,
        overflow: 'hidden',
        textAlign: style.align,
        color: style.color,
        fontFamily: FONT_CSS[style.family],
        fontWeight: style.bold ? 700 : 400,
        fontSize: fit.fontSize,
        lineHeight: `${fit.lineHeight}px`,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {fit.lines.map((line, i) => (
        <span key={i} style={{ whiteSpace: 'pre' }}>
          {line}
        </span>
      ))}
    </div>
  );
}

export interface BadgePreviewProps {
  template: TemplateState;
  name: string;
  cargo?: string;
  company: string;
  /** Texto exibido na faixa (categoria). Vazio oculta a faixa. */
  faixaText?: string;
  /** Escala de renderização em px por mm. */
  scale: number;
  /** Mostra o contorno tracejado da área do nome (modo edição). */
  showBoxOutline?: boolean;
  /** Permite arrastar a área do nome. */
  editable?: boolean;
  onMoveBox?: (xMm: number, yMm: number) => void;
  /** Exibe a folha dobrável completa (frente + verso rotacionado). */
  foldable?: boolean;
}

interface BadgeFaceProps {
  template: TemplateState;
  name: string;
  cargo?: string;
  company: string;
  faixaText?: string;
  scale: number;
}

/** Renderiza uma face do crachá (fundo, nome, cargo, empresa e faixa). */
function BadgeFace({
  template,
  name,
  cargo = '',
  company,
  faixaText = '',
  scale,
}: BadgeFaceProps) {
  const widthPx = mmToPx(BADGE_WIDTH_MM, scale);
  const heightPx = mmToPx(BADGE_HEIGHT_MM, scale);

  // Nome, cargo e empresa dividem a área branca de 70 × 50 mm: o nome ocupa a
  // parte superior e cargo/empresa são empilhados logo abaixo, sempre DENTRO
  // dessa altura. O cargo só aparece para as categorias Speaker/Microsoft.
  const cargoText = shouldShowCargo(faixaText) ? cargo.trim() : '';
  const hasCargo = cargoText.length > 0;
  const hasCompany = company.trim().length > 0;
  const lineBlockMm = Math.max(6, ptToMm(template.companyStyle.size) * 1.4);
  const subLinesMm =
    (hasCargo ? lineBlockMm : 0) + (hasCompany ? lineBlockMm : 0);
  const gapMm = hasCargo || hasCompany ? template.companyGap : 0;
  const nameHeightMm = Math.max(
    6,
    NAME_BOX_HEIGHT_MM - gapMm - subLinesMm,
  );
  const cargoTopMm = template.nameBox.y + nameHeightMm + gapMm;
  const companyTopMm = cargoTopMm + (hasCargo ? lineBlockMm : 0);
  const faixaColor = resolveFaixaColor(faixaText, template.faixa.bgColor);

  return (
    <div
      style={{
        position: 'relative',
        width: widthPx,
        height: heightPx,
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {template.imageDataUrl ? (
        <img
          src={template.imageDataUrl}
          alt="Arte do crachá"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
          }}
          draggable={false}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#9aa0a6',
            background:
              'repeating-linear-gradient(45deg,#f5f5f5,#f5f5f5 10px,#eee 10px,#eee 20px)',
            fontSize: 14,
          }}
        >
          Envie uma imagem de fundo
        </div>
      )}

      <TextBlock
        text={name}
        style={template.nameStyle}
        scale={scale}
        leftMm={template.nameBox.x}
        topMm={template.nameBox.y}
        widthMm={NAME_BOX_WIDTH_MM}
        heightMm={nameHeightMm}
        minFontPt={8}
      />

      {cargoText ? (
        <TextBlock
          text={cargoText}
          style={template.companyStyle}
          scale={scale}
          leftMm={template.nameBox.x + COMPANY_TEXT_SIDE_MARGIN_MM}
          topMm={cargoTopMm}
          widthMm={NAME_BOX_WIDTH_MM - 2 * COMPANY_TEXT_SIDE_MARGIN_MM}
          heightMm={lineBlockMm}
          minFontPt={7}
        />
      ) : null}

      {company ? (
        <TextBlock
          text={company}
          style={template.companyStyle}
          scale={scale}
          leftMm={template.nameBox.x + COMPANY_TEXT_SIDE_MARGIN_MM}
          topMm={companyTopMm}
          widthMm={NAME_BOX_WIDTH_MM - 2 * COMPANY_TEXT_SIDE_MARGIN_MM}
          heightMm={lineBlockMm}
          minFontPt={7}
        />
      ) : null}

      {template.faixa.enabled && faixaText ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: mmToPx(template.faixa.y, scale),
            width: mmToPx(BADGE_WIDTH_MM, scale),
            height: mmToPx(template.faixa.height, scale),
            background: faixaColor,
          }}
        >
          <TextBlock
            text={faixaText}
            style={template.faixa.style}
            scale={scale}
            leftMm={2}
            topMm={0}
            widthMm={BADGE_WIDTH_MM - 4}
            heightMm={template.faixa.height}
            minFontPt={7}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Pré-visualização fiel do crachá (mesmo layout do PDF). */
export function BadgePreview({
  template,
  name,
  cargo = '',
  company,
  faixaText = '',
  scale,
  showBoxOutline = false,
  editable = false,
  onMoveBox,
  foldable = false,
}: BadgePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    startX: number;
    startY: number;
    boxX: number;
    boxY: number;
  } | null>(null);

  const widthPx = mmToPx(BADGE_WIDTH_MM, scale);

  function handlePointerDown(e: React.PointerEvent) {
    if (!editable) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      boxX: template.nameBox.x,
      boxY: template.nameBox.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!editable || !dragState.current || !onMoveBox) return;
    const dxMm = (e.clientX - dragState.current.startX) / scale;
    const dyMm = (e.clientY - dragState.current.startY) / scale;
    const maxX = BADGE_WIDTH_MM - NAME_BOX_WIDTH_MM;
    const maxY = BADGE_HEIGHT_MM - NAME_BOX_HEIGHT_MM;
    const nextX = Math.min(maxX, Math.max(0, dragState.current.boxX + dxMm));
    const nextY = Math.min(maxY, Math.max(0, dragState.current.boxY + dyMm));
    onMoveBox(Math.round(nextX * 10) / 10, Math.round(nextY * 10) / 10);
  }

  function handlePointerUp() {
    dragState.current = null;
  }

  // Modo dobrável: folha 105 × 260 mm, com verso rotacionado 180° em cima,
  // linha de dobra ao centro e frente embaixo.
  if (foldable) {
    const sheetHeightPx = mmToPx(BADGE_SHEET_HEIGHT_MM, scale);
    return (
      <div
        style={{
          position: 'relative',
          width: widthPx,
          height: sheetHeightPx,
          background: '#ffffff',
          boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {/* Verso (metade superior), rotacionado 180°. */}
        <div style={{ transform: 'rotate(180deg)' }}>
          <BadgeFace
            template={template}
            name={name}
            cargo={cargo}
            company={company}
            faixaText={faixaText}
            scale={scale}
          />
        </div>

        {/* Linha de dobra ao centro. */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: mmToPx(BADGE_HEIGHT_MM, scale) - 1,
            width: '100%',
            height: 0,
            borderTop: '1px dashed #9aa0a6',
            pointerEvents: 'none',
          }}
          title="Linha de dobra"
        />

        {/* Frente (metade inferior). */}
        <BadgeFace
          template={template}
          name={name}
          cargo={cargo}
          company={company}
          faixaText={faixaText}
          scale={scale}
        />
      </div>
    );
  }

  // Modo face única (usado na edição da arte).
  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: widthPx,
        height: mmToPx(BADGE_HEIGHT_MM, scale),
        background: '#ffffff',
        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
        overflow: 'hidden',
        borderRadius: 2,
      }}
    >
      <BadgeFace
        template={template}
        name={name}
        cargo={cargo}
        company={company}
        faixaText={faixaText}
        scale={scale}
      />

      {showBoxOutline ? (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          style={{
            position: 'absolute',
            left: mmToPx(template.nameBox.x, scale),
            top: mmToPx(template.nameBox.y, scale),
            width: mmToPx(NAME_BOX_WIDTH_MM, scale),
            height: mmToPx(NAME_BOX_HEIGHT_MM, scale),
            border: '1.5px dashed #2563eb',
            background: 'rgba(37,99,235,0.06)',
            cursor: editable ? 'move' : 'default',
            touchAction: 'none',
          }}
          title="Área do nome (70 × 50 mm) — arraste para reposicionar"
        />
      ) : null}
    </div>
  );
}
