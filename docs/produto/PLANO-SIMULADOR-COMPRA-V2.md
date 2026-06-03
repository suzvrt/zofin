# Plano — Simulador de compra V2

> **Status:** implementado (V2 — A, D0, B, C no app; validar caso moto com fatura real)  
> **Base:** simulador já em `services/purchase-simulator/` + tela `app/purchase-simulator.tsx`  
> **Escopo deste doc:** (1) tornar óbvio o “desconto mínimo à vista”; (2) entrada + parcelamento misto (sem juros + com juros); (3) orientar “quanto de entrada vale a pena?”

---

## 1. Contexto e problema

### 1.1 O que já existe (V1)

| Capacidade | Implementado |
|------------|--------------|
| Comparar à vista vs. parcelado sem juros vs. parcelado com juros (PRICE, taxa mensal única) | Sim |
| Custo real = total pago − rendimento líquido (CDB %CDI / poupança, IR regressivo) | Sim |
| Caixa disponível editável (pré-preenchido com saldo total das contas) | Sim |
| À vista indisponível se caixa &lt; valor do produto | Sim |
| Gráficos (barras de custo real, linha de saldo — opcional) | Sim |

### 1.2 Lacunas relatadas

**Feedback (desconto à vista):**  
Muitas pessoas decidem com regra de bolso: *“só compro à vista se tiver pelo menos 12–15% de desconto”*. O simulador **já calcula** o equivalente financeiro (via rendimento do parcelado), mas a UI fala em **custo real em R$** e **vencedor**, não em **% de desconto** nem **preço máximo à vista**.

**Caso real (moto — parcelamento híbrido):**

| Item | Valor |
|------|-------|
| Preço à vista (etiqueta) | R$ 19.990 |
| Entrada (Pix) | R$ 10.000 |
| Parcela promocional sem juros | R$ 3.000 (valor financiado nessa faixa) |
| Restante com juros no cartão | R$ 6.990 |
| Regra de juros do cartão | **3,5% fixo** + **1,5% por parcela** a partir de 2x (2x → 5%, 3x → 6,5%, …) |

V1 **não modela**: entrada separada, dois “blocos” de financiamento com regras diferentes, nem taxa que cresce com o **número de parcelas** (modelo de loja/cartão, não só % a.m. fixo).

---

## 2. Fase A — “Quanto de desconto precisa à vista?” (clareza na UI)

### 2.1 Conceito (sem mudar a matemática central)

Quando o melhor cenário é **parcelar sem juros** (preço de etiqueta igual):

```text
custo_real(parcelado_sem_juros) = preço_etiqueta − rendimento_líquido
custo_real(à_vista)             = preço_etiqueta   (se paga o cheio)

“Desconto equivalente” do parcelado ≈ (rendimento_líquido ÷ preço_etiqueta) × 100
```

Para **empatar** com parcelar sem juros, o preço à vista precisaria ser:

```text
preço_máximo_à_vista = preço_etiqueta − rendimento_líquido_do_melhor_parcelado
desconto_mínimo_%    = (rendimento_líquido ÷ preço_etiqueta) × 100
```

Isso **não é** o desconto que a loja oferece hoje — é o **piso financeiro** (“se a loja não der pelo menos X%, parcelar ganha”).

**Regra pessoal (12–15%):** preferência do usuário, pode ser **maior** que o piso. A UI deve mostrar **os dois**:

| Métrica | Significado |
|---------|-------------|
| **Desconto necessário (matemática)** | O que o rendimento exige para à vista empatar |
| **Desconto mínimo (preferência)** | O que o usuário exige por hábito — configurável |

### 2.2 Novos campos derivados (camada de cálculo)

Estender `PurchaseSimulationResult` (ou sub-objeto `CashDiscountInsight`):

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `benchmarkScenarioId` | `ScenarioId` | Cenário usado como referência (em geral `parcelado_sem_juros`) |
| `maxCashPriceToTie` | `number` | Preço máximo à vista para empatar |
| `minDiscountPercentToTie` | `number` | % sobre etiqueta |
| `cashWinsAtListPrice` | `boolean` | À vista já vence ao preço cheio |
| `userMinDiscountPercent` | `number \| null` | Preferência do usuário (opcional) |
| `meetsUserRule` | `boolean \| null` | `minDiscountPercentToTie >= userMin` quando preferência definida |

**Fórmulas (referência = parcelado sem juros, ambos aplicáveis):**

```ts
const bench = scenarios.find(s => s.id === 'parcelado_sem_juros' && s.applicable);
const list = productValue;
const netYield = bench?.netYield ?? 0;
maxCashPriceToTie = list - netYield;
minDiscountPercentToTie = list > 0 ? (netYield / list) * 100 : 0;
cashWinsAtListPrice = aVista.applicable && aVista.realCost <= (bench?.realCost ?? Infinity);
```

Se o benchmark for **com juros** (ex.: único parcelamento modelado), repetir a mesma lógica contra esse cenário e deixar explícito no copy.

### 2.3 UI proposta (Fase A)

#### Bloco principal (novo, acima dos cards)

**Título:** `À vista: quanto de desconto precisa?`

| Linha | Exemplo de copy |
|-------|-----------------|
| Preço máximo | “Pague até **R$ 17.890** à vista para empatar com parcelar sem juros.” |
| Desconto mínimo | “Equivale a **~10,5%** abaixo da etiqueta (R$ 19.990).” |
| Regra pessoal | “Sua regra: só à vista com **≥ 15%** → **não bate** (precisa 10,5%; você exige 15%).” |

**Estados:**

- À vista **já vence** ao preço cheio → “Não precisa de desconto neste cenário.”
- Sem caixa para investir (`netYield ≈ 0`) → “Sem capital rendendo, o desconto ‘financeiro’ é ~0%; a decisão é preço e fluxo de caixa.”
- À vista **indisponível** (caixa &lt; produto) → ainda mostrar desconto necessário **se** houver benchmark parcelado; nota: “Para pagar à vista, precisaria de caixa + desconto.”

#### Card “À vista” (reforço)

Segunda linha destacada: **Desconto mínimo: ~X%** ou **Preço máximo: R$ …**

#### Input opcional (Fase A.2)

| Campo | Uso |
|-------|-----|
| **Preço à vista oferecido pela loja** | Recalcula custo real à vista = esse valor; compara com benchmark |
| **Só compro à vista se desconto ≥** (chips: 10 / 12 / 15 / custom) | `meetsUserRule` |

#### Ajuste de copy no intro

De: *“Compare à vista, parcelado…”*  
Para: *“Veja se o desconto à vista da loja supera o que você ganha deixando o dinheiro rendendo ao parcelar.”*

### 2.4 Arquivos (Fase A)

| Arquivo | Ação |
|---------|------|
| `services/purchase-simulator/insights.ts` | **Criar** — `buildCashDiscountInsight(...)` |
| `services/purchase-simulator/types.ts` | Estender tipos |
| `services/purchase-simulator/simulate.ts` | Chamar insight no resultado |
| `components/purchase-simulator/CashDiscountInsightCard.tsx` | **Criar** |
| `components/purchase-simulator/ScenarioResultCard.tsx` | Linha extra no card à vista |
| `components/purchase-simulator/SimulatorInputCard.tsx` | Campos opcionais (A.2) |
| `app/purchase-simulator.tsx` | Montar bloco |
| `services/purchase-simulator/simulate.test.ts` | Casos de desconto % |

### 2.5 Ordem de implementação (Fase A)

1. `insights.ts` + testes (só derivação, sem UI).  
2. `CashDiscountInsightCard` + integração na tela.  
3. Linha no card à vista.  
4. (Opcional) preço à vista da loja + preferência %.  
5. Polimento de formulário (§12) — pode antecipar antes das fases B/C.

---

## 3. Fase B — Entrada + parcelamento misto (híbrido)

### 3.1 Modelo mental

```text
preço_etiqueta = entrada + valor_sem_juros + valor_com_juros
                 (Pix/à vista)   (promo loja)      (cartão / PRICE)
```

**Cronologia sugerida (padrão loja):**

1. **Dia 0:** paga `entrada` (sai do caixa; deixa de render).  
2. **Meses 1…n₁:** parcelas do bloco **sem juros** (capital remanescente rende; débito mensal).  
3. **Meses 1…n₂:** parcelas do bloco **com juros** — pode ser **em paralelo** ou **em sequência** após o bloco sem juros.

**Decisão obrigatória (ver §3.4):** os dois blocos parcelados rodam **ao mesmo tempo** (duas saídas por mês) ou **em série** (termina sem juros, depois começa com juros)?

No caso da moto, é plausível:

- R$ 3.000 sem juros em poucas parcelas **e** R$ 6.990 no cartão em Nx — muitas vezes **simultâneo** no cartão/fatura.

### 3.2 Exemplo moto (validação do modelo)

| Componente | Valor |
|------------|-------|
| Etiqueta | 19.990 |
| Entrada | 10.000 |
| Sem juros | 3.000 (definir **n₁** parcelas — ex. 3x R$ 1.000) |
| Com juros | 6.990 (definir **n₂** — ex. 12x; taxa total conforme regra do cartão) |

**Checagem:** 10.000 + 3.000 + 6.990 = **19.990** ✓

### 3.3 Modelo de juros “cartão loja” (3,5% + 1,5% × parcelas)

Padrão inferido do relato (confirmar na nota/fatura):

```text
taxa_total(n) = taxa_fixa + taxa_por_parcela × (n − 1)   para n ≥ 2

Ex.: fixa = 3,5%, por parcela = 1,5%
  n = 2 → 3,5 + 1,5 = 5,0%
  n = 3 → 3,5 + 3,0 = 6,5%
```

**Não confundir** com “3,5% a.m. + 1,5% a.m.” — aqui parece **taxa total sobre o principal financiado** que depende do **prazo escolhido**.

#### Opções de implementação financeira

| ID | Modelo | Prós | Contras |
|----|--------|------|---------|
| **B1** | Taxa total única sobre principal: `total = principal × (1 + taxa_total(n)/100)` | Simples, bate relato “5% em 2x” | Não gera parcela PRICE; usuário não vê parcela mensal “oficial” |
| **B2** | Converter `taxa_total(n)` em taxa mensal equivalente e aplicar **PRICE** em `n` parcelas | Parcela mensal familiar | Conversão precisa de definição (taxa efetiva mensal) |
| **B3** | Usuário informa **parcela** ou **total** que a loja passou (override) | Ground truth | Menos “simulador puro” |

**Recomendação:** implementar **B1** como default (total pago explícito) + **B2** opcional (“detalhar parcelas”) + campo **B3** “total informado pela loja” para validar.

**Funções puras sugeridas:**

```ts
// card-fee.ts
function storeCardTotalRatePercent(
  installments: number,
  fixedPercent: number,      // 3.5
  perInstallmentPercent: number // 1.5
): number

function financedTotalWithStoreRate(
  principal: number,
  installments: number,
  fixedPercent: number,
  perInstallmentPercent: number
): number

function priceInstallmentFromTotal(
  totalPaid: number,
  installments: number
): number  // total / n (linear) ou PRICE se B2
```

### 3.4 Decisões de produto (precisam de confirmação)

| # | Pergunta | Default proposto |
|---|----------|------------------|
| D1 | Blocos sem juros e com juros são **paralelos** ou **série**? | **Paralelo** (duas parcelas/mês até acabar o mais longo) |
| D2 | Entrada conta no **primeiro dia** (mês 0)? | **Sim** |
| D3 | `taxa_total(n)` incide sobre **valor_com_juros** apenas? | **Sim** |
| D4 | Bloco sem juros: sempre **0%** (só divide principal)? | **Sim** |
| D5 | Capital que rende após entrada: `min(caixa − entrada, valor_financiado_total)`? | `min(caixa, etiqueta) − entrada` clamp ≥ 0 |
| D6 | Etiqueta vs. preço à vista da loja na entrada híbrida | Etiqueta = soma entrada + blocos; desconto à vista continua na Fase A |

### 3.5 Novo cenário / modo de simulação

**Modo simples (V1):** mantém 3 cenários globais (à vista / sem juros / com juros no **valor total**).

**Modo híbrido (V2):** um único “plano de pagamento” configurável + comparação opcional com “tudo à vista” e “tudo parcelado sem juros”.

| Cenário ID | Descrição |
|------------|-----------|
| `hibrido` | Entrada + bloco sem juros + bloco com juros (regra cartão) |
| `a_vista` | (mantido) |
| `parcelado_sem_juros` | (mantido) benchmark |
| `parcelado_com_juros` | (mantido) ou substituído por taxa cartão no modo híbrido |

**Métricas do híbrido:**

- `totalPaid = entrada + total_sem_juros + total_com_juros`  
- `netYield` = projeção mês a mês com débitos **somados** (paralelo) ou em fases (série)  
- `realCost = totalPaid − netYield`  
- Detalhamento: `{ entrada, semJuros: { principal, n, parcela }, comJuros: { principal, n, taxaTotal%, total, parcela } }`

### 3.6 Projeção de saldo (híbrido)

Estender `projectBalance` ou criar `projectBalanceMultiLeg`:

```ts
type PaymentLeg = {
  monthlyPayment: number;
  months: number;
  startMonth: number; // 0 = primeira parcela no mês 1
};

function projectBalanceMultiLeg(
  initial: number,
  legs: PaymentLeg[],
  monthlyRate: number
): BalanceProjection
```

**Paralelo (D1 default):** para cada mês `m`, `debit = Σ leg.payment(m)`; `balance[m] = max(0, balance[m-1] * (1+r) - debit)`.

### 3.7 UI — Modo híbrido

#### Toggle na tela

`[ Simples ] [ Entrada + parcelas ]`

#### Card “Estrutura do pagamento”

| Campo | Tipo |
|-------|------|
| Preço de etiqueta | `CurrencyInput` |
| Entrada (Pix / à vista na loja) | `CurrencyInput` |
| Valor no bloco **sem juros** | `CurrencyInput` |
| Parcelas (sem juros) | `FormInput` número |
| Valor no bloco **com juros** | `CurrencyInput` (ou derivado: etiqueta − entrada − sem juros) |
| Parcelas (com juros) | `FormInput` |
| Taxa fixa cartão (%) | `FormInput` default 3,5 |
| Taxa por parcela (%) | `FormInput` default 1,5 |
| Preview | “Taxa total em Nx: **X%** → total financiado **R$ …**” |

**Validação inline:**

- `entrada + semJuros + comJuros` deve ser ≈ etiqueta (tolerância R$ 0,01); senão aviso.  
- `entrada ≤ caixa disponível`.

#### Resultado

- Card **Plano híbrido** (mesmo layout que `ScenarioResultCard`).  
- Breakdown em 3 linhas: entrada | sem juros | com juros (total + parcela).  
- Reaproveitar `CashDiscountInsight` comparando híbrido vs. à vista cheio.

#### Preset “Exemplo moto”

Botão ghost **“Preencher exemplo (moto)”** para QA e demo — valores da tabela §3.2.

---

## 4. Fase C — “Quanto de entrada vale a pena?”

### 4.1 Pergunta do usuário

> *Quanto devo pagar de entrada para parcelar com menos impacto (juros + custo de oportunidade)?*

Há **duas forças opostas**:

| Mais entrada | Menos entrada |
|--------------|---------------|
| Menos principal no bloco **com juros** → menos juros pagos | Mais capital continua investido → mais rendimento líquido |
| Menos capital rendendo no período | Mais principal sujeito a taxa do cartão |

O ótimo depende de **taxa do cartão**, **prazo**, **rendimento de referência** e **caixa disponível**.

### 4.2 Abordagem de cálculo

**Entrada variável** `E` de `0` até `min(caixa, etiqueta)` (passo configurável ou busca binária).

Para cada `E`:

1. Validar split: usuário fixa **proporção** ou **valores** dos blocos?
   - **Opção C1 (fixo):** % sem juros sobre `(etiqueta − E)` igual ao da loja (ex. moto: 3k de 9,99k ≈ 30% do pós-entrada).  
   - **Opção C2 (manual):** usuário define valores absolutos sem juros / com juros (como na moto).  
   - **Opção C3 (só otimiza E):** mantém **ratio** `semJuros : comJuros` constante ao variar E.

2. Recalcular `realCost(E)` do plano híbrido.

3. Encontrar `E* = argmin realCost(E)` sujeito a `E ≤ caixa`.

**Saída sugerida (`EntradaInsight`):**

| Campo | Descrição |
|-------|-----------|
| `optimalDownPayment` | Entrada que minimiza custo real |
| `optimalRealCost` | Custo real nesse ponto |
| `realCostAtZero` | Sem entrada |
| `realCostAtMax` | Entrada = min(caixa, etiqueta − mínimo_parcelável) |
| `marginalNote` | Texto: “Acima de R$ X, o ganho de juros no cartão supera o rendimento perdido.” |
| `curve` | Opcional: 10 pontos para mini-gráfico entrada × custo real |

### 4.3 UI

| Elemento | Descrição |
|----------|-----------|
| Seção **“Simular entrada”** | Slider ou stepper: 0% → 100% da etiqueta (cap caixa) |
| Destaque | “Menor custo real com entrada de **R$ …** (~**Y%** da etiqueta)” |
| Comparativo | “Sem entrada: custo real R$ … \| Com entrada ótima: R$ … (**Δ**)” |
| Aviso | Se `E* = 0`: “Não vale antecipar; mantenha caixa investido.” Se `E* = caixa`: “Use caixa para reduzir juros do cartão.” |

**Cuidado de UX:** o ótimo matemático pode divergir de **regra da loja** (entrada mínima 30%). Campo opcional **“Entrada mínima exigida”** filtra o domínio da busca.

### 4.4 Performance

- Busca em ~20–50 pontos é instantânea (cálculo puro).  
- Rodar em `useMemo` ao mudar inputs; não persistir em SQLite.

---

## 5. Arquitetura de arquivos (consolidado V2)

```text
services/purchase-simulator/
  types.ts              # + HybridPaymentPlan, CashDiscountInsight, EntradaInsight
  tax.ts
  yield.ts              # + projectBalanceMultiLeg
  price.ts
  card-fee.ts           # NOVO — taxa 3,5% + 1,5%×(n−1)
  insights.ts           # NOVO — cash discount + entrada ótima
  simulate.ts           # V1 intacto; orquestra modos
  simulate-hybrid.ts    # NOVO — plano híbrido
  optimize-entrada.ts   # NOVO — varredura de E
  index.ts
  simulate.test.ts
  hybrid.test.ts        # NOVO — caso moto

components/purchase-simulator/
  SimulatorInputCard.tsx       # modo simples | híbrido; usa HorizontalOptionChips
  HybridPaymentCard.tsx        # NOVO
components/form/
  HorizontalOptionChips.tsx    # NOVO (§12.1) — catálogo UI-CATALOG
  CashDiscountInsightCard.tsx  # NOVO
  EntradaOptimizerCard.tsx     # NOVO
  ScenarioResultCard.tsx
  ...

app/purchase-simulator.tsx
```

---

## 6. Navegação e escopo de produto

- Continua **uma tela** (`/purchase-simulator`), com segmento **Simples / Avançado (híbrido)**.  
- Não exige novo item no menu “Mais”.  
- Atualizar `docs/produto/GUIA-TELAS.md` quando implementar (entrada opcional no guia).

---

## 7. Dependências

| Lib | Necessária? |
|-----|-------------|
| `react-native-gifted-charts` | Só se gráfico entrada × custo real (Fase C opcional) |
| SQLite | Não — simulação efêmera |
| Nova lib | Não |

---

## 8. Ordem de implementação sugerida (global)

| Etapa | Entrega | Risco |
|-------|---------|-------|
| **A1** | `CashDiscountInsight` + card + testes | Baixo |
| **A2** | Preço à vista oferecido + regra % usuário | Baixo |
| **D0** | Polimento formulário (§12): chips horizontais + degradê; labels Parcelas/Juros | Baixo |
| **B1** | `card-fee.ts` + testes (2x=5%, 3x=6,5%) | Médio — validar fórmula com fatura |
| **B2** | `simulate-hybrid.ts` + `projectBalanceMultiLeg` | Médio |
| **B3** | `HybridPaymentCard` + preset moto | Médio |
| **C1** | `optimize-entrada.ts` + slider UI | Médio-alto — UX do split (C1/C2/C3) |
| **C2** | Mini-gráfico curva (opcional) | Baixo |

---

## 9. Riscos e validações

| Risco | Mitigação |
|-------|-----------|
| Taxa “3,5 + 1,5×n” interpretada como mensal | Copy explícito: **“taxa total no prazo”**; pedir total da loja (B3) |
| Cronologia paralelo vs. série errada | Toggle avançado “Parcelas simultâneas / em sequência”; default paralelo |
| Soma entrada+blocos ≠ etiqueta | Validação + botão “Ajustar com juros automaticamente” |
| IR no híbrido | Mesma regra V1: prazo agregado = meses do leg **mais longo** (decisão a confirmar) |
| Confundir desconto loja com desconto “financeiro” | Dois rótulos distintos na Fase A (§2.1) |

### Checklist de validação com caso moto

- [ ] Entrada 10.000 + 3.000 em n₁ + 6.990 em n₂ com taxa cartão bate **total pago** próximo do real (conferir fatura).  
- [ ] Aumentar entrada reduz juros sobre 6.990 (monotonicidade esperada).  
- [ ] `optimize-entrada` não sugere entrada &gt; caixa.  
- [ ] Desconto mínimo à vista coerente quando benchmark = parcelar 9.990 sem juros (sem entrada).

---

## 10. Decisões em aberto (para você)

1. **D1:** parcelas dos dois blocos em **paralelo** ou **série**?  
2. **B1 vs B2:** taxa cartão como **total no prazo** ou converter para PRICE?  
3. **C1/C2/C3:** ao otimizar entrada, os valores **3k / 6,99k** são fixos ou **proporcionais** ao que sobra após entrada?  
4. **Fase A.2:** preferência “só compro à vista se ≥ X%” vai para **config global** ou só nesta tela?  
5. **IR no híbrido:** prazo = `max(n₁, n₂)` ou `n₁ + n₂` se série?

---

## 11. Referências no código atual

| Recurso | Path |
|---------|------|
| Orquestração V1 | `services/purchase-simulator/simulate.ts` |
| PRICE | `services/purchase-simulator/price.ts` |
| Projeção saldo | `services/purchase-simulator/yield.ts` |
| Tela | `app/purchase-simulator.tsx` |
| Formulário V1 | `components/purchase-simulator/SimulatorInputCard.tsx` |
| UI catálogo | `docs/UI-CATALOG.md` (§ chips horizontais — §12 abaixo) |

---

## 12. Polimento de UI do formulário (V1 → V2)

Ajustes de percepção visual no `SimulatorInputCard` (e reutilizáveis em outras telas). **Não bloqueiam** Fase A/B/C de negócio; podem entrar cedo ou junto com o toggle Simples / Híbrido.

### 12.1 Investimento de referência — lista horizontal com degradê

**Situação V1:** quatro opções (CDB 100/105/110, Poupança) em `flexWrap` dentro do card — quebram linha e ocupam altura irregular.

**Proposta:**

| Aspecto | Detalhe |
|---------|---------|
| Layout | `ScrollView` horizontal, `showsHorizontalScrollIndicator={false}` |
| Itens | Mesmos chips de seleção (estilo já usado no app), largura intrínseca por opção |
| Degradê | Faixas **absolutas** nas bordas esquerda/direita do container (`pointerEvents="none"`), fundo → transparente, cor = `colors.background` ou `colors.card` (o fundo do `SurfaceCard` pai) |
| Padding | `contentContainerStyle` com `paddingHorizontal: spacing.md` e `gap` entre chips; degradê cobre a “máscara” nas bordas do card |
| Acessibilidade | `accessibilityRole="button"` + `accessibilityState.selected` (já no V1) |

**Catálogo (`docs/UI-CATALOG.md`):** não existe componente compartilhado com degradê hoje. Há padrão **parcial** em `NewTransactionSheet` / `QuickTransactionSheet` (`ScrollView` horizontal + chips, **sem** fade nas bordas).

**Implementação sugerida:**

| Peça | Path | Notas |
|------|------|-------|
| `HorizontalOptionChips` | `components/form/HorizontalOptionChips.tsx` | Props genéricas: `options: { key, label }[]`, `selectedKey`, `onSelect` |
| Degradê interno | mesmo arquivo ou `HorizontalScrollEdgeFade.tsx` | `expo-linear-gradient` (já no projeto — `ScreenDepthBackground`) |

**Wireframe ASCII:**

```text
┌─ Investimento de referência ─────────────────────────────┐
│ ░░ [ CDB 100% ] [ CDB 105% ] [ CDB 110% ] [ Poupança ] ░░│
│  ↑ fade                                              fade ↑ │
└───────────────────────────────────────────────────────────┘
```

**Regra:** ao adicionar opções no futuro (ex. “Tesouro”, “Conta remunerada”), só cresce a lista horizontal — não o card vertical.

**Arquivos:**

| Arquivo | Ação |
|---------|------|
| `components/form/HorizontalOptionChips.tsx` | **Criar** |
| `components/purchase-simulator/SimulatorInputCard.tsx` | Trocar `styles.chips` wrap pelo componente |
| `docs/UI-CATALOG.md` | Registrar componente (ver atualização no catálogo) |

### 12.2 Parcelas × Juros — desalinhamento por label em duas linhas

**Situação V1:** linha com dois `FormField` em `flexDirection: 'row'`:

- Label **“Parcelas”** — uma linha.  
- Label **“Juros do parcelamento (% a.m.)”** — quebra em duas linhas.  
- Inputs alinham pelo topo do `FormField`, mas a **área do label** tem alturas diferentes → sensação de descontinuidade entre as colunas.

**Não é bug de `FormInput`** — é combinação de copy longo + layout 50/50 sem altura mínima de label.

**Opções (escolher uma na implementação):**

| ID | Solução | Prós |
|----|---------|------|
| **L1** | Encurtar label: **“Juros (% a.m.)”** + `hint` no `FormField` com texto longo | Mudança mínima |
| **L2** | `minHeight` fixo na área do label quando `FormField` está em `row` (variante `layout="rowSibling"`) | Labels diferentes continuam alinhados |
| **L3** | Empilhar verticalmente (parcelas numa linha, juros na seguinte) | Mais espaço; natural quando entrar modo híbrido |
| **L4** | Reorganizar no modo híbrido: bloco “Parcelamento simples” só no toggle Simples; híbrido usa campos próprios por leg | O layout “estranho” some no modo que mais cresce |

**Recomendação:** **L1** imediato (quick win) + **L4** quando o toggle Simples / Híbrido existir. Se mantiver row no Simples, aplicar **L2** no `formStyles` para não repetir hack em cada tela.

**V2 / modo híbrido:** preferir **uma coluna** para grupos densos (entrada, bloco sem juros, bloco com juros, taxas cartão) — a linha Parcelas | Juros deixa de ser o layout principal.

### 12.3 Checklist de polimento

- [ ] `HorizontalOptionChips` no catálogo e no simulador.  
- [ ] Degradê testado em tema escuro (`colors.background` / glass).  
- [ ] Labels Parcelas / Juros alinhados (L1 ou L2).  
- [ ] Revisar alinhamento após toggle Simples / Híbrido (L4).

### 12.4 Ordem sugerida (polimento)

| Etapa | Entrega |
|-------|---------|
| **D0.1** | `HorizontalOptionChips` + integração referência |
| **D0.2** | Label curto ou `minHeight` em row (L1/L2) |
| **D0.3** | Revalidar layout com `HybridPaymentCard` (L4) |

---

*Documento gerado para planejamento. Não altera comportamento do app até implementação das fases acima.*
