# Gerador de Crachás de Credenciamento

Aplicação web (React + TypeScript + Vite) para gerar crachás de eventos no
tamanho **10,5 × 13,0 cm (105 × 130 mm, retrato)** e exportar um **PDF pronto
para impressão** — tudo no navegador, sem backend.

## Recursos

- **Aba 1 — Arte:** upload de imagem de fundo (PNG/JPG) que preenche o crachá,
  área reservada de **70 × 50 mm** para o nome (posicionável por arraste ou por
  coordenadas em mm), espaço para a empresa logo abaixo, e uma **faixa de
  categoria** (banda colorida) com cor e fonte configuráveis. Controles de
  fonte, tamanho, cor e alinhamento com pré-visualização em tempo real.
- **Persistência:** o template (imagem, posições, estilos, faixa) é salvo no
  `localStorage` e reaproveitado na aba de geração.
- **Aba 2 — Geração em lote:** upload de Excel (`.xlsx`) com colunas
  **Nome**, **Sobrenome**, **Cargo** e **Empresa**, seleção da **faixa**
  (Participante, Speaker ou Microsoft), prévia dos dados em tabela e geração
  de um **único PDF com uma página por pessoa**. O cargo aparece apenas para
  Speaker e Microsoft.
- **Impressão sem borda (full bleed):** opção para a arte ir até as bordas
  (menos corte de papel) ou manter uma pequena margem branca de segurança.
- **Auto-ajuste de texto:** nomes longos são reduzidos e quebrados em linhas
  para caber na área de 70 × 50 mm.

## Como executar

Pré-requisito: Node.js 18+.

```bash
npm install
npm run dev
```

Abra o endereço exibido no terminal (por padrão `http://localhost:5173`).

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Arquivo Excel de exemplo

Na aba **Geração em lote**, clique em **“Baixar Excel de exemplo”** para obter
um `.xlsx` com o cabeçalho esperado:

| Nome   | Sobrenome            | Cargo          | Empresa              | Faixa        |
| ------ | -------------------- | -------------- | -------------------- | ------------ |
| Ailton | de Oliveira Ferreira | Desenvolvedor  | Atualid              | Participante |
| Maria  | Silva                | CTO            | Oito Comunicação     | Speaker      |
| João   | Pereira dos Santos   | Cloud Advocate | Mídias Digitais Ltda | Microsoft    |

Os cabeçalhos são reconhecidos sem diferenciar acentos/maiúsculas e aceitam
variações em inglês (`Name`, `Last`, `Company`, `Role`/`Category`). A coluna
**Faixa** é opcional: quando ausente, usa a faixa selecionada na aba.

## Detalhes técnicos

- Conversão de unidades: **1 mm = 2,8346 pt** (o PDF é montado em pontos).
- PDF gerado com **pdf-lib**; leitura de Excel com **SheetJS (xlsx)**.
- A imagem de fundo é incorporada uma única vez e reutilizada em todas as
  páginas, mantendo o arquivo enxuto e em resolução de impressão.

## Estrutura

```
src/
  components/   ArtTab, BatchTab, BadgePreview
  context/      TemplateContext (estado + persistência)
  utils/        units, fitText, color, pdf, excel
  constants.ts  dimensões, template padrão
  types.ts      tipos compartilhados
```
