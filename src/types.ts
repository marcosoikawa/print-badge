/** Famílias de fonte suportadas (correspondem às fontes padrão do PDF). */
export type FontFamily = 'Helvetica' | 'Times' | 'Courier';

/** Alinhamento horizontal do texto. */
export type TextAlign = 'left' | 'center' | 'right';

/** Estilo de um bloco de texto (nome ou empresa). */
export interface TextStyle {
  family: FontFamily;
  bold: boolean;
  /** Tamanho máximo da fonte em pontos (pode ser reduzido no auto-ajuste). */
  size: number;
  /** Cor em hexadecimal, ex.: "#1a1a1a". */
  color: string;
  align: TextAlign;
}

/** Tipo da imagem de fundo carregada. */
export type ImageType = 'png' | 'jpg';

/** Configuração da faixa (banda de categoria) do crachá. */
export interface FaixaConfig {
  enabled: boolean;
  /** Posição do topo da faixa, em mm (a faixa ocupa toda a largura). */
  y: number;
  /** Altura da faixa, em mm. */
  height: number;
  /** Cor de fundo da faixa em hexadecimal. */
  bgColor: string;
  /** Estilo do texto da faixa. */
  style: TextStyle;
}

/**
 * Estado do template do crachá definido na aba "Arte" e reaproveitado
 * na aba "Geração em lote".
 */
export interface TemplateState {
  /** Imagem de fundo em Data URL (ou null se ainda não carregada). */
  imageDataUrl: string | null;
  imageType: ImageType | null;
  /** Canto superior esquerdo da área do nome, em mm (largura/altura são fixas). */
  nameBox: { x: number; y: number };
  nameStyle: TextStyle;
  companyStyle: TextStyle;
  /** Espaço em mm entre a base da área do nome e o texto da empresa. */
  companyGap: number;
  /** Aparência da faixa de categoria (cor e fonte). */
  faixa: FaixaConfig;
}

/** Uma linha de dados vinda do Excel. */
export interface PersonRow {
  nome: string;
  sobrenome: string;
  /** Cargo/função (exibido apenas para Speaker/Microsoft, abaixo do nome). */
  cargo?: string;
  empresa: string;
  /** Categoria opcional lida de uma coluna do Excel (sobrepõe a faixa padrão). */
  faixa?: string;
  /** Crachá em branco (só a arte de fundo) para preencher à mão. */
  blank?: boolean;
}
