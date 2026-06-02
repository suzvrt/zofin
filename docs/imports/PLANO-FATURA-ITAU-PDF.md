# Plano — Importação de fatura Itaú (PDF)

Documento de planejamento para importar faturas do **cartão Itaú** a partir de PDF protegido por senha, reutilizando o fluxo de revisão e persistência já usado na importação **CSV da XP**.

**Última atualização:** junho/2026  
**Fixtures de referência:** `docs/pdf-examples/pdf 1.txt`, `docs/pdf-examples/pdf2.txt`  
**Antes de implementar UI:** `docs/UI-CATALOG.md`  
**Antes de listas/prefetch na revisão:** `docs/PERFORMANCE-CATALOG.md`  
**Expo (versão do projeto):** https://docs.expo.dev/versions/v54.0.0/

---

## Objetivo

Permitir que o usuário selecione o PDF da fatura Itaú no Android, informe a **senha a cada importação**, extraia o texto **no dispositivo**, converta os lançamentos em `ParsedStatementEntry[]`, passe pela **mesma tela de revisão** (`/card/import-review`) e persista com `createStatementImportPurchase`.

Critério de qualidade na revisão: alertar se a soma dos lançamentos importáveis **não atingir ~95%** do total de referência extraído do PDF (ver [Validação de totais](#validação-de-totais)).

---

## Decisões de produto (confirmadas)

| Tópico | Decisão |
|--------|---------|
| Senha do PDF | Digitada **a cada importação**; não persistir por padrão |
| Escopo de linhas | **Todos** os tipos de lançamento presentes na fatura do período (compras, pagamentos, internacional, IOF repasse, encargos quando houver valor) |
| Plataforma | **Android** primeiro; solução **on-device** (sem backend dedicado) |
| Competência | Cartão já cadastrado com fechamento/vencimento corretos; **pré-preencher** competência na revisão se for simples extrair `Vencimento: DD/MM/AAAA` |
| Qualidade | Verificação de que **≥ 95%** do total de referência da fatura é explicado pelas linhas parseadas |

---

## Estado atual no código

Fluxo XP (referência):

```
DocumentPicker → File.text() → parseXpCsv → buildImportSession → import-review → importReviewItems
```

| Peça | Caminho |
|------|---------|
| Parser XP | `imports/csv-parsers/xp-parser.ts` |
| Registro de parsers | `imports/csv-parsers/index.ts` (`StatementBankId = 'xp'`) |
| Pipeline | `imports/statement-import/pipeline.ts` (`buildImportSession` recebe `rawCsv`) |
| Tipos | `imports/statement-import/types.ts` (`ParsedStatementEntry`, `ParseStatementResult`) |
| Tela arquivo | `app/card/import-csv.tsx` |
| Tela revisão | `app/card/import-review.tsx` |
| Entrada no cartão | `app/card/[id].tsx` — botão “Importar fatura CSV” com `bank: 'xp'` |
| Persistência | `services/statements/create-statement-import-purchase.ts` |

**Não existe** hoje: leitura de PDF, `StatementBankId` além de `xp`, ou extração de texto.

---

## Análise dos exemplos (`docs/pdf-examples`)

### `pdf 1.txt` — layout “linear” (melhor caso)

Texto extraído em ordem relativamente legível. Seções relevantes:

| Seção | Marcadores | Exemplo | Observação |
|-------|------------|---------|------------|
| Cabeçalho | `Vencimento:`, `Emissão:`, `Postagem:` | `Vencimento: 05/06/2026` | Usar para pré-preencher competência |
| Resumo | `Total desta fatura` | `R$ 122,29` | Total geral da fatura |
| Resumo | `Lançamentos atuais` | `122,29` | Deve bater com soma das seções abaixo |
| Pagamentos | `Pagamentos efetuados` | `04/05 PAGAMENTO -121,58` | Valor negativo |
| Compras BR | `Lançamentos: compras e saques` + `DATA ESTABELECIMENTO VALOR EM R$` | `11/11 MP*MERCADOLIVR 07/12 53,36` | Parcela `07/12` no meio da linha |
| | | `01/05 URENTCAR 9,99` | À vista |
| Subtotal | `Lançamentos no cartão` | `83,25` | Validação parcial |
| Internacional | `Lançamentos internacionais` + `DATA ESTABELECIMENTO US$ R$` | `14/05 WWW.MUBI.COM 37,72` | Valor em R$ na mesma linha |
| | Linha auxiliar | `34,90 BRL 7,13` | Câmbio; **não** é segunda compra |
| | `Repasse de IOF em R$` | `1,32` | Linha própria (despesa) |
| | `Total lançamentos inter. em R$` | `39,04` | Inclui compra + IOF |
| Fechamento | `Total dos lançamentos atuais` | `122,29` | **Total de referência principal** para validação |
| Futuro | `Compras parceladas - próximas faturas` | `11/11 MP*MERCADOLIVR 08/12 53,36` | Parcelas **futuras**; mesma compra, outra competência |

**Padrão de linha de compra (nacional):**

```text
DD/MM <descrição> [<parcela NN/NN>] <valor em R$>
```

Ex.: `11/11 MP*MERCADOLIVR 07/12 53,36` → data `11/11`, descrição `MP*MERCADOLIVR`, parcela 7/12, valor 53,36.

**Padrão internacional:**

```text
DD/MM <descrição> <valor R$>
<valor estrangeiro> BRL <cotação ou spread>
```

**Ruído a ignorar:** bloco de boleto (linhas 1–54), limites, simulações de parcelamento da fatura, encargos **0,00**, textos legais.

### `pdf2.txt` — layout “fragmentado” (pior caso)

Cópia de PDF **multi-página** com ordem de leitura embaralhada: lançamentos (linhas 11–17) aparecem **antes** dos títulos de seção; categorias MCC (`VEÍCULOS .ITAPERUNA`) ficam **desconectadas** das linhas de compra; totais e limites misturados no meio do texto.

Implicações para o parser:

1. **Não depender da ordem global das linhas** — localizar blocos por âncoras (`Lançamentos: compras e saques`, `Pagamentos efetuados`, etc.).
2. Tratar texto extraído como **stream com estado** (máquina de estados por seção), não como CSV.
3. No app, após extração do PDF, pode ser necessário **normalizar** quebras (colapsar linhas vazias, juntar linhas partidas).
4. Testes devem incluir **ambos** os fixtures; `pdf 1` é o golden path, `pdf2` é regressão de robustez.

---

## Tipos de lançamento a importar

Todos entram como `ParsedStatementEntry` (estender metadados se necessário). Sugestão de classificação interna (`entryKind`) para revisão e validação:

| `entryKind` | Origem no PDF | Valor | Parcela |
|-------------|---------------|-------|---------|
| `purchase` | Compras e saques (BR) | positivo | `NN/NN` se houver |
| `international` | Lançamentos internacionais | positivo (R$) | raro |
| `iof` | `Repasse de IOF` | positivo | — |
| `payment` | `PAGAMENTO` / pagamentos efetuados | negativo | — |
| `fee` | Encargos cobrados nesta fatura com valor ≠ 0 | positivo | — |

### Seção “Compras parceladas — próximas faturas”

Linhas como `08/12` referem-se a **parcelas futuras**, não ao total “lançamentos atuais”. Importar tudo literalmente **duplicaria** parcelas já contadas na seção atual (ex.: `07/12` na fatura corrente e `08/12` na seção futura).

**Recomendação de produto (alinhar na implementação):**

- **Fase 1:** importar apenas o que compõe `Total dos lançamentos atuais` + `Pagamentos efetuados` (e encargos/IOF do período).
- **Fase 2 (opcional):** importar “próximas faturas” como itens **excluídos por padrão** na revisão, ou com competência futura explícita — só se o usuário insistir em “tudo” incluindo projeção.

Registrar essa distinção na UI de revisão (badge “parcela futura”) se a Fase 2 for feita.

---

## Arquitetura proposta

### Camadas

```mermaid
flowchart TB
  subgraph ui [UI Android]
    Pick[DocumentPicker application/pdf]
    Pwd[Modal senha PDF]
    ImportScreen[import-statement screen]
    Review[import-review]
  end

  subgraph extract [Extração on-device]
    PdfUnlock[pdf extract com senha]
    Plain[texto plano]
  end

  subgraph parse [Parser TS puro]
    ItauParse[parseItauStatementText]
    Meta[metadados vencimento totais]
    Entries[ParsedStatementEntry[]]
  end

  subgraph existing [Já existe]
    Pipeline[buildImportSession]
    Batch[importReviewItems]
  end

  Pick --> Pwd --> PdfUnlock --> Plain --> ItauParse
  ItauParse --> Meta
  ItauParse --> Entries
  Entries --> Pipeline --> Review --> Batch
```

### Refatorações mínimas no pipeline

1. **`StatementBankId`:** adicionar `'itau'`.
2. **`buildImportSession`:** aceitar `ParseStatementResult` **ou** manter `rawCsv` para XP e novo `buildImportSessionFromParse({ creditCardId, bankId, fileName, parse })`.
3. **Parsers:** pasta `imports/statement-parsers/` (ou `imports/pdf-parsers/`) com:
   - `itau-text-parser.ts` — só texto, testável em Node/Jest sem PDF.
   - `itau-metadata.ts` — `vencimento`, `totalLancamentosAtuais`, `totalPagamentos`, etc.
4. **Extração PDF:** módulo isolado `imports/pdf-extract/` — única parte dependente de native/WASM; interface:

   ```ts
   type ExtractPdfTextInput = { uri: string; password: string };
   type ExtractPdfTextResult = { text: string };
   ```

5. **Tela genérica:** evoluir `import-csv.tsx` → `import-statement.tsx` (ou rota paralela) com `source: 'csv' | 'pdf'` e `bank: 'xp' | 'itau'`.

### Reuso da revisão XP

`ParsedStatementEntry` permanece o contrato. Campos opcionais futuros (se precisar na UI):

```ts
type ParsedStatementEntry = {
  // ... existente
  entryKind?: 'purchase' | 'payment' | 'international' | 'iof' | 'fee';
  sectionHint?: string; // para warnings na revisão
};
```

Pagamentos negativos: `amount < 0` ou valor absoluto + flag — alinhar com como `createStatementImportPurchase` e deduplicação tratam créditos (verificar `isDuplicateCreditPurchase`).

---

## Validação de totais

### Totais de referência (extrair do texto)

| Campo | Regex / âncora | Uso |
|-------|----------------|-----|
| `totalLancamentosAtuais` | `Total dos lançamentos atuais` + valor | Validação principal (compras + inter + IOF do período) |
| `totalPagamentos` | `Total dos pagamentos` | Validação de pagamentos |
| `totalDestaFatura` | `O total da sua fatura é:` / `Total desta fatura` | Cross-check |
| `subtotalCartao` | `Lançamentos no cartão` | Diagnóstico |
| `subtotalInternacional` | `Total lançamentos inter.` | Diagnóstico |

### Regra dos 95%

Após o parse:

```text
somaCompras = sum(amount) onde entryKind in (purchase, international, iof, fee) e amount > 0
cobertura = somaCompras / totalLancamentosAtuais   // se total > 0

se cobertura < 0.95:
  warning em ParseStatementResult.warnings
  banner na import-review (não bloquear importação)
```

Pagamentos: regra análoga com `totalPagamentos` (valores negativos).

Exibir na revisão: **“Parseamos R$ X de R$ Y (Z%)”** e listar linhas não reconhecidas (`skippedLines` + trecho de texto para debug).

### Fixture `pdf 1.txt` (sanity check esperado)

| Item | Valor |
|------|-------|
| Compras BR (3 linhas) | 53,36 + 9,99 + 19,90 = 83,25 |
| Internacional + IOF | 37,72 + 1,32 = 39,04 |
| **Soma lançamentos atuais** | **122,29** |
| Pagamento | -121,58 (fora do total de lançamentos atuais) |

---

## Pré-preencher competência (`Vencimento`)

1. Extrair `Vencimento: DD/MM/AAAA` do cabeçalho.
2. Converter para `YYYY-MM` usando o **dia de fechamento** do cartão (`getCompetenceForPurchase` / utilitários em `utils/billing.ts`):
   - A competência da fatura é a do ciclo em que o vencimento se insere, não o mês civil do vencimento isolado.
3. Passar `invoiceCompetence` inicial para `ImportReviewSettings` via params ou sessão estendida:

   ```ts
   type StatementImportSession = {
     // ...
     suggestedCompetence?: string;
     parseMetadata?: ItauStatementMetadata;
   };
   ```

Se a heurística falhar, o usuário ajusta manualmente (comportamento atual da XP).

---

## Fases de implementação

### Fase 0 — Parser em texto (sem PDF) ⬜

**Entregável:** `parseItauStatementText(text): ParseStatementResult` + testes.

- [ ] Normalizador de texto (`\r\n`, BOM, espaços)
- [ ] Máquina de estados por seção
- [ ] Regex/parse de linha `DD/MM ... valor`
- [ ] `parseInstallmentLabel` reutilizado de `imports/csv-parsers/parse-installment.ts`
- [ ] `parseBrCurrency` reutilizado
- [ ] Extração de metadados (vencimento, totais)
- [ ] Validação 95% em `warnings`
- [ ] Testes: `pdf 1.txt` cobertura 100%; `pdf2.txt` meta ≥ 95% ou lista de gaps documentada

**Comando de dev sugerido:** script `node scripts/parse-itau-fixture.mjs` lendo `docs/pdf-examples/*.txt` (sem depender do app).

### Fase 1 — Integração pipeline + revisão ⬜

- [ ] `StatementBankId: 'itau'`
- [ ] `buildImportSessionFromParse` (ou generalizar pipeline)
- [ ] Banner de cobertura em `import-review` / `ImportReviewSettings`
- [ ] Estender sessão com `suggestedCompetence` e metadados
- [ ] Tratar `amount` negativo (pagamentos) na revisão e na persistência

### Fase 2 — Spike PDF on-device (Android) ⬜

**Objetivo:** provar `ExtractPdfTextResult` com PDF real protegido por senha.

Opções a avaliar (ordem sugerida):

| Opção | Prós | Contras |
|-------|------|---------|
| **pdf.js** (WASM/JS) em thread/ WebView headless | Senha suportada; sem backend | Bundle size; integração RN/Expo 54 |
| Módulo nativo dedicado (ex.: bindings de Poppler/PDFium) | Performance | Manutenção; config plugin Expo |
| Extração via intent/share temporário | — | Quebra requisito on-device |

**Critério de saída do spike:** dado `pdf 1` original (não só `.txt`), o texto extraído permite o parser atingir ≥ 95% do total.

Documentar decisão em subseção **“ADR — Extração PDF Android”** no final deste arquivo após o spike.

### Fase 3 — UI Android ⬜

- [ ] `DocumentPicker` com `application/pdf`
- [ ] Modal de senha (sem persistência; limpar memória após uso)
- [ ] Botão no cartão Itaú: “Importar fatura PDF” (`bank: 'itau'`)
- [ ] Fluxo de erro claro (senha incorreta, PDF sem texto, parser abaixo de 95%)
- [ ] Seguir `docs/UI-CATALOG.md` (sheets, botões, feedback de loading)

### Fase 4 — Endurecimento ⬜

- [ ] Mais fixtures (anonimizados) no repositório
- [ ] iOS (se extração funcionar cross-platform)
- [ ] Ajuste fino `pdf2`-style layout
- [ ] Documentar no `GUIA-TELAS.md` (tarefa produto separada)

---

## UI / rotas (esboço)

| Rota atual | Proposta |
|------------|----------|
| `/card/import-csv` | `/card/import-statement?cardId=&bank=xp\|itau&format=csv\|pdf` |
| `app/card/[id].tsx` | Dois botões ou um menu: “CSV (XP)” / “PDF (Itaú)” conforme emissor |

**Senha:** `BottomSheet` ou modal simples; campo seguro (`secureTextEntry`); botão Importar só habilita após preencher.

**Privacidade:** não logar senha nem texto completo da fatura; em dev, fixtures só anonimizados em `docs/pdf-examples/`.

---

## Testes

| Tipo | O quê |
|------|--------|
| Unit | `parseItauStatementText` com fixtures `.txt` |
| Unit | metadados (vencimento → competência sugerida) com cartão mock (fechamento 28, vencimento 5) |
| Unit | validação 95% (casos: 100%, 90% → warning) |
| Integração | `buildImportSession` + deduplicação com compras já existentes |
| Manual Android | PDF real + senha; comparar total na revisão com app Itaú |

**Não commitar** PDFs com dados reais — apenas `.txt` anonimizados.

---

## Riscos e mitigação

| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| PDF com ordem de texto ruim (`pdf2`) | Parser perde linhas | Estado por seção; spike comparar extração PDF vs copiar/colar |
| Itaú alterar layout | Quebra importação | Fixtures versionados; warnings + revisão manual |
| Lib PDF pesada / instável no Expo 54 | Atraso Fase 2–3 | Spike cedo; fallback temporário só dev com `.txt` |
| “Próximas faturas” vs parcela atual | Duplicidade | Fase 1 exclui seção futura; documentar na UI |
| Pagamento negativo vs modelo de compra | Erro na persistência | Spike de `createStatementImportPurchase` / tipo `expense` negativo |
| Senha incorreta | UX ruim | Mensagem explícita; não confundir com “parser falhou” |

---

## Checklist de “pronto” (MVP Itaú Android)

- [ ] Usuário importa PDF Itaú com senha one-shot
- [ ] Texto extraído on-device
- [ ] Revisão lista compras, internacional, IOF, pagamentos e encargos com valor
- [ ] Competência sugerida a partir do vencimento (editável)
- [ ] Banner se cobertura &lt; 95% do `Total dos lançamentos atuais`
- [ ] Importação persiste e atualiza faturas como na XP
- [ ] Testes automatizados passam com `pdf 1.txt` e meta documentada para `pdf2.txt`

---

## ADR — Extração PDF Android

| Campo | Valor |
|-------|-------|
| Biblioteca escolhida | **pdf.js 3.11** dentro de `WebView` oculta (`PdfTextExtractWebView`) |
| Motivo | `pdfjs-dist` no bundle Hermes quebra (`import.meta`, `prototype` undefined); WebView usa motor JS completo |
| Tamanho estimado no bundle | Scripts carregados da CDN na extração (~requer internet); WebView já está no app |
| Suporte senha | `password` em `getDocument` no HTML injetado; erros → `wrong_password` / `unreadable` |
| Limitações conhecidas | Requer conexão na primeira leitura (CDN); Web/iOS sem WebView de extração até implementar; bloqueio do app pode pedir biometria ao abrir seletor de arquivos — usar `runSuspended` |

Implementação: [`components/pdf-extract/PdfTextExtractWebView.tsx`](../components/pdf-extract/PdfTextExtractWebView.tsx), [`imports/pdf-extract/read-pdf-as-base64.ts`](../imports/pdf-extract/read-pdf-as-base64.ts).

---

## Referências rápidas

- Pipeline: `imports/statement-import/pipeline.ts`
- Tipos: `imports/statement-import/types.ts`
- Parser XP: `imports/csv-parsers/xp-parser.ts`
- Competência: `utils/billing.ts`
- Exemplos: `docs/pdf-examples/pdf 1.txt`, `docs/pdf-examples/pdf2.txt`
