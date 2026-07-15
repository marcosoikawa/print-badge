import * as XLSX from 'xlsx';
import type { PersonRow } from '../types';

/** Remove acentos e normaliza para comparar cabeçalhos de coluna. */
function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

const NAME_KEYS = ['nome', 'name', 'first', 'firstname', 'primeiro'];
const LASTNAME_KEYS = ['sobrenome', 'lastname', 'last', 'surname', 'ultimo'];
const CARGO_KEYS = ['cargo', 'funcao', 'titulo', 'position', 'jobtitle', 'job', 'title'];
const COMPANY_KEYS = ['empresa', 'company', 'organizacao', 'organization'];
const FAIXA_KEYS = ['faixa', 'categoria', 'tipo', 'role', 'category'];

function pickValue(
  record: Record<string, unknown>,
  normalized: Record<string, string>,
  keys: string[],
): string {
  for (const [original, norm] of Object.entries(normalized)) {
    if (keys.includes(norm)) {
      const raw = record[original];
      return raw == null ? '' : String(raw).trim();
    }
  }
  return '';
}

export interface ParseResult {
  rows: PersonRow[];
  warnings: string[];
}

/**
 * Lê um arquivo .xlsx e extrai as colunas Nome, Sobrenome e Empresa.
 * Reconhece variações de cabeçalho (com/sem acento, PT/EN).
 */
export async function parseExcel(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('A planilha está vazia (nenhuma aba encontrada).');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (records.length === 0) {
    throw new Error('Nenhuma linha de dados encontrada na primeira aba.');
  }

  // Mapa cabeçalho original -> normalizado (baseado na primeira linha).
  const headerMap: Record<string, string> = {};
  for (const key of Object.keys(records[0])) {
    headerMap[key] = normalizeHeader(key);
  }

  const normalizedValues = Object.values(headerMap);
  const warnings: string[] = [];
  if (!normalizedValues.some((h) => NAME_KEYS.includes(h))) {
    warnings.push('Coluna "Nome" não encontrada — verifique o cabeçalho.');
  }
  if (!normalizedValues.some((h) => COMPANY_KEYS.includes(h))) {
    warnings.push('Coluna "Empresa" não encontrada — verifique o cabeçalho.');
  }

  const rows: PersonRow[] = records
    .map((record) => ({
      nome: pickValue(record, headerMap, NAME_KEYS),
      sobrenome: pickValue(record, headerMap, LASTNAME_KEYS),
      cargo: pickValue(record, headerMap, CARGO_KEYS) || undefined,
      empresa: pickValue(record, headerMap, COMPANY_KEYS),
      faixa: pickValue(record, headerMap, FAIXA_KEYS) || undefined,
    }))
    // Ignora linhas totalmente vazias.
    .filter((r) => r.nome || r.sobrenome || r.empresa);

  if (rows.length === 0) {
    throw new Error(
      'Não foi possível extrair dados. Confira se há colunas Nome, Sobrenome e Empresa.',
    );
  }

  return { rows, warnings };
}

/** Gera e baixa um arquivo .xlsx de exemplo com o cabeçalho esperado. */
export function downloadSampleExcel(): void {
  const data = [
    { Nome: 'Ailton', Sobrenome: 'de Oliveira Ferreira', Cargo: 'Desenvolvedor', Empresa: 'Atualid', Faixa: 'Participante' },
    { Nome: 'Maria', Sobrenome: 'Silva', Cargo: 'CTO', Empresa: 'Oito Comunicação', Faixa: 'Palestrante' },
    { Nome: 'João', Sobrenome: 'Pereira dos Santos', Cargo: 'Cloud Advocate', Empresa: 'Microsoft', Faixa: 'Microsoft' },
  ];
  const sheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Participantes');
  XLSX.writeFile(workbook, 'exemplo-participantes.xlsx');
}
