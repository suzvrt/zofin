# Auditoria de performance — Finance App (React Native / Expo)

Relatório técnico com base no código do repositório. Stack: **Expo Router**, **expo-sqlite** (SQL síncrono), estado via **Context + cache em módulo** (`tab-data-cache`).

**Regras ativas para agentes:** [`docs/PERFORMANCE-CATALOG.md`](PERFORMANCE-CATALOG.md)

**Última revisão:** jun/2026 — itens abaixo refletem estado pós-otimização de listas/SQLite.

---

## Status consolidado (implementado)

| Item | Status |
|------|--------|
| Índices secundários (`database/index.ts`) | ✅ |
| `getEconomicTransactionCount` via SQL COUNT | ✅ |
| Ledger paginado `UNION + LIMIT + filtros` | ✅ |
| Histórico: período padrão 7d, sem load-more, cap 500 | ✅ |
| Filtros SQL wired no Histórico | ✅ |
| FlatList 1 item = 1 transação | ✅ |
| `invalidateAfterTransactionWrite` + prefetch alinhado | ✅ |
| `getSpendingAggregatesForPeriod` (analytics 1 passagem) | ✅ |
| Compras cartão: filtro período no SQL | ✅ |
| `syncPayablesDebounced` Home/Bills | ✅ |
| `cycle-expenses` credit branch filtrado por competência | ✅ |
| Comparação index-friendly em filtros de período | ✅ |

**Backlog:** FlashList, cache stack analytics/cashflow, `freezeOnBlur: true` nas tabs, ledger denormalizado, split bills/investments.

---
## 1. Resumo executivo

O app já tem boas práticas pontuais (prefetch de abas na Home, `CurrencyInput` memoizado, validação oculta até submit). Os maiores riscos para **milhares de transações e anos de histórico** são:

| Área | Risco principal |
|------|-----------------|
| **SQLite** | Ledger unificado carrega tabelas inteiras; ausência de índices secundários; N+1 em totais de fatura |
| **Render** | `getCategoryMap()` em cada linha de lista; analytics com múltiplas passagens O(n) |
| **Prefetch** | Home prefetch aquece dados, mas repete scans completos |
| **Telas** | `bills.tsx` (~1337 LOC) e `investments.tsx` (~1040 LOC) monolíticas |

**Projeção de escala (ordem de grandeza):**

- 5.000 transações de conta + 3.000 no cartão → `getEconomicTransactions()` pode mover ~8k linhas + sort em JS a cada chamada.
- 50 faturas × `enrichInvoice` → 50 queries `SUM` extras.
- Lista de 80 itens × `getCategoryMap()` → até 80 leituras SQLite de categorias por refresh.

---

## 2. Banco de dados e consultas SQLite

### 2.1 Schema atual

16 tabelas de domínio em `database/index.ts`. Índices implícitos apenas via **PRIMARY KEY** e **UNIQUE**:

- `invoices(creditCardId, competence)`
- `recurring_bill_instances(templateId, competence)`
- `recurring_bill_skipped_competences(templateId, competence)`

**Não há `CREATE INDEX` explícito** para colunas de filtro frequente.

Tabelas com maior volume esperado no longo prazo:

| Tabela | Crescimento |
|--------|-------------|
| `transactions` | Linear com histórico |
| `credit_transactions` | Parcelas multiplicam linhas |
| `invoices` | ~12–24 por cartão/ano |
| `recurring_bill_instances` | Templates × competências |
| `investment_snapshots` | Se usado com frequência |

### 2.2 Consultas sem filtro / carregamento completo

#### P1 — Ledger unificado sem `WHERE` — **CRÍTICO**

```82:109:c:\dev\meuapp\finance-app\services\financial\analytics.ts
export function getEconomicTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  const accountRows = db.getAllSync<AccountTxnRow>(
    `SELECT t.id, ...
     FROM transactions t
     LEFT JOIN accounts a ON a.id = t.accountId
     ORDER BY t.createdAt DESC`
  );
  const creditRows = db.getAllSync<CreditTxnRow>(
    `SELECT id, creditCardId, description, amount, purchaseDate, categoryId
     FROM credit_transactions
     ORDER BY purchaseDate DESC`
  );
  // merge + filter in memory + sort
}
```

| Campo | Valor |
|-------|-------|
| **Impacto** | O(N) memória e CPU; degrada Home, Transações, Analytics, metas, prefetch |
| **Causa** | Filtro de período só em JS após carregar tudo |
| **Solução** | `UNION ALL` com `WHERE date` + `ORDER BY … LIMIT ?`; views materializadas ou tabela `economic_ledger` denormalizada |
| **Complexidade** | Alta |

#### P2 — Contagem via array completo — **CRÍTICO**

```167:169:c:\dev\meuapp\finance-app\services\financial\analytics.ts
export function getEconomicTransactionCount(): number {
  return getEconomicTransactions().length;
}
```

Usado em `loadHomeTabCache()` (`tab-prefetch.ts` L119).

| Campo | Valor |
|-------|-------|
| **Impacto** | Duplica custo do ledger só para badge/contador |
| **Causa** | Reuso de API sem query agregada |
| **Solução** | `SELECT COUNT(*) FROM (UNION …)` ou contadores incrementais |
| **Complexidade** | Baixa |

#### P3 — Gastos do ciclo salarial: cartão sem filtro SQL — **IMPORTANTE**

```33:37:c:\dev\meuapp\finance-app\services\salary-cycle\cycle-expenses.ts
  const creditRows = db.getAllSync<{ amount: number; competence: string }>(
    `SELECT ct.amount, i.competence
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId`
  );
```

| Campo | Valor |
|-------|-------|
| **Impacto** | Scan completo de compras no cartão a cada snapshot do ciclo |
| **Causa** | Atribuição por competência feita em JS |
| **Solução** | Filtrar competências/datas no SQL; índice em `invoices.competence` |
| **Complexidade** | Média |

#### P4 — Backup export — **melhoria futura** (aceitável)

`SELECT * FROM ${table}` em `backup/export.ts` — intencional para exportação completa.

#### P5 — Restore `DELETE FROM table` — **melhoria futura**

Operação rara; impacto só em restore.

### 2.3 N+1 e padrões repetitivos

| ID | Padrão | Onde | Severidade |
|----|--------|------|------------|
| N1 | `SUM` por fatura | `enrichInvoice` / `enrichInvoiceRow` — `invoices.ts` L20-31, `payables.ts` L80-90, `.map` L113-117 | **Crítico** em listas grandes |
| N2 | `getOrCreateInvoice` por parcela | `creditTransactions.ts` L112-136, L169-194 | **Importante** (12x parcelas = 12× SELECT/INSERT+SUM) |
| N3 | `syncClosedInvoices` por cartão | `payables.ts` L94-101 | **Importante** |
| N4 | `syncRecurringBillInstances` | template × competência × 2 SELECT + INSERT + `getRecurringBillInstance` | **Importante** |
| N5 | `syncOverdueInstances` | SELECT all pending + UPDATE por id | **Importante** |
| N6 | `getCreditCard` por fatura | `invoice-reminders.ts` | Melhoria |
| N7 | Deduplicação CSV | query por linha | Importante em import massivo |
| N8 | `getCategory` após agregação | `category-usage.ts` L33-35 | Baixo (`limit` pequeno) |

### 2.4 Índices recomendados

```sql
-- Transações de conta (listas, analytics, saldo)
CREATE INDEX idx_transactions_account_created
  ON transactions(accountId, createdAt DESC);

CREATE INDEX idx_transactions_created
  ON transactions(createdAt DESC);

CREATE INDEX idx_transactions_analytics
  ON transactions(createdAt, transactionType, affectsAnalytics);

-- Cartão
CREATE INDEX idx_credit_tx_invoice
  ON credit_transactions(invoiceId);

CREATE INDEX idx_credit_tx_card_date
  ON credit_transactions(creditCardId, purchaseDate DESC);

-- Faturas
CREATE INDEX idx_invoices_card_status
  ON invoices(creditCardId, status);

CREATE INDEX idx_invoices_due
  ON invoices(dueDate);

-- Contas recorrentes
CREATE INDEX idx_bill_instances_status_due
  ON recurring_bill_instances(status, dueDate);

CREATE INDEX idx_bill_instances_template
  ON recurring_bill_instances(templateId, competence);

-- Categorização
CREATE INDEX idx_transactions_category
  ON transactions(categoryId) WHERE categoryId IS NOT NULL;
```

| Campo | Valor |
|-------|-------|
| **Impacto** | Redução de full table scans conforme volume |
| **Causa** | Só PK/UNIQUE hoje |
| **Solução** | Migration `CREATE INDEX IF NOT EXISTS` em `database/index.ts` |
| **Complexidade** | Baixa (testar em device com DB grande) |

### 2.5 Agregações SQL sugeridas (substituir N+1 e scans)

| Agregação | Uso |
|-----------|-----|
| `invoice_totals` (JOIN + GROUP BY invoiceId) | Payables, cards, dashboard |
| `COUNT(*)` ledger | Home badge |
| `SUM(amount) … WHERE date BETWEEN` | Analytics por período |
| `GROUP BY categoryId` com filtro de data no SQL | Metas e pizza (hoje 3–4 passes em memória) |

---

## 3. Navegação

### 3.1 Configuração

- **Expo Router** com `anchor: '(tabs)'` (`_layout.tsx` L27-29).
- Abas: `lazy: true`, `freezeOnBlur: false` (`tab-transition.ts` L37-38).
- Stack: `freezeOnBlur: true` (`native-stack.ts`).

| Campo | Valor |
|-------|-------|
| **Impacto** | Abas inativas ainda podem reconciliar se o provider pai re-renderizar |
| **Causa** | `freezeOnBlur: false` nas tabs |
| **Solução** | Avaliar `freezeOnBlur: true` após estabilizar providers; medir regressão de animação |
| **Complexidade** | Baixa |

### 3.2 Montagem de telas pesadas

| Tela | ~LOC | Problema |
|------|------|----------|
| `bills.tsx` | 1337 | Estado massivo, sheets, swipe, rebuild `billsItems` |
| `investments.tsx` | 1040 | CRUD + forms inline |
| `index.tsx` | 717 | Header gigante + sheets sempre montados |
| `NewTransactionSheet.tsx` | 872 | Montado quando aba Transações visitada |

| Campo | Valor |
|-------|-------|
| **Impacto** | TTI e parse JS na primeira visita; troca de aba mais lenta |
| **Causa** | Monolitos + sheets no mesmo arquivo da lista |
| **Solução** | Extrair lista/sheets; `React.lazy` para modais; rotas dedicadas para forms grandes |
| **Complexidade** | Alta (refactor estrutural) |

### 3.3 Prefetch (existente e gaps)

**Implementado:** Home chama `prefetchSecondaryTabs` após interações (`useTabScreenFocus` + `InteractionManager`).

**Gaps:**

| Gap | Severidade | Solução |
|-----|------------|---------|
| Stack screens (`analytics`, `cashflow`, `budget`) sem cache | Importante | Cache de módulo como tabs |
| Prefetch só na Home | Melhoria | Prefetch leve em Cards → faturas |
| `syncPayables()` em todo focus Home/Bills | Importante | Debounce / background / skip no prefetch |
| `processDueMaturities()` no prefetch Investimentos | Importante | Separar leitura de efeitos colaterais |

```171:176:c:\dev\meuapp\finance-app\app\(tabs)\index.tsx
  const refresh = useCallback(async () => {
    await syncPayables();
    const next = loadHomeTabCache();
    ...
  }, [applyHomeCache]);
```

| Campo | Valor |
|-------|-------|
| **Impacto** | Latência perceptível ao voltar para Home |
| **Causa** | Sync síncrono antes de cache |
| **Solução** | Sync incremental debounced; UI com dados em cache + refresh silencioso |
| **Complexidade** | Média |

---

## 4. Renderização React

### 4.1 Re-render crítico: categoria por linha

```36:37:c:\dev\meuapp\finance-app\components\FinancialActivityRow.tsx
export function FinancialActivityRow(props: RowProps) {
  const categoryMap = getCategoryMap();
```

`getCategoryMap()` → `getCategories({ activeOnly: false })` — SQLite + Map **a cada render de cada linha**.

| Campo | Valor |
|-------|-------|
| **Impacto** | **Crítico** — 80 linhas × N refreshes = centenas de queries |
| **Causa** | Lookup no componente folha |
| **Solução** | Cache module-level com invalidação; incluir `categoryName` no DTO da query; Context read-only |
| **Complexidade** | Baixa–média |

### 4.2 Memoização

- `React.memo`: apenas `CurrencyInput`, `AnimatedFormSection`.
- `useMemo`/`useCallback`: presentes em forms e algumas telas; **list rows não memoizados**.
- FlatList: quase sempre `renderItem` inline + `ItemSeparatorComponent={() => …}`.

| Campo | Valor |
|-------|-------|
| **Impacto** | Reconciliação extra em scroll e focus |
| **Causa** | Identidade de funções instável |
| **Solução** | `useCallback` para `renderItem`, separador estático, `React.memo` em rows |
| **Complexidade** | Média |

### 4.3 Providers e árvore global

```49:59:c:\dev\meuapp\finance-app\app\_layout.tsx
          <AppLockProvider>
            <ConfirmDialogProvider>
              <InterfaceSettingsProvider>
                <Stack ...>
```

| Problema | Severidade |
|----------|------------|
| `AppLockProvider` muda `phase` → re-render de toda árvore | Importante |
| `ConfirmDialogProvider` abre dialog → re-render filhos | Importante |
| `useGlassScreen()` retorna novo objeto cada render | Importante |
| `SurfaceCard` usa `useGlassUi()` — muitas instâncias | Importante |

| Campo | Valor |
|-------|-------|
| **Solução** | Portal para dialog/lock overlay; `useMemo` em `useGlassScreen`; split providers |
| **Complexidade** | Média–alta |

### 4.4 Dashboard / Analytics — cálculo em render e O(n) repetido

#### P6 — `getSpendingDashboard` — múltiplas passagens — **CRÍTICO**

```17:30:c:\dev\meuapp\finance-app\services\analytics-services\dashboard.ts
  const totalSpent = getTotalExpensesForPeriod(period);
  const byCategory = getExpensesByCategory(period);
  const chartCategories = getChartCategories(period);
  const topCategories = getTopCategories(period);
```

`getExpensesByCategory` chama `getMonthlySpendingByCategory` + `getMonthlyTotalSpending` + `getCategoryMap`. `getChartCategories` e `getTopCategories` chamam `getExpensesByCategory` de novo.

Cada helper usa `getGoalEligibleTransactions` → `getEconomicTransactions(period)` (full scan se período omitido no path).

| Campo | Valor |
|-------|-------|
| **Impacto** | 3–5× O(ledger) por abertura de Analytics |
| **Solução** | Uma query/agregação; cache por `(preset, period)`; materializar `byCategory` uma vez |
| **Complexidade** | Média |

#### P7 — Analytics: double load no mount — **IMPORTANTE**

```39:47:c:\dev\meuapp\finance-app\app\analytics.tsx
  useEffect(() => {
    setDashboard(getSpendingDashboard(preset));
  }, [preset]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
```

| Campo | Valor |
|-------|-------|
| **Impacto** | 2× custo na primeira visita |
| **Solução** | Manter só `useFocusEffect` ou deduplicar com ref de último preset carregado |
| **Complexidade** | Baixa |

#### P8 — `cashflow.tsx` — filter em render — **IMPORTANTE**

`dashboard.occurrences.filter(...)` ×2 a cada render — mover para `useMemo`.

#### P9 — `loadMore` na Home — **IMPORTANTE**

```180:189:c:\dev\meuapp\finance-app\app\(tabs)\index.tsx
    setActivity(getRecentEconomicActivity(nextLimit));
```

Cada “carregar mais” refaz ledger completo + slice.

---

## 5. Estado da aplicação

| Mecanismo | Uso | Risco |
|-----------|-----|-------|
| `tab-data-cache` (Map) | Prefetch + estado inicial das abas | Bom; invalidação parcial após mutações é limitada |
| Context ×3 | Lock, dialog, glass | Re-renders amplos |
| `useState` por tela | Padrão dominante | OK com cache; Home desmonta 10+ campos no refresh |

**Atualizações globais desnecessárias:**

1. Sync payables + reload completo do cache Home.
2. Glass toggle → todos `SurfaceCard`.
3. Sem invalidação cruzada de cache após criar transação (até refocus).

| Campo | Valor |
|-------|-------|
| **Solução** | `invalidateTabCache(['index','transactions'])` após writes; debounce sync |
| **Complexidade** | Média |

---

## 6. Listas

### 6.1 Virtualização

- **12 telas** com `FlatList`.
- **Sem** `@shopify/flash-list`.
- **Sem** tuning: `getItemLayout`, `windowSize`, `initialNumToRender`, `removeClippedSubviews`.

### 6.2 Listas via `.map()` (sem virtualização)

| Local | Risco |
|-------|-------|
| `card/[id].tsx` — compras no `ListFooterComponent` | **Crítico** se fatura tiver centenas de linhas |
| `CategoryPicker` — categorias em `ScrollView` | Importante com muitas categorias custom |
| `cashflow.tsx` — listas no header | Melhoria (N pequeno hoje) |
| `analytics.tsx` — metas em `ScrollView` | Baixo |

| Campo | Valor |
|-------|-------|
| **Solução** | Nested `FlatList` ou seção virtualizada; FlashList em transactions/bills/import |
| **Complexidade** | Média |

### 6.3 `import-review.tsx`

Melhor referência: `renderItem` estável + header memoizado — replicar padrão nas outras listas.

---

## 7. Formulários e campos monetários

### 7.1 `CurrencyInput` — bem otimizado

- `memo` com comparador customizado.
- `onChangeCents` só dispara se centavos mudaram.
- Animação de cursor só com foco.

### 7.2 Gargalos na digitação

| Problema | Severidade |
|----------|------------|
| `useMemo` de erros de form com deps em `amountCents`, `description`, etc. | **Importante** — CPU a cada tecla mesmo sem exibir erro |
| Sheet inteiro re-renderiza (Quick/New Transaction, bills, investments) | **Importante** |
| `import-review`: `onChange` atualiza array inteiro → todas as rows | **Importante** |

```203:256:c:\dev\meuapp\finance-app\components\QuickTransactionSheet.tsx
// useMemo formErrors — deps incluem amountCents, description, ...
```

| Campo | Valor |
|-------|-------|
| **Solução** | Validar só em `markAttempted` / blur / submit; `React.memo` em seções do sheet |
| **Complexidade** | Baixa–média |

`useFormValidation` já oculta erros até submit — bom para UX; o custo é o **cálculo** antecipado.

---

## 8. Plano de otimização priorizado

### Fase 0 — Quick wins (1–3 dias)

| # | Item | Severidade | Complexidade |
|---|------|------------|--------------|
| 0.1 | Remover `getCategoryMap()` de `FinancialActivityRow` | Crítico | Baixa |
| 0.2 | `getEconomicTransactionCount` → SQL COUNT | Crítico | Baixa |
| 0.3 | Corrigir double load em `analytics.tsx` | Importante | Baixa |
| 0.4 | Cache module-level de `getCategoryMap()` | Importante | Baixa |
| 0.5 | `useMemo` nos filters de `cashflow.tsx` | Importante | Baixa |

### Fase 1 — Fundação de dados (1–2 semanas)

| # | Item | Severidade | Complexidade |
|---|------|------------|--------------|
| 1.1 | Índices recomendados (migration) | Crítico | Baixa |
| 1.2 | `getEconomicTransactions` com filtro SQL + LIMIT | Crítico | Alta |
| 1.3 | Agregação única de totais de fatura (eliminar N1) | Crítico | Média |
| 1.4 | `getSpendingDashboard` — passagem única / cache | Crítico | Média |
| 1.5 | `cycle-expenses` — filtro SQL no cartão | Importante | Média |
| 1.6 | Debounce `syncPayables` no focus | Importante | Média |

### Fase 2 — UI e listas (2–3 semanas)

| # | Item | Severidade | Complexidade |
|---|------|------------|--------------|
| 2.1 | FlatList: `renderItem` estável + memo rows | Importante | Média |
| 2.2 | Virtualizar compras em `card/[id].tsx` | Crítico (escala) | Média |
| 2.3 | FlashList em transactions/bills | Melhoria | Média |
| 2.4 | Validação de forms só no submit | Importante | Baixa |
| 2.5 | Split `bills.tsx` / `investments.tsx` | Importante | Alta |

### Fase 3 — Arquitetura de escala (backlog)

| # | Item | Severidade | Complexidade |
|---|------|------------|--------------|
| 3.1 | Ledger denormalizado ou view SQL unificada | Crítico (longo prazo) | Alta |
| 3.2 | Providers com portal / menos re-renders | Importante | Alta |
| 3.3 | Cache para stack screens (analytics, cashflow) | Importante | Média |
| 3.4 | Batch `getOrCreateInvoice` em parcelamentos | Importante | Média |
| 3.5 | Contadores incrementais / triggers SQLite | Melhoria | Alta |

---

## 9. Matriz consolidada de problemas

| ID | Problema | Classificação | Impacto esperado | Complexidade |
|----|----------|---------------|------------------|--------------|
| P1 | `getEconomicTransactions` full scan | **Crítico** | App lento com milhares de txs; prefetch pesado | Alta |
| P2 | Count via `.length` do ledger | **Crítico** | Home lenta mesmo com 5 itens na lista | Baixa |
| R1 | `getCategoryMap()` por row | **Crítico** | Scroll/jank em listas | Baixa |
| N1 | SUM por fatura (N+1) | **Crítico** | Payables/cards degradam com muitas faturas | Média |
| P6 | Analytics dashboard 3–5× O(n) | **Crítico** | Tela Analytics lenta | Média |
| L1 | Compras em footer sem virtualização | **Crítico** (escala) | Detalhe do cartão trava | Média |
| P3 | `cycle-expenses` credit full scan | **Importante** | Ciclo salarial lento | Média |
| N2 | Parcelas → N× `getOrCreateInvoice` | **Importante** | Criar compra lenta | Média |
| N3 | `syncPayables` por cartão + focus | **Importante** | Focus Home/Bills lento | Média |
| P7 | Double load Analytics | **Importante** | 2× trabalho no open | Baixa |
| P8 | Filters cashflow em render | **Importante** | Re-renders desnecessários | Baixa |
| P9 | Load more refaz full ledger | **Resolvido** | Histórico usa filtro de período + cap | — |
| S1 | Providers re-render árvore | **Importante** | Micro-jank global | Média–Alta |
| F1 | Form validation useMemo por tecla | **Importante** | Digitação em sheets | Baixa |
| F2 | Import review atualiza lista inteira | **Importante** | Review CSV lento | Média |
| I1 | Sem índices secundários | **Importante** | Queries degradam com volume | Baixa |
| T1 | Telas monolíticas bills/investments | **Importante** | TTI primeira visita | Alta |
| T2 | `freezeOnBlur: false` nas tabs | **Melhoria** | CPU em background | Baixa |
| FL1 | Sem FlashList / tuning FlatList | **Melhoria** | Scroll em listas longas | Média |
| C1 | Cache stack routes | **Melhoria** | Segunda visita Analytics OK, primeira não | Média |
| N4–N8 | Outros N+1 menores | **Melhoria** | Picos em sync/import | Variável |

---

## 10. Métricas sugeridas antes/depois

Para validar otimizações com DB de teste (ex.: 10k `transactions`, 5k `credit_transactions`):

1. Tempo de `loadHomeTabCache()` e `getSpendingDashboard('current_month')`.
2. Contagem de chamadas SQLite por focus na Home (meta: &lt; 15).
3. FPS ao scroll em `transactions` (80 itens) com React DevTools / perf monitor.
4. Tempo de `createCreditPurchase` com 12 parcelas.
5. Tamanho do arquivo `finance.db` e `EXPLAIN QUERY PLAN` nas queries alteradas.

---

## 11. Conclusão

O gargalo estrutural principal — ledger unificado sem filtro na UI — foi endereçado no **Histórico** com modelo filtro-first (período + cap SQL). Analytics e cartão passaram a agregar/filtrar com menos passagens redundantes.

Prioridades remanescentes:

1. **Backlog escala:** ledger denormalizado ou view SQL unificada (milhares+ de linhas em analytics sem período).
2. **Providers / re-renders globais** — portal para dialog/lock.
3. **FlashList** — só se FlatList tunado não bastar em device real.
4. Refactors de telas monolíticas (`bills`, `investments`).

Consulte [`docs/PERFORMANCE-CATALOG.md`](PERFORMANCE-CATALOG.md) antes de novas listas ou queries.