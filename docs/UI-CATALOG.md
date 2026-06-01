# UI Catalog — reutilizar antes de criar

**Leia este arquivo antes de implementar telas, listas, sheets, headers ou ações de swipe.**

Objetivo: uma única implementação por propósito. Não duplicar padrões visuais ou componentes.

---

## Regras obrigatórias

| Regra | Ação correta |
|-------|--------------|
| Lista agrupada | Usar `components/list/*` (ver seção Listas) |
| Swipe em linha | **Sempre** `GroupedListSwipeRow` + `list-swipe-actions` |
| Botão no header da stack | **Sempre** `StackHeaderButton` com `edge="trailing"` ou `"leading"` |
| Editar conta / cartão | Abrir `AccountFormSheet` / `CreditCardFormSheet` **na tela atual** — não criar tab oculta |
| Cores, espaçamento, radius | Importar de `constants/theme.ts` — não hardcodar hex |
| Bottom sheet de formulário | `AppBottomSheet` + `FormField` + `FormInput` + `Button` |
| Confirmação destrutiva | `useConfirmDialog()` — não `Alert.alert` |
| Feedback tátil em listas | `haptic` de `utils/haptics.ts` |
| Container de tela (stack) | `ScreenContainer` + `useGlassScreen()` |
| Abas principais | 4 abas + FAB central — ver Navegação |

### NÃO criar

- Novo componente de swipe com `Swipeable` direto na tela
- Nova tab oculta só para abrir form (ex.: `accounts`, `cards`)
- Botão de header sem inset (`Pressable` cru no `headerRight`)
- Lista com estilos próprios de linha quando `GroupedListRow` serve
- Segundo FAB flutuante fora da tab bar
- Filtros de transações soltos (histórico ainda não usa — ver roadmap)

---

## Navegação

### Tabs visíveis (`app/(tabs)/`)

| Rota | Arquivo | Função |
|------|---------|--------|
| `index` | `app/(tabs)/index.tsx` | Plano (home) |
| `bills` | `app/(tabs)/bills.tsx` | Compromissos |
| `wallet` | `app/(tabs)/wallet.tsx` | Carteira (contas + cartões) |
| `more` | `app/(tabs)/more.tsx` | Mais / atalhos |

### Tab oculta (deep link / Mais)

| Rota | Arquivo |
|------|---------|
| `investments` | `app/(tabs)/investments.tsx` |

### FAB central

| Componente | Path |
|------------|------|
| Provider + botão na tab bar | `components/navigation/TabQuickEntry.tsx` |
| Layout das tabs | `app/(tabs)/_layout.tsx` |

### Transição entre abas

| Recurso | Path |
|---------|------|
| Fade + scale leve | `constants/tab-transition.ts` (`tabScreenTransitionOptions`) |

Ao customizar `sceneStyleInterpolator`, **opacidade em `progress` ±1 deve ser 0** — valores altos (ex.: 0,95) fazem a aba intermediária aparecer ao pular índices (Plano → Carteira).

### Stack (fora das tabs)

| Rota | Arquivo | Notas |
|------|---------|-------|
| `/history` | `app/history.tsx` | Histórico |
| `/account/[id]` | `app/account/[id].tsx` | Detalhe conta |
| `/card/[id]` | `app/card/[id].tsx` | Detalhe cartão |
| `/card/invoice/[id]` | `app/card/invoice/[id].tsx` | Detalhe fatura |
| `/transaction/[id]` | `app/transaction/[id].tsx` | Detalhe transação |
| `/cycle-settings` | `app/cycle-settings.tsx` | Config ciclo |
| `/cycle-plan` | `app/cycle-plan.tsx` | Planejar ciclo |
| `/budget` | `app/budget.tsx` | Poupança e limites |
| `/financial-pending` | `app/financial-pending.tsx` | Pendências |

Registro da stack: `app/_layout.tsx` · opções JS stack: `constants/js-stack.ts`

---

## Listas (`components/list/`)

Estilos compartilhados: `grouped-list-styles.ts`

| Componente | Path | Quando usar |
|------------|------|-------------|
| `GroupedListSection` | `GroupedListSection.tsx` | Bloco com título de seção |
| `ListSectionHeader` | `ListSectionHeader.tsx` | Título + contagem opcional |
| `GroupedListCard` | `GroupedListCard.tsx` | Card que envolve linhas |
| `GroupedListItem` | `GroupedListItem.tsx` | Linha clicável **sem** swipe |
| `GroupedListRow` | `GroupedListRow.tsx` | Conteúdo visual da linha (título, meta, valor) |
| `GroupedListSwipeRow` | `GroupedListSwipeRow.tsx` | Linha **com** swipe — envolve row + foreground opaco |
| `LoadMoreRow` | `LoadMoreRow.tsx` | Paginação “carregar mais” |
| `PayableGroupedRow` | `PayableGroupedRow.tsx` | Linha de compromisso/fatura a pagar |
| `MenuListRow` | `MenuListRow.tsx` | Item estilo menu (aba Mais) |

### Swipe — ações

| Export | Path |
|--------|------|
| `ListSwipeActionsRow`, `ListSwipeDeleteAction`, `ListSwipePayAction`, `ListSwipePrimaryAction`, `ListSwipeUndoAction` | `list-swipe-actions.tsx` |

**Padrão correto:**

```
GroupedListCard
  └─ GroupedListSwipeRow (isFirst, onPress, renderRightActions)
       └─ GroupedListRow | PayableGroupedRow | row custom
```

**Referências:** `components/bills/PayableGroupSection.tsx` · `app/card/[id].tsx`

**Separador por data:** `components/TransactionDateSeparator.tsx`

---

## Headers e navegação UI

| Componente | Path | Quando usar |
|------------|------|-------------|
| `StackHeaderButton` | `components/navigation/StackHeaderButton.tsx` | Ação no header stack (`edge`, `variant="bordered"` para inline) |
| `TabScreenHeader` | `components/navigation/TabScreenHeader.tsx` | Título + subtítulo em abas principais |
| `ScreenContainer` | `components/navigation/ScreenContainer.tsx` | Wrapper de conteúdo em telas stack |
| `AppStack` | `components/navigation/AppStack.tsx` | Stack navigator tipado |

### Layout hooks

| Hook | Path | Uso |
|------|------|-----|
| `useMainTabScreenLayout` | `hooks/useMainTabScreenLayout.ts` | Abas principais (Plano, Carteira…) |
| `useTabScreenLayout` | `hooks/useTabScreenLayout.ts` | Abas secundárias / listas longas |
| `useTabScreenFocus` | `hooks/useTabScreenFocus.ts` | Refresh + skeleton ao focar tab |
| `useGlassScreen` | `hooks/useGlassScreen.ts` | Scroll/list + backdrop glass |

Constantes de layout: `constants/tab-screen-layout.ts`

---

## Sheets e formulários

| Componente | Path | Quando usar |
|------------|------|-------------|
| `AppBottomSheet` | `components/AppBottomSheet.tsx` | Qualquer sheet modal |
| `NewTransactionSheet` | `components/NewTransactionSheet.tsx` | Lançamento (gasto/receita/transferência) |
| `CategorizeTransactionSheet` | `components/CategorizeTransactionSheet.tsx` | Categorizar transação |
| `AccountFormSheet` | `components/accounts/AccountFormSheet.tsx` | Criar/editar conta |
| `CreditCardFormSheet` | `components/cards/CreditCardFormSheet.tsx` | Criar/editar cartão |
| `RedeemInvestmentSheet` | `components/investments/RedeemInvestmentSheet.tsx` | Resgate investimento |

### Form primitives

| Componente | Path |
|------------|------|
| `FormField` | `components/form/FormField.tsx` |
| `FormInput` | `components/form/FormInput.tsx` |
| `DateField` | `components/form/DateField.tsx` |
| `CurrencyInput` | `components/CurrencyInput.tsx` |
| `formStyles` | `components/form/form-styles.ts` |
| `useFormValidation` | `hooks/useFormValidation.ts` |

---

## Cards, superfícies, estados vazios

| Componente | Path | Quando usar |
|------------|------|-------------|
| `SurfaceCard` | `components/SurfaceCard.tsx` | Card com glass opcional (preferir em telas) |
| `Card` | `components/Card.tsx` | Card opaco base |
| `PressableCard` | `components/PressableCard.tsx` | Card clicável (ex.: item na Carteira) |
| `Button` | `components/Button.tsx` | Ações primárias/secundárias |
| `EmptyState` | `components/EmptyState.tsx` | Lista vazia |
| `Skeleton` / `TabListSkeleton*` | `components/Skeleton.tsx` | Placeholder de carregamento |
| `DiscreetPercentBar` | `components/DiscreetPercentBar.tsx` | Barra de uso % (cartão, crédito) |
| `FAB` | `components/FAB.tsx` | FAB **dentro** de tela stack (não tab bar) |

---

## Domínio Plano (`components/plan/`)

| Componente | Função |
|------------|--------|
| `PlanHeroSection` | Hero disponível |
| `DailyAllowanceStrip` | Orçamento diário + projeção |
| `PlanNudgeBanner` | Nudges por severidade |
| `PlanCyclePlanLink` | Atalho único “Planejar ciclo” |
| `UpcomingObligationsSection` | Preview obrigações |
| `CollapsedBalanceRow` | Saldo secundário |
| `AvailableBreakdownSheet` | Detalhe do disponível |

---

## Domínio Compromissos (`components/bills/`)

| Componente | Função |
|------------|--------|
| `PayableGroupSection` | Seção agrupada com swipe (pagar/excluir/desfazer) |
| `TemplateGroupSection` | Templates de conta recorrente |
| `CycleObligationsSection` | Bloco “Neste ciclo” no topo de bills |

---

## Domínio Carteira — onde criar/editar

| Ação | Onde | Como |
|------|------|------|
| Listar contas/cartões | `app/(tabs)/wallet.tsx` | Segmentos Contas / Cartões |
| Nova conta / cartão | `wallet.tsx` | `AccountFormSheet` / `CreditCardFormSheet` local |
| Editar conta | `app/account/[id].tsx` | `StackHeaderButton` bordered inline **ou** sheet local |
| Editar cartão | `app/card/[id].tsx` | `StackHeaderButton` `edge="trailing"` no header |

**Não existe** mais `app/(tabs)/accounts.tsx` nem `app/(tabs)/cards.tsx`.

---

## Tema e estilo

| Recurso | Path |
|---------|------|
| Cores, spacing, font, radius | `constants/theme.ts` |
| Cores de cartão | `constants/cardColors.ts` |
| Glass variants | `constants/glass.ts` |
| Tema navegação | `constants/navigationTheme.ts` |
| Animações | `constants/animation.ts` |
| Provider de tema | `providers/AppThemeProvider.tsx` |

**Tokens comuns:** `colors.primary`, `colors.income`, `colors.expense`, `colors.card`, `colors.border`, `colors.inkOnPrimary`, `colors.inkOnDanger`

**Swipe:** Excluir = `colors.expense` · Pagar = `colors.income` · Ação primária (categorizar) = `colors.primary`

---

## Hooks de domínio (reutilizar)

| Hook | Path | Função |
|------|------|--------|
| `useTransactionDelete` | `hooks/useTransactionDelete.ts` | Excluir transação de crédito |
| `useDeleteStatement` | `hooks/useDeleteStatement.ts` | Excluir fatura |
| `useDeletePayableInstance` | `hooks/useDeletePayableInstance.ts` | Excluir instância recorrente |
| `useUndoPayablePayment` | `hooks/useUndoPayablePayment.ts` | Desfazer pagamento |
| `usePressAnimation` | `hooks/usePressAnimation.ts` | Press scale em cards |

---

## Services (dados — não duplicar queries)

| Domínio | Path principal |
|---------|----------------|
| Contas | `services/accounts.ts` |
| Cartões | `services/creditCards.ts` |
| Faturas | `services/invoices.ts` |
| Compras cartão | `services/creditTransactions.ts` |
| Compromissos | `services/payables.ts` |
| Ciclo / orçamento | `services/salary-cycle/` |
| Transações | `services/transactions.ts` |
| Investimentos | `services/investments.ts` |
| Cache de tabs | `services/tab-data-cache.ts` + `services/tab-prefetch.ts` |
| Detalhe conta | `services/account-details.ts` |

---

## Utils (formatação e helpers)

| Util | Path |
|------|------|
| `formatCurrency`, `formatDate`, `formatDateTime` | `utils/format.ts` |
| `centsToReais`, `reaisToCents` | `utils/currency.ts` |
| `creditTransactionToCategorizeTarget` | `utils/categorization.ts` |
| `formatCompetenceLabel` | `utils/billing.ts` |
| `parseDay` | `utils/parse.ts` |
| `haptic` | `utils/haptics.ts` |

Paginação padrão: `constants/list-pagination.ts` (`LIST_PAGE_INITIAL`, `LIST_PAGE_MORE`)

---

## Checklist antes de criar arquivo novo

1. Buscar em `components/list/` — listas
2. Buscar em `components/navigation/` — headers e layout
3. Buscar `*FormSheet` ou `*Sheet` — formulários modais
4. Buscar em `hooks/` — lógica de delete/undo/focus
5. Buscar em `services/` — acesso a dados
6. Se for swipe → **obrigatório** `GroupedListSwipeRow`
7. Se for cor/espaço → **obrigatório** `constants/theme.ts`

---

## Docs relacionados

| Doc | Conteúdo |
|-----|----------|
| `docs/produto/GUIA-TELAS.md` | O que cada tela faz (produto) |
| `docs/produto/ROADMAP-V2-V3.md` | Status de features |
| `AGENTS.md` | Expo v54 — ler docs oficiais antes de código Expo |
