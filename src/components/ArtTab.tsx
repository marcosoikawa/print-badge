import { useRef, useState } from 'react';
import { useTemplate } from '../context/TemplateContext';
import { BadgePreview } from './BadgePreview';
import type { FontFamily, TextAlign, TextStyle } from '../types';
import {
  BADGE_HEIGHT_MM,
  BADGE_WIDTH_MM,
  NAME_BOX_HEIGHT_MM,
  NAME_BOX_WIDTH_MM,
} from '../constants';

const PREVIEW_SCALE = 3.4; // px por mm na pré-visualização

const FONT_OPTIONS: { value: FontFamily; label: string }[] = [
  { value: 'Helvetica', label: 'Helvetica / Arial' },
  { value: 'Times', label: 'Times (serifada)' },
  { value: 'Courier', label: 'Courier (monoespaçada)' },
];

const ALIGN_OPTIONS: { value: TextAlign; label: string }[] = [
  { value: 'left', label: 'Esquerda' },
  { value: 'center', label: 'Centro' },
  { value: 'right', label: 'Direita' },
];

interface StyleEditorProps {
  title: string;
  style: TextStyle;
  onChange: (patch: Partial<TextStyle>) => void;
}

function StyleEditor({ title, style, onChange }: StyleEditorProps) {
  return (
    <fieldset className="field-group">
      <legend>{title}</legend>
      <div className="grid-2">
        <label>
          Fonte
          <select
            value={style.family}
            onChange={(e) => onChange({ family: e.target.value as FontFamily })}
          >
            {FONT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tamanho (pt): {style.size}
          <input
            type="range"
            min={8}
            max={60}
            step={1}
            value={style.size}
            onChange={(e) => onChange({ size: Number(e.target.value) })}
          />
        </label>
        <label>
          Cor
          <input
            type="color"
            value={style.color}
            onChange={(e) => onChange({ color: e.target.value })}
          />
        </label>
        <label>
          Alinhamento
          <select
            value={style.align}
            onChange={(e) => onChange({ align: e.target.value as TextAlign })}
          >
            {ALIGN_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={style.bold}
          onChange={(e) => onChange({ bold: e.target.checked })}
        />
        Negrito
      </label>
    </fieldset>
  );
}

export function ArtTab() {
  const { template, setTemplate, resetTemplate } = useTemplate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const [previewName, setPreviewName] = useState('Ailton de Oliveira Ferreira');
  const [previewCargo, setPreviewCargo] = useState('Desenvolvedor');
  const [previewCompany, setPreviewCompany] = useState('Atualid');
  const [previewFaixa, setPreviewFaixa] = useState('Participante');

  function handleImageFile(file: File | undefined) {
    setError(null);
    if (!file) return;

    const isPng = file.type === 'image/png';
    const isJpg = file.type === 'image/jpeg';
    if (!isPng && !isJpg) {
      setError('Formato inválido. Envie uma imagem PNG ou JPG.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setTemplate({
        imageDataUrl: reader.result as string,
        imageType: isPng ? 'png' : 'jpg',
      });
    };
    reader.onerror = () => setError('Não foi possível ler a imagem.');
    reader.readAsDataURL(file);
  }

  const maxX = BADGE_WIDTH_MM - NAME_BOX_WIDTH_MM;
  const maxY = BADGE_HEIGHT_MM - NAME_BOX_HEIGHT_MM;

  return (
    <div className="tab-layout">
      <div className="controls">
        <fieldset className="field-group">
          <legend>Imagem de fundo</legend>
          <p className="hint">
            A imagem preenche todo o crachá ({BADGE_WIDTH_MM} × {BADGE_HEIGHT_MM}{' '}
            mm). Prefira PNG/JPG em alta resolução.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => handleImageFile(e.target.files?.[0])}
          />
          {template.imageDataUrl ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setTemplate({ imageDataUrl: null, imageType: null });
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
            >
              Remover imagem
            </button>
          ) : null}
          {error ? <p className="error">{error}</p> : null}
        </fieldset>

        <fieldset className="field-group">
          <legend>Posição da área do nome (70 × 50 mm)</legend>
          <p className="hint">
            Arraste a área tracejada na pré-visualização ou ajuste as
            coordenadas do canto superior esquerdo.
          </p>
          <div className="grid-2">
            <label>
              X (mm): {template.nameBox.x.toFixed(1)}
              <input
                type="range"
                min={0}
                max={maxX}
                step={0.5}
                value={template.nameBox.x}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    nameBox: { ...prev.nameBox, x: Number(e.target.value) },
                  }))
                }
              />
            </label>
            <label>
              Y (mm): {template.nameBox.y.toFixed(1)}
              <input
                type="range"
                min={0}
                max={maxY}
                step={0.5}
                value={template.nameBox.y}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    nameBox: { ...prev.nameBox, y: Number(e.target.value) },
                  }))
                }
              />
            </label>
          </div>
          <label>
            Espaço até a empresa (mm): {template.companyGap.toFixed(1)}
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={template.companyGap}
              onChange={(e) =>
                setTemplate({ companyGap: Number(e.target.value) })
              }
            />
          </label>
        </fieldset>

        <StyleEditor
          title="Estilo do nome"
          style={template.nameStyle}
          onChange={(patch) =>
            setTemplate((prev) => ({
              ...prev,
              nameStyle: { ...prev.nameStyle, ...patch },
            }))
          }
        />

        <StyleEditor
          title="Estilo do cargo e da empresa"
          style={template.companyStyle}
          onChange={(patch) =>
            setTemplate((prev) => ({
              ...prev,
              companyStyle: { ...prev.companyStyle, ...patch },
            }))
          }
        />

        <fieldset className="field-group">
          <legend>Faixa de categoria</legend>
          <p className="hint">
            Banda horizontal (ex.: Participante). O texto é escolhido na aba
            “Geração em lote”. A cor é automática por categoria (Palestrante e
            Microsoft = vermelho, Participante = azul); a cor abaixo é usada
            apenas como fallback para categorias não reconhecidas.
          </p>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={template.faixa.enabled}
              onChange={(e) =>
                setTemplate((prev) => ({
                  ...prev,
                  faixa: { ...prev.faixa, enabled: e.target.checked },
                }))
              }
            />
            Exibir faixa
          </label>
          <div className="grid-2">
            <label>
              Cor da faixa
              <input
                type="color"
                value={template.faixa.bgColor}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: { ...prev.faixa, bgColor: e.target.value },
                  }))
                }
              />
            </label>
            <label>
              Cor do texto
              <input
                type="color"
                value={template.faixa.style.color}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: {
                      ...prev.faixa,
                      style: { ...prev.faixa.style, color: e.target.value },
                    },
                  }))
                }
              />
            </label>
            <label>
              Fonte
              <select
                value={template.faixa.style.family}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: {
                      ...prev.faixa,
                      style: {
                        ...prev.faixa.style,
                        family: e.target.value as FontFamily,
                      },
                    },
                  }))
                }
              >
                {FONT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tamanho (pt): {template.faixa.style.size}
              <input
                type="range"
                min={8}
                max={40}
                step={1}
                value={template.faixa.style.size}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: {
                      ...prev.faixa,
                      style: {
                        ...prev.faixa.style,
                        size: Number(e.target.value),
                      },
                    },
                  }))
                }
              />
            </label>
            <label>
              Posição Y (mm): {template.faixa.y.toFixed(1)}
              <input
                type="range"
                min={0}
                max={BADGE_HEIGHT_MM - template.faixa.height}
                step={0.5}
                value={template.faixa.y}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: { ...prev.faixa, y: Number(e.target.value) },
                  }))
                }
              />
            </label>
            <label>
              Altura (mm): {template.faixa.height.toFixed(1)}
              <input
                type="range"
                min={6}
                max={30}
                step={0.5}
                value={template.faixa.height}
                onChange={(e) =>
                  setTemplate((prev) => ({
                    ...prev,
                    faixa: { ...prev.faixa, height: Number(e.target.value) },
                  }))
                }
              />
            </label>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={template.faixa.style.bold}
              onChange={(e) =>
                setTemplate((prev) => ({
                  ...prev,
                  faixa: {
                    ...prev.faixa,
                    style: { ...prev.faixa.style, bold: e.target.checked },
                  },
                }))
              }
            />
            Negrito
          </label>
        </fieldset>

        <fieldset className="field-group">
          <legend>Texto de exemplo (apenas pré-visualização)</legend>
          <label>
            Nome e sobrenome
            <input
              type="text"
              value={previewName}
              onChange={(e) => setPreviewName(e.target.value)}
            />
          </label>
          <label>
            Cargo
            <input
              type="text"
              value={previewCargo}
              onChange={(e) => setPreviewCargo(e.target.value)}
            />
          </label>
          <label>
            Empresa
            <input
              type="text"
              value={previewCompany}
              onChange={(e) => setPreviewCompany(e.target.value)}
            />
          </label>
          <label>
            Faixa
            <input
              type="text"
              value={previewFaixa}
              onChange={(e) => setPreviewFaixa(e.target.value)}
            />
          </label>
        </fieldset>

        <button type="button" className="btn-secondary" onClick={resetTemplate}>
          Restaurar padrão
        </button>
      </div>

      <div className="preview-pane">
        <h3>Pré-visualização</h3>
        <p className="hint">
          Contorno azul = área do nome (arraste para reposicionar).
        </p>
        <BadgePreview
          template={template}
          name={previewName}
          cargo={previewCargo}
          company={previewCompany}
          faixaText={previewFaixa}
          scale={PREVIEW_SCALE}
          showBoxOutline
          editable
          onMoveBox={(x, y) =>
            setTemplate((prev) => ({ ...prev, nameBox: { x, y } }))
          }
        />
      </div>
    </div>
  );
}
