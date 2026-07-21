import { useMemo, useRef, useState } from 'react';
import { useTemplate } from '../context/TemplateContext';
import { BadgePreview } from './BadgePreview';
import type { PersonRow } from '../types';
import { downloadSampleExcel, parseExcel } from '../utils/excel';
import { generateBadgesPdf } from '../utils/pdf';
import { FAIXA_OPTIONS } from '../constants';

const MINI_SCALE = 2.2; // px por mm na miniatura

export function BatchTab() {
  const { template } = useTemplate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<PersonRow[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fullBleed, setFullBleed] = useState(true);
  const [defaultFaixa, setDefaultFaixa] = useState<string>(FAIXA_OPTIONS[0]);
  const [includeBlank, setIncludeBlank] = useState(false);
  const [generating, setGenerating] = useState(false);

  const hasArt = Boolean(template.imageDataUrl);

  const firstRow = rows[0];
  const previewName = useMemo(() => {
    if (!firstRow) return 'Nome Sobrenome';
    return [firstRow.nome, firstRow.sobrenome].filter(Boolean).join(' ');
  }, [firstRow]);

  async function handleFile(file: File | undefined) {
    setError(null);
    setWarnings([]);
    setRows([]);
    setFileName(null);
    if (!file) return;

    const isXlsx =
      file.name.toLowerCase().endsWith('.xlsx') ||
      file.name.toLowerCase().endsWith('.xls');
    if (!isXlsx) {
      setError('Formato inválido. Envie um arquivo Excel (.xlsx).');
      return;
    }

    try {
      const result = await parseExcel(file);
      setRows(result.rows);
      setWarnings(result.warnings);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao ler a planilha.');
    }
  }

  async function handleGenerate() {
    if (rows.length === 0 && !includeBlank) return;
    setGenerating(true);
    setError(null);
    try {
      // O crachá em branco preenche uma folha inteira com 2 cópias idênticas.
      // Se a lista tiver número ímpar de pessoas, completa a última folha com
      // uma cópia em branco para que o par em branco comece numa nova folha.
      const blankRow: PersonRow = {
        nome: '',
        sobrenome: '',
        empresa: '',
        faixa: defaultFaixa,
        blank: true,
      };
      let rowsToPrint: PersonRow[] = rows;
      if (includeBlank) {
        const pad = rows.length % 2 === 1 ? [blankRow] : [];
        rowsToPrint = [...rows, ...pad, blankRow, blankRow];
      }
      const bytes = await generateBadgesPdf(template, rowsToPrint, {
        fullBleed,
        defaultFaixa,
      });
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `crachas-a4-${rowsToPrint.length}${fullBleed ? '-semborda' : ''}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Falha ao gerar o PDF.',
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="tab-layout">
      <div className="controls">
        {!hasArt ? (
          <p className="error">
            Defina primeiro a arte na aba <strong>“Arte”</strong> (envie uma
            imagem de fundo) para gerar crachás com fundo.
          </p>
        ) : null}

        <fieldset className="field-group">
          <legend>Planilha de participantes</legend>
          <p className="hint">
            Envie um arquivo <code>.xlsx</code> com as colunas{' '}
            <strong>Nome</strong>, <strong>Sobrenome</strong>,{' '}
            <strong>Cargo</strong>, <strong>Empresa</strong> e{' '}
            <strong>Faixa</strong>. O cargo aparece apenas para{' '}
            <strong>Speaker</strong> e <strong>Microsoft</strong>.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={downloadSampleExcel}
          >
            Baixar Excel de exemplo
          </button>
          {fileName ? (
            <p className="hint">
              Arquivo: <strong>{fileName}</strong> — {rows.length} participante(s).
            </p>
          ) : null}
          {warnings.map((w) => (
            <p key={w} className="warning">
              ⚠ {w}
            </p>
          ))}
          {error ? <p className="error">{error}</p> : null}
        </fieldset>

        <fieldset className="field-group">
          <legend>Faixa de categoria</legend>
          <p className="hint">
            Aplicada a todos os crachás, salvo se a planilha tiver uma coluna{' '}
            <strong>Faixa</strong> (que sobrepõe por pessoa). A cor é automática
            por categoria: <strong>Speaker</strong> e{' '}
            <strong>Microsoft</strong> em vermelho,{' '}
            <strong>Participante</strong> em azul.
          </p>
          <label>
            Faixa padrão
            <select
              value={defaultFaixa}
              onChange={(e) => setDefaultFaixa(e.target.value)}
            >
              <option value="">Nenhuma</option>
              {FAIXA_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset className="field-group">
          <legend>Opções de impressão</legend>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={fullBleed}
              onChange={(e) => setFullBleed(e.target.checked)}
            />
            Impressão sem borda (full bleed)
          </label>
          <p className="hint">
            Ativado: a arte vai até as bordas (menos corte de papel). Desativado:
            adiciona uma pequena margem branca de segurança.
          </p>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={includeBlank}
              onChange={(e) => setIncludeBlank(e.target.checked)}
            />
            Incluir uma folha de crachás em branco (só a arte, para preencher à mão)
          </label>
          <p className="hint">
            Adiciona ao final do PDF uma folha com <strong>2 crachás iguais</strong>
            {' '}em branco — sem nome, cargo ou empresa, apenas o fundo e a{' '}
            <strong>faixa padrão</strong> selecionada acima — para preencher à mão.
          </p>
        </fieldset>

        <button
          type="button"
          className="btn-primary"
          disabled={(rows.length === 0 && !includeBlank) || generating}
          onClick={handleGenerate}
        >
          {generating
            ? 'Gerando…'
            : `Gerar PDF (${rows.length}${includeBlank ? ' + folha em branco' : ''})`}
        </button>
      </div>

      <div className="preview-pane">
        <h3>Prévia do primeiro crachá (folha dobrável 105 × 260 mm)</h3>
        <p className="hint">
          Verso em cima (invertido) e frente embaixo. Dobre na linha central
          para obter o crachá final de 105 × 130 mm com verso. O PDF é impresso
          em A4 com <strong>2 crachás por folha</strong> (corte na guia central).
        </p>
        <BadgePreview
          template={template}
          name={previewName}
          cargo={firstRow?.cargo ?? 'Cargo'}
          company={firstRow?.empresa ?? 'Empresa'}
          faixaText={firstRow?.faixa || defaultFaixa}
          scale={MINI_SCALE}
          foldable
        />

        {rows.length > 0 ? (
          <div className="table-wrap">
            <h3>Dados importados</h3>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nome</th>
                  <th>Sobrenome</th>
                  <th>Cargo</th>
                  <th>Empresa</th>
                  <th>Faixa</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{r.nome}</td>
                    <td>{r.sobrenome}</td>
                    <td>{r.cargo || '—'}</td>
                    <td>{r.empresa}</td>
                    <td>{r.faixa || defaultFaixa || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
