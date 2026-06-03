# Performance Catalog — consultar antes de queries e listas

**Leia este arquivo antes de acessar SQLite, montar listas longas, prefetch ou telas analíticas.**

Objetivo: uma única estratégia de dados e render por propósito. Não reintroduzir scans completos ou paginação infinita onde o app já usa filtros de período.

---

## Regras obrigatórias

| Regra | Ação correta |
|-------|--------------|
| Listagem de transações (Histórico) | Período padrão **7 dias**; ampliar via filtro — **não** "carregar mais" infinito |
| Query de ledger na UI | Sempre `period` e/ou `limit`; usar `buildTransactionsListQuery` |
| Contagem de transações filtradas | `getFilteredEconomicTransactionCount(query)` — não COUNT global se há filtro |
| Cap de segurança | `TRANSACTION_LIST_HARD_CAP` (500) em [`constants/list-pagination.ts`](../constants/list-pagination.ts) |
| Virtualização | 1 item FlatList = 1 transação (`buildTransactionListWithDateSections`) |
| Após criar/excluir transação | `invalidateAfterTransactionWrite()` → limpa cache `transactions` + `index` |
| Prefetch de abas | `loadTransactionsTabCache()` com **mesmos defaults** da tela Histórico |
| Sync payables no focus | `syncPayablesDebounced()` na Home/Bills — não `syncPayables()` a cada focus |
| Analytics por período | `getSpendingAggregatesForPeriod` — **uma** passagem no ledger |
| Compras de cartão com filtro de data | Filtro no SQL (`getCreditTransactionsByCard` + `period`) — não filtrar em JS |
| FlatList longa | `initialNumToRender`, `windowSize`, `maxToRenderPerBatch`, `renderItem` estável |

### NÃO fazer

- `getEconomicTransactions()` sem `period` ou `limit` em telas de UI
- "Mostrar mais" que aumenta `LIMIT` relendo todo o ledger (Histórico)
- `getCategoryMap()` dentro de `renderItem` de lista
- Prefetch com COUNT/query global quando a tela usa período filtrado
- Agrupar transações por dia **dentro** de um único `renderItem` (quebra virtualização)
- Adicionar `@shopify/flash-list` sem medir ganho (backlog — FlatList tunado basta hoje)

---

## SQLite e ledger

| Recurso | Path |
|---------|------|
| Ledger unificado | `services/financial/analytics.ts` |
| Filtros SQL (conta + cartão) | `services/financial/transaction-list-filters.ts` |
| Montagem de query da UI | `utils/transactions-list-query.ts` |
| Índices | `database/index.ts` (migration idempotente) |
| Compras cartão + período | `services/creditTransactions.ts` |
| Agregação analytics (1 passagem) | `services/analytics-helpers/spending-aggregates.ts` |

**Período no SQL:** usar `date(coluna) >= date(?) AND date(coluna) <= date(?)` com bounds `YYYY-MM-DD` inclusivos (`inclusivePeriodDateBounds`). Evita falhas na virada de mês ao comparar ISO UTC com strings locais sem timezone.

**Constantes de listagem:**

```ts
TRANSACTION_LIST_DEFAULT_PERIOD  // 'last_7_days'
TRANSACTION_LIST_HARD_CAP        // 500
```

---

## Listas de transações

| Componente | Path | Quando usar |
|------------|------|-------------|
| `TransactionPeriodFilter` | `components/transactions/TransactionPeriodFilter.tsx` | Chips de período no Histórico |
| `TransactionFiltersSheet` | `components/transactions/TransactionFiltersSheet.tsx` | Filtros avançados (conta, categoria, busca, direção) |
| `buildTransactionListWithDateSections` | `utils/transaction-list-sections.ts` | FlatList flat (date + transaction rows) |
| `FinancialActivityRow` | `components/FinancialActivityRow.tsx` | Linha de movimentação |
| `TransactionDateSeparator` | `components/TransactionDateSeparator.tsx` | Cabeçalho de data |

**Referência:** [`app/history.tsx`](../app/history.tsx)

**UI ao trocar período/filtro:** não bloquear o highlight dos chips — `runOptimisticFilterReload` em [`hooks/useOptimisticSelection.ts`](../hooks/useOptimisticSelection.ts) (critérios primeiro, query SQLite em `startTransition`). Ver também seção *Filtros com highlight imediato* em `docs/UI-CATALOG.md`.

**Estados:**

- Sem resultados no período → `EmptyState` + sugerir ampliar período
- `total > HARD_CAP` → banner "Mostrando 500 de N — refine filtros"

---

## Cache e prefetch

| Recurso | Path |
|---------|------|
| Cache in-memory das abas | `services/tab-data-cache.ts` |
| Loaders / prefetch | `services/tab-prefetch.ts` |
| Invalidação pós-write | `services/transaction-cache-invalidation.ts` |
| Focus + skeleton | `hooks/useTabScreenFocus.ts` |
| Filtro optimistic (chips) | `hooks/useOptimisticSelection.ts` (`runOptimisticFilterReload`, `useOptimisticSelection`) |
| Sync debounced | `services/payable-sync-debounced.ts` |

**Padrão:**

1. Primeira visita: `useTabScreenFocus` + snapshot em `tab-data-cache`
2. Mutação de dados: `invalidateAfterTransactionWrite()` ou `clearTabCache(key)`
3. Prefetch na Home/Carteira: `prefetchSecondaryTabs` **após** `refresh` no focus — inclui Histórico com defaults 7d

**Focus nas tabs principais (Plano, Carteira):** `onFocusSync` reaplica `tab-data-cache` na hora; `refresh` (SQLite/sync) só após `TAB_FOCUS_REFRESH_DELAY_MS` (`constants/tab-transition.ts`, após o fade de 180ms). Primeira visita sem cache: skeleton via `showPlaceholder` inalterado.

---

## Navegação (on-demand vs. keep-alive)

| Camada | Config atual | Recomendação |
|--------|--------------|--------------|
| Tabs | `lazy: true` | Manter — monta aba na 1ª visita |
| Tabs | `deferRefreshMs` em Plano/Carteira | Manter — não rodar SQLite durante fade entre abas |
| Tabs | `freezeOnBlur: false` | Avaliar `true` só após perf monitor |
| Stack | `detachInactiveScreens: false` | Manter — voltar de detalhe é instantâneo |
| Stack analíticas | Sem cache dedicado | Backlog: cache módulo como tabs |

**Regra:** telas stack pesadas recarregam no focus; evite double-fetch (ex.: `useEffect` + `useFocusEffect` com mesma query).

---

## Checklist antes de nova query ou lista

1. A query tem `WHERE` de período/limit no SQL?
2. Existe helper em `services/` — não duplicar SQL na tela
3. Lista usa virtualização (1 row = 1 item)?
4. `renderItem` é estável (`useCallback`)?
5. Writes invalidam cache relevante?
6. Prefetch usa os mesmos filtros/default da tela?

---

## Docs relacionados

| Doc | Conteúdo |
|-----|----------|
| [`docs/PERFORMANCE_AUDIT.md`](PERFORMANCE_AUDIT.md) | Auditoria técnica e matriz de problemas |
| [`docs/UI-CATALOG.md`](UI-CATALOG.md) | Componentes de UI reutilizáveis |
| [`AGENTS.md`](../AGENTS.md) | Regras de agente (Expo v54 + catálogos) |
