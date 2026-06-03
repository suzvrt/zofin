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
| Cores na UI | `useTheme().colors` ou `useThemedStyles` — não hardcodar hex; **não** `import { colors }` estático |
| Espaçamento, radius, font | `constants/theme.ts` |
| Bottom sheet de formulário | `AppBottomSheet` + conteúdo em `View` com `padding: spacing.lg` (ver abaixo) + `FormField` + `FormInput` + `Button` |
| Confirmação / alerta | `useConfirmDialog()` — não `Alert.alert`; ver ícones abaixo |
| Feedback tátil em listas | `haptic` de `utils/haptics.ts` |
| Filtro com carga SQLite pesada | Atualizar estado do chip **antes** da query — `runOptimisticFilterReload` ou `useOptimisticSelection` |
| Container de tela (stack) | `ScreenContainer` + `useGlassScreen()` |
| Abas principais | 4 abas + FAB central — ver Navegação |

### NÃO criar

- Novo componente de swipe com `Swipeable` direto na tela
- Nova tab oculta só para abrir form (ex.: `accounts`, `cards`)
- Botão de header sem inset (`Pressable` cru no `headerRight`)
- Lista com estilos próprios de linha quando `GroupedListRow` serve
- Segundo FAB flutuante fora da tab bar
- Filtros de transação fora de `TransactionPeriodFilter` / `TransactionFiltersSheet`
- `import { colors }` de `constants/theme.ts` em componentes com tema claro/escuro (snapshot só do tema escuro padrão)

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
| Timing focus vs fade | `TAB_FOCUS_REFRESH_DELAY_MS` em `tab-transition.ts` + `useTabScreenFocus` | Dados frescos (refresh SQLite) chegam após o fade; snapshot em cache reaplica no focus imediato |

Ao customizar `sceneStyleInterpolator`, **opacidade em `progress` ±1 deve ser 0** — valores altos (ex.: 0,95) fazem a aba intermediária aparecer ao pular índices (Plano → Carteira).

### Stack (fora das tabs)

| Rota | Arquivo | Notas |
|------|---------|-------|
| `/history` | `app/history.tsx` | Histórico — período padrão 7d, filtros SQL, cap 500 |
| `/account/[id]` | `app/account/[id].tsx` | Detalhe conta |
| `/card/[id]` | `app/card/[id].tsx` | Detalhe cartão |
| `/card/invoice/[id]` | `app/card/invoice/[id].tsx` | Detalhe fatura |
| `/card/import-statement` | `app/card/import-statement.tsx` | Importar CSV ou PDF |
| `/card/import-review` | `app/card/import-review.tsx` | Revisar antes de gravar |
| `/transaction/[id]` | `app/transaction/[id].tsx` | Detalhe transação |
| `/cycle-settings` | `app/cycle-settings.tsx` | Config ciclo |
| `/cycle-plan` | `app/cycle-plan.tsx` | Planejar ciclo |
| `/budget` | `app/budget.tsx` | Poupança e limites |
| `/financial-pending` | `app/financial-pending.tsx` | Pendências |
| `/about` | `app/about.tsx` | Sobre — Pix, autor, versão (entrada: aba Mais) |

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

**Menu (aba Mais):** subtítulo em **uma linha** (`numberOfLines={1}` + `menuSubtitle.height` fixo) para todas as linhas terem a mesma altura. Textos longos devem caber em uma linha ou ser encurtados na tela.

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

**Histórico / lista por dia (um card por dia):**

```
FlatList item = date-group (buildTransactionListRows)
  └─ TransactionDateGroupSection
       ├─ TransactionDateSeparator
       └─ GroupedListCard
            └─ GroupedListSwipeRow × N
                 └─ FinancialActivityRow (layout="grouped")
```

Não usar `buildTransactionListWithDateSections` em telas com card agrupado — ela achata data + transação em itens separados (um card por linha).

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
| `useTabScreenFocus` | `hooks/useTabScreenFocus.ts` | `onFocusSync` + refresh (opcional `deferRefreshMs`) + skeleton |
| `runOptimisticFilterReload` / `useListFilterReload` / `useOptimisticSelection` | `hooks/useOptimisticSelection.ts` | Chips antes da query; `useListFilterReload` liga `isReloading` ao skeleton |
| `useGlassScreen` | `hooks/useGlassScreen.ts` | Scroll/list + backdrop glass |

Constantes de layout: `constants/tab-screen-layout.ts`

---

## Sheets e formulários

| Componente | Path | Quando usar |
|------------|------|-------------|
| `AppBottomSheet` | `components/AppBottomSheet.tsx` | Qualquer sheet modal |
| `PdfPasswordSheet` | `components/statement-import/PdfPasswordSheet.tsx` | Senha de PDF Itaú na importação |
| `NewTransactionSheet` | `components/NewTransactionSheet.tsx` | Lançamento (gasto/receita/transferência) |
| `CategorizeTransactionSheet` | `components/CategorizeTransactionSheet.tsx` | Categorizar transação |
| `AccountFormSheet` | `components/accounts/AccountFormSheet.tsx` | Criar/editar conta |
| `CreditCardFormSheet` | `components/cards/CreditCardFormSheet.tsx` | Criar/editar cartão |
| `RedeemInvestmentSheet` | `components/investments/RedeemInvestmentSheet.tsx` | Resgate investimento |

**Conteúdo dentro de `AppBottomSheet`:** o sheet só fornece handle + fundo; **não** aplica padding horizontal. Envolva filhos em um `View` com estilo `sheetContent`:

```tsx
<View style={{ padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md }}>
  <Text style={sheetTitle}>Título</Text>
  {/* FormField, Button, etc. */}
</View>
```

Referência: `NewFutureTransactionSheet`, `CreditCardFormSheet`, `PdfPasswordSheet`.

### Diálogos (`AppConfirmDialog` + `useConfirmDialog`)

**Não usar** `Alert.alert` do React Native. Confirmações e feedback modal passam pelo provider global.

| Peça | Path | Função |
|------|------|--------|
| UI do modal | `components/AppConfirmDialog.tsx` | Modal centralizado, ícone, título, mensagem, 1 ou 2 botões |
| Provider + API | `providers/ConfirmDialogProvider.tsx` | `confirm()` e `alert()`; montado em `app/_layout.tsx` |
| Hook | `useConfirmDialog()` | Consumir em telas, sheets e hooks de domínio |

#### API

```tsx
const { confirm, alert } = useConfirmDialog();

// Confirmação (Cancelar + ação)
confirm({
  title: string,
  message: string,
  confirmLabel?: string,   // padrão: 'Confirmar'
  cancelLabel?: string,    // padrão: 'Cancelar'
  icon?: ConfirmDialogIcon,
  destructive?: boolean,   // botão principal = variant danger (vermelho)
  onConfirm: () => void,
});

// Alerta (só OK)
alert({
  title: string,
  message: string,
  variant: 'success' | 'error' | 'info',
  confirmLabel?: string,   // padrão: 'OK'
  onDismiss?: () => void,
});
```

#### Ícones (`ConfirmDialogIcon`)

| `icon` | Material icon | Cor de ênfase | Quando usar |
|--------|---------------|---------------|-------------|
| `danger` | `delete-outline` | `colors.expense` | **Exclusão** de dado |
| `import` | `upload-file` | `colors.primary` | Confirmar importação de fatura / gravar lote |
| `info` | `info-outline` | `colors.primary` | Confirmação neutra (pagar, resgatar, aviso de formato) |
| `success` | `check-circle-outline` | `colors.income` | Só via `alert({ variant: 'success' })` |
| `error` | `error-outline` | `colors.expense` | Só via `alert({ variant: 'error' })` |

**Regra de padrão no provider** (se `icon` omitido):

- `confirm`: `danger` quando `destructive: true`, senão `info`
- `alert`: derivado de `variant`

**`destructive` controla só o botão principal** (`Button` variant `danger` vs `primary`), não o ícone — salvo quando `icon` não é passado (aí `destructive: true` puxa `danger` = lixeira). Para ação arriscada **sem** exclusão, use `destructive: true` **e** `icon: 'info'` (ou aviso explícito), ou `destructive: false` + `icon: 'info'`.

```tsx
// Importação de fatura (revisão) — correto
confirm({
  title: 'Confirmar importação',
  icon: 'import',
  destructive: false,
  confirmLabel: 'Importar',
  onConfirm: () => { /* ... */ },
});

// Exclusão — correto (ícone omitido = danger)
confirm({
  title: 'Excluir fatura',
  confirmLabel: 'Excluir',
  destructive: true,
  onConfirm: () => { /* ... */ },
});
```

#### Inventário — `confirm()` (por intenção)

| Intenção | Onde | `destructive` | `icon` explícito |
|----------|------|-----------------|------------------|
| Excluir transação (conta / econômica / crédito) | `hooks/useTransactionDelete.ts` | sim | — (`danger`) |
| Excluir fatura | `hooks/useDeleteStatement.ts` | sim | — |
| Excluir instância de compromisso | `hooks/useDeletePayableInstance.ts` | sim | — |
| Excluir conta | `components/accounts/AccountFormSheet.tsx` | sim | — |
| Excluir cartão | `components/cards/CreditCardFormSheet.tsx` | sim | — |
| Excluir investimento | `app/(tabs)/investments.tsx` | sim | — |
| Excluir template recorrente | `app/(tabs)/bills.tsx` | sim | — |
| Excluir limite de gasto | `app/budget.tsx` | sim | — |
| Pagar fatura | `app/card/[id].tsx`, `app/card/invoice/[id].tsx` | não | — (`info`) |
| Confirmar importação (revisão) | `app/card/import-review.tsx` | não | `import` |
| Aviso formato CSV (XP) | `app/card/import-statement.tsx` | não | — (`info`) |
| Resgatar / vender investimento | `components/investments/RedeemInvestmentSheet.tsx` | não | — (`info`) |
| Restaurar backup (substitui dados) | `app/settings.tsx` | sim | `info` (botão vermelho, sem lixeira) |
| Desfazer pagamento | `hooks/useUndoPayablePayment.ts` | sim | — (**lixeira** — não é exclusão) |
| Desativar ritmo de gastos | `app/budget.tsx` | sim | — (**lixeira** — não é exclusão) |
| Remover projeção futura | `app/cashflow.tsx`, `app/upcoming-transactions.tsx` | sim | — (**lixeira** — remoção, não delete de entidade) |
| Remover configuração de ciclo | `app/cycle-settings.tsx` | sim | — (**lixeira** — não é exclusão) |

#### Inventário — `alert()` (telas / sheets)

Feedback de erro, sucesso ou info após operações. Principais consumidores:

| Área | Arquivos |
|------|----------|
| Configurações / backup | `app/settings.tsx` |
| Compromissos | `app/(tabs)/bills.tsx` |
| Orçamento | `app/budget.tsx` |
| Ciclo | `app/cycle-settings.tsx` |
| Importação fatura | `app/card/import-review.tsx` |
| Cartão / fatura | `app/card/[id].tsx`, `app/card/invoice/[id].tsx` |
| Lançamentos | `components/NewTransactionSheet.tsx`, `QuickTransactionSheet.tsx`, `NewFutureTransactionSheet.tsx` |
| Investimentos | `app/(tabs)/investments.tsx`, `app/investment/[id].tsx`, `RedeemInvestmentSheet.tsx` |
| QR / pendências / ritmo | `app/qr-scan-review.tsx`, `app/financial-pending.tsx`, `app/spending-pace.tsx` |
| Hooks delete / undo | `useTransactionDelete`, `useDeleteStatement`, `useDeletePayableInstance`, `useUndoPayablePayment` |

#### Modais que **não** são `useConfirmDialog`

| Componente | Path | Uso |
|------------|------|-----|
| `AppLockSetupModal` | `components/app-lock/AppLockSetupModal.tsx` | Configurar PIN / biometria |
| `AppLockDisableModal` | `components/app-lock/AppLockDisableModal.tsx` | Desativar bloqueio |
| `AppLockGate` | `components/app-lock/AppLockGate.tsx` | Tela de desbloqueio |
| `AppBottomSheet` | `components/AppBottomSheet.tsx` | Formulários e fluxos (não é diálogo de confirmação) |

#### Auditoria — “diálogo de exclusão” reutilizado

Problema: `destructive: true` sem `icon` força **`delete-outline` + botão vermelho**, mesmo quando a ação não apaga registro (importação, pagar, desfazer, desativar).

| Caso | Situação atual | Recomendação |
|------|----------------|--------------|
| Importação fatura (`import-review`) | `icon: 'import'`, `destructive: false` | OK |
| Formato CSV (`import-statement`) | `destructive` omitido → `info` | OK |
| Restaurar backup | `icon: 'info'` + `destructive: true` | OK |
| Desfazer pagamento | `destructive: true` → lixeira | `destructive: false` ou `icon: 'info'`; label “Desfazer” |
| Desativar ritmo / remover ciclo / remover projeção | `destructive: true` → lixeira | `destructive: false` + `info`, ou `warning` dedicado |
| Pagar fatura / resgatar investimento | `destructive` omitido | OK (`info`) |

Ao adicionar `confirm()`, decidir **ícone pela intenção** (excluir vs importar vs neutro), não copiar bloco de exclusão só pelo hábito.

### Form primitives

| Componente | Path |
|------------|------|
| `FormField` | `components/form/FormField.tsx` |
| `FormInput` | `components/form/FormInput.tsx` |
| `DateField` | `components/form/DateField.tsx` |
| `CurrencyInput` | `components/CurrencyInput.tsx` |
| `formStyles` | `components/form/form-styles.ts` |
| `useFormValidation` | `hooks/useFormValidation.ts` |

### Chips de opção em linha horizontal

| Recurso | Path | Quando usar |
|---------|------|-------------|
| Padrão inline (sem degradê) | `NewTransactionSheet.tsx`, `QuickTransactionSheet.tsx` | `ScrollView` horizontal + `Pressable` chip ativo/inativo |
| **`HorizontalOptionChips`** | `components/form/HorizontalOptionChips.tsx` | Lista rolável horizontal + degradê nas bordas; opções de formulário (referência, regras %). Ver `docs/produto/PLANO-SIMULADOR-COMPRA-V2.md` §12.1 |

**Não criar** um quarto padrão de chip só na tela — extrair para `HorizontalOptionChips` quando implementar o simulador (referência, filtros curtos, preferência de desconto %).

**Estrutura recomendada:**

```tsx
<FormField label="Investimento de referência" hint="…">
  <HorizontalOptionChips
    options={[{ key: 'cdb100', label: 'CDB 100% CDI' }, …]}
    selectedKey={…}
    onSelect={…}
    edgeFadeColor={colors.card} // fundo do SurfaceCard pai
  />
</FormField>
```

**Degradê:** `LinearGradient` (`expo-linear-gradient`) absoluto à esquerda/direita, `pointerEvents="none"`, mesma cor do fundo do container. Indicador de scroll desligado.

**Formulários em duas colunas:** labels de alturas diferentes quebram alinhamento (ex. “Parcelas” vs. “Juros do parcelamento (% a.m.)” no simulador). Preferir label curto + `hint`, ou variant de `FormField` com altura mínima de label em `row` — ver plano §12.2.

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

## Splash / inicialização

| Peça | Path | Função |
|------|------|--------|
| Splash nativa | `app.json` → plugin `expo-splash-screen` | Fundo `#0F1115` (= `colors.background`) + `splash-icon.png` (`imageWidth: 180`). **Dark-only**: `backgroundColor` e `dark.backgroundColor` iguais |
| Controle da splash | `app/_layout.tsx` (escopo de módulo) | `preventAutoHideAsync()` + `setOptions({ fade, duration })` (`fade` só iOS) |
| Overlay animado | `components/splash/AnimatedSplash.tsx` | Espelha a splash nativa, esconde a nativa por baixo e anima a saída (Reanimated + `expo-image`). Montado **fora** de `RootLayoutBody` |
| Sinal de "pronto" | `services/app-bootstrap.ts` | `markAppReady()` / `subscribeAppReady()`. Quem resolve o boot (ex.: `AppLockProvider`) chama `markAppReady()`; a splash assina e só então sai |
| Tokens de animação | `constants/animation.ts` → `SPLASH` | Durações/escala do "respiro" + fade |

**Regras:**
- Cor, ícone e `width` do overlay **devem bater** com `app.json` (senão "pulo"/flash no `hideAsync`). Constante `ICON_WIDTH` no componente espelha `imageWidth`.
- **Não** chamar `SplashScreen.hideAsync()` em providers — quem controla é o `AnimatedSplash`.
- Mudança em `app.json` exige **rebuild nativo**; validar splash só em **release build** (Expo Go mostra só o ícone desde o SDK 52).
- Plano completo: `docs/PLANO-SPLASH-SCREEN.md`.

---

## Domínio Plano (`components/plan/`)

| Componente | Função |
|------------|--------|
| `PlanHeroSection` | Hero disponível |
| `DailyAllowanceStrip` | Orçamento diário + projeção |
| `PlanNudgeBanner` | Nudges por severidade |
| `FinancialPendingBanner` | Aviso compacto de pendências (1 linha + dismiss) |
| `HomeAlertSlot` | Entrada/saída animada de alertas na home |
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

## Importação de fatura (`components/statement-import/` + fluxo)

| Peça | Path | Função |
|------|------|--------|
| Entrada no cartão | `app/card/[id].tsx` | Botões CSV (XP) e PDF (Itaú) |
| Seleção de arquivo | `app/card/import-statement.tsx` | `DocumentPicker` + senha PDF |
| Senha PDF | `components/statement-import/PdfPasswordSheet.tsx` | `AppBottomSheet` + `FormInput` seguro |
| Extração PDF | `components/pdf-extract/PdfTextExtractWebView.tsx` | WebView oculta + pdf.js (CDN); não usar `pdfjs-dist` no Hermes |
| Revisão | `app/card/import-review.tsx` | Lista editável antes de gravar |
| Configurações da revisão | `components/statement-import/ImportReviewSettings.tsx` | Competência, vencimento, total, “fatura paga” |
| Linha da revisão | `components/statement-import/ImportReviewRow.tsx` | Edição + badge por `entryKind` |
| Parser / pipeline | `imports/statement-parsers/itau/`, `imports/statement-import/` | Texto → `ReviewImportItem` → SQLite |

**Rotas:** `/card/import-statement?cardId=&bank=&format=` · `/card/import-review?cardId=` · `/card/import-csv` redireciona para `import-statement`.

**Metadados na revisão:** `StatementImportSession.parseMetadata` (Itaú) traz `totalLancamentosAtuais` (só para banner de cobertura), `suggestedCompetence`. **Total exibido na tela** = `computeImportPreviewInvoiceTotal(items)` — soma ao vivo (valor da **parcela** quando parcelado), inclui duplicatas, exclui pagamentos e itens removidos.

**Lista na revisão:** `GroupedListSection` + `ListSectionHeader` + `GroupedListCard` + `ImportReviewRow` (`GroupedListItem` / `GroupedListRow`); `paddingHorizontal: spacing.md` no scroll (como `history.tsx`).

**Pagamentos:** `imports/statement-import/payment-detection.ts` · CSV XP marca `entryKind: 'payment'` quando a descrição indica pagamento de fatura.

**Bloqueio do app:** ao abrir seletor de arquivos o SO manda o app para background. Use `pushLockSuspend()` do `useAppLock()` durante todo o fluxo (picker → senha → leitura PDF), como em `import-statement.tsx` — não basta `runSuspended` só no picker.

**PDF no Android:** texto extraído pode vir “colado” em poucas linhas; o parser normaliza e faz varredura no blob. Requer internet na leitura (scripts pdf.js via CDN).

---

## Tema e estilo

| Recurso | Path |
|---------|------|
| Tokens (factory, accents, glass) | `constants/theme.ts` |
| Hook de cores na UI | `hooks/useTheme.ts` |
| Estilos derivados do tema | `utils/themed-styles.ts` (`useThemedStyles`) |
| Provider de tema | `providers/AppThemeProvider.tsx` |
| Estilos de listas agrupadas | `providers/GroupedListStylesProvider.tsx` + `useGroupedListStyles()` |
| Formulários | `hooks/useFormStyles.ts` |
| Cores de cartão | `getCardColors(theme)` em `constants/cardColors.ts` |
| Glass | `theme.glass` / `getGlassVariants(theme)` |
| Tema navegação | `buildAppNavigationTheme(colors, scheme)` |
| Aparência em Configurações | `components/settings/AppearanceSettingsCard.tsx` |
| Animações | `constants/animation.ts` (inclui `SPLASH`) |
| Splash / inicialização | ver seção “Splash / inicialização” |

**Preferências (SQLite `financial_settings`):** `app_appearance` (`light` \| `dark` \| `system`) · `app_accent` (`teal` \| `blue` \| `amber` \| `violet` \| `rose`) · `glass_ui_enabled`. Tela **Aparência** em Configurações: modo, 5 swatches de acento e toggle Glassmorphism (`AppearanceSettingsCard`). Padrão: escuro + turquesa (visual legado).

**Regras:**

| Situação | Ação |
|----------|------|
| Cor em componente / `StyleSheet` | `const { colors } = useTheme()` + `useThemedStyles(createStyles)` |
| Espaçamento, radius, font | Pode importar estático de `constants/theme.ts` |
| Lista agrupada | `useGroupedListStyles()` — não importar `groupedListStyles` estático |
| Campo de formulário | `useFormStyles()` ou `FormField` / `FormInput` |
| Hex novo | Só em `constants/theme.ts` (accents / superfícies) |

**Tokens comuns:** `colors.text`, `colors.textMuted`, `colors.primary` (botões/FAB), `colors.primaryEmphasis` (títulos/valores de destaque em **card** — no claro é mais escuro que `primary`; no escuro = `primary`), `colors.income`, `colors.expense`, `colors.card`, `colors.border`, `colors.inkOnPrimary`, `colors.inkOnDanger`

**Tema claro — contraste em cards:** superfícies em `LIGHT_SURFACES` (`text` `#1A1D23` em `card` branco). Para ênfase do acento **como texto** (ex. “Custo real”, badge “Melhor”, barras vencedoras), usar `primaryEmphasis`, não `primary` (turquesa clara `#0EFFEE` falha WCAG em fundo branco). Botões continuam com `backgroundColor: colors.primary`.

**Swipe:** Excluir = `colors.expense` · Pagar = `colors.income` · Ação primária (categorizar) = `colors.primary`

**Switch (ex. Configurações):** `trackColor={{ false: colors.border, true: colors.primaryMuted }}` · `thumbColor={on ? colors.primary : colors.textSubtle}`

---

## Hooks de domínio (reutilizar)

| Hook | Path | Função |
|------|------|--------|
| `useTransactionDelete` | `hooks/useTransactionDelete.ts` | Excluir transação de crédito |
| `useDeleteStatement` | `hooks/useDeleteStatement.ts` | Excluir fatura |
| `useDeletePayableInstance` | `hooks/useDeletePayableInstance.ts` | Excluir instância recorrente |
| `useUndoPayablePayment` | `hooks/useUndoPayablePayment.ts` | Desfazer pagamento |
| `usePressAnimation` | `hooks/usePressAnimation.ts` | Press scale em cards |
| `useAppLock` | `hooks/useAppLock.ts` | `pushLockSuspend`, `runSuspended` (backup/importação) |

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
| `formatCompetenceLabel`, `getStatementDueDateForCompetence` | `utils/billing.ts` |
| `parseDay` | `utils/parse.ts` |
| `haptic` | `utils/haptics.ts` |
| `buildTransactionsListQuery` | `utils/transactions-list-query.ts` |
| Cap / período histórico | `constants/list-pagination.ts` |

---

## Histórico — filtros e lista (`components/transactions/`)

| Componente | Path | Quando usar |
|------------|------|-------------|
| `TransactionPeriodFilter` | `TransactionPeriodFilter.tsx` | Chips de período no Histórico |
| `TransactionListReloadIndicator` | `TransactionListReloadFeedback.tsx` | Spinner + texto abaixo da barra de filtros aplicados durante reload |
| `TransactionFiltersSheet` | `TransactionFiltersSheet.tsx` | Sheet: direção, conta, categoria, busca |
| `TransactionDateGroupSection` | `TransactionDateGroupSection.tsx` | Bloco de um dia: separador + `GroupedListCard` + swipe |

**Dados:** `buildTransactionListRows` em `utils/transaction-list-sections.ts` — um item `date-group` por dia na `FlatList`.

### Filtros com highlight imediato (optimistic UI)

Chips e resumo do filtro devem refletir a escolha **antes** de `getRealizedEconomicTransactions` terminar. Se a query roda no mesmo tick do toque, o highlight parece travado.

| Recurso | Path | Quando usar |
|---------|------|-------------|
| `runOptimisticFilterReload` | `hooks/useOptimisticSelection.ts` | Vários campos (período + direção + filtros): `applyCriteria()` síncrono + `loadData()` em `startTransition` |
| `useListFilterReload` | `hooks/useOptimisticSelection.ts` | Igual ao anterior + `isReloading` para skeleton/`TransactionListReloadIndicator` |
| `useOptimisticSelection` | `hooks/useOptimisticSelection.ts` | Um único valor controlado (`display` + `select(next, apply)`) quando o estado commitado só muda após o load |

**Padrão (Histórico):** `useListFilterReload` + `runReload(applyCriteria, loadData)`; chips e barra de filtro no header real; corpo da lista com `TabListSkeletonRow` enquanto `isReloading`; `TransactionListReloadIndicator` abaixo da barra de filtros aplicados.

**Referência:** `app/history.tsx` · compras (`setPeriodPreset` antes de `loadPurchases`) em `app/card/[id].tsx` · regras em `docs/PERFORMANCE-CATALOG.md`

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
| `docs/PERFORMANCE-CATALOG.md` | Regras de performance (SQLite, listas, cache) |
| `docs/produto/GUIA-TELAS.md` | O que cada tela faz (produto) |
| `docs/produto/PLANO-SIMULADOR-COMPRA-V2.md` | Simulador de compra V2 (desconto à vista, híbrido, UI §12) |
| `docs/produto/ROADMAP-V2-V3.md` | Status de features |
| `AGENTS.md` | Expo v54 — ler docs oficiais antes de código Expo |
