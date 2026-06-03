# Roadmap V2 e V3 — Ferramenta de decisão por ciclo

Documento de referência para trabalho **futuro**, extraído do plano de reposicionamento (*Decision-Support Repositioning*).

**Legenda de status**

| Símbolo | Significado |
|---------|-------------|
| ✅ **Feito** | Entregue o suficiente para uso real; refinamentos podem existir. |
| 🟡 **Parcial** | Motor ou tela existe, mas falta UX, integração ou critérios de “pronto” do plano. |
| ⬜ **Pendente** | Não implementado (ou só mencionado em comentários/plano). |

**Última revisão de status:** maio/2026 (código em `main` / working tree do reposicionamento).

Este arquivo **não** substitui o [GUIA-TELAS.md](./GUIA-TELAS.md). O guia de telas foi alinhado ao MVP reposicionado; [`01-pagina-inicial.md`](./01-pagina-inicial.md) ainda descreve a home antiga.

---

## MVP — “Trust the number” (referência)

Escopo inicial do reposicionamento. Status agregado para contexto.

| Item | Status | Notas |
|------|--------|-------|
| Plano como hub (hero disponível, meta diária, ritmo) | ✅ | `app/(tabs)/index.tsx`, `PlanHeroSection`, `DailyAllowanceStrip` |
| 4 abas + ação rápida central na tab bar | ✅ | Plano, Compromissos, Carteira, Mais; `TabQuickEntry` |
| Carteira = contas + cartões | ✅ | `app/(tabs)/wallet.tsx` |
| Ciclo salarial + mês calendário | ✅ | `resolveSalaryCycle`, `resolveCalendarCycle` |
| Metas/limites no período do ciclo ativo | ✅ | `getActiveGoalPeriod` em `goal-progress.ts` |
| Hub “Planejar ciclo” (links unificados) | 🟡 | `app/cycle-plan.tsx` — menu de links, **não** wizard |
| Compromissos unificados (ciclo + demais) | ✅ | Bloco “Neste ciclo” em `bills.tsx` |
| Histórico fora das abas | ✅ | `app/history.tsx` na stack raiz |
| Demover patrimônio/atividade na home | ✅ | Link “Ver histórico”; saldo colapsado |
| Documentação produto alinhada ao MVP | 🟡 | `GUIA-TELAS.md` atualizado (mai/2026); `01-pagina-inicial.md` ainda desatualizado |

---

## Contexto do produto

**Pergunta central:** *Quanto posso gastar com tranquilidade até o fim do meu ciclo?*

**Princípios que V2/V3 devem reforçar:**

- Um único **período ativo** (ciclo) nos números hero — evitar competir mês civil vs ciclo na mesma tela.
- **Planejar, depois registrar** — captura alimenta o plano; histórico e patrimônio ficam secundários.
- **“Seguro” = planejado** — disponível já desconta obrigações e reserva de poupança; não é saldo bancário.
- Ativos (contas, cartões, investimentos) são **contexto**, não o foco da abertura do app.

---

## V2 — “Forecast and learn” (prever e aprender)

Objetivo: o usuário entende **como o ciclo vai fechar** e **como costuma gastar**, sem virar app de gráficos.

### Funcionalidades planejadas

| Status | Item | Descrição | O que existe hoje | O que falta |
|--------|------|-----------|-------------------|-------------|
| 🟡 | **Ciclo personalizado** | Início e fim definidos pelo usuário. | Tipo `custom` em `cycle-settings.tsx`; `resolveCustomCycle`; persistência em `financial-settings.ts`. | Stepper “Planejar ciclo”; copy/receita para renda irregular; validação em produção com metas/limites. |
| 🟡 | **Previsão de fim de ciclo** | Ritmo atual → sobra/déficit no envelope variável. | `getCycleForecast`; teaser no card de orçamento diário (Plano); tela `cycle-forecast.tsx`. | Pipeline explícito de **obrigações futuras** na projeção; edge cases (ciclo recém-iniciado); copy “se mantiver ritmo” mais visível. |
| 🟡 | **Previsão de metas de poupança** | Reserva **no caminho** ou **em risco**. | `onTrackForSavings` / `projectedSavings` em `forecast.ts`; linha na tela de previsão; nudge `savings_at_risk` no Plano. | Destaque consistente no Plano quando meta > 0; jornada de **fim de ciclo** (CTA carry surplus). |
| 🟡 | **Comportamento histórico** | Insights leves (média, dia de pico, categorias). | `getCycleHistoricalInsights` (3 ciclos, mediana/dia, pico por weekday); bloco em `cycle-forecast.tsx`. | Padrões **por categoria**; qualidade mínima de categorização; insights na home ou ritmo (não só tela secundária). |
| ⬜ | **Suavização de gasto variável** | Sugerir teto/ritmo com base em ciclos anteriores. | — | Serviço + opt-in na configuração; nunca sobrescrever manual sem consentimento. |
| 🟡 | **Onboarding + revisão de início de ciclo** | Wizard + notificação dias 1–2. | Hub `cycle-plan`; nudge `cycle_start` (`plan-nudges.ts`); setup card no hero se ciclo não configurado. | **Wizard** passo a passo; notificação push/local “revisar ciclo”; hero parcial se abandono no meio. |
| 🟡 | **Histórico alinhado ao ciclo** | Filtro por ciclo; badge de impacto no plano. | Preset `active_cycle` na **Análise**; componentes `TransactionsFilterBar` / `TransactionsFilterSheet` (não ligados ao Histórico). | Integrar filtros em `history.tsx`; preset ciclo ativo; badge “impacta o plano” / “não entra em gastos”; persistência de filtros. |

### Itens do plano original (wireframes / ritmo)

| Status | Item | Notas |
|--------|------|-------|
| ⬜ | **Gasto por semana** na tela de ritmo/previsão | `spending-pace.tsx` não tem bloco semanal. |
| 🟡 | **Personalizado** no stepper “Planejar ciclo” | Disponível em **Configuração do ciclo**, não como fluxo guiado. |
| ✅ | **Fluxo projetado** em **Mais → Ferramentas** | `more.tsx`: Fluxo projetado, Histórico patrimonial; fora do Plano. |

### Riscos a tratar na V2

- Insights históricos com categorização ruim → lixo de coaching; exigir qualidade mínima ou copy de “dados insuficientes”.
- Falsa precisão na projeção → sempre mostrar hipótese (“se mantiver este ritmo”) e link para composição do disponível.
- Renda irregular → ciclo custom + faixa de receita (pode estender V2 se persona for freelancer).

### Referência técnica

| Área | Caminho |
|------|---------|
| Motor de ciclo | `services/financial-cycle/` |
| Previsão | `services/financial-cycle/forecast.ts` |
| Histórico (insights) | `services/financial-cycle/historical-insights.ts` |
| Telas | `app/cycle-forecast.tsx`, `app/cycle-settings.tsx` |
| Filtros (prontos, não no Histórico) | `components/transactions/TransactionsFilter*.tsx`, `services/financial/transaction-list-filters.ts` |

---

## V3 — “Coach, not ledger” (coach, não extrato)

Objetivo: ajudar a **decidir** (adiar, cortar, reequilibrar), não competir com banco ou planilha.

### Funcionalidades planejadas

| Status | Item | Descrição | O que existe hoje | O que falta |
|--------|------|-----------|-------------------|-------------|
| 🟡 | **Modo cenário** | Simular despesa extra ou adiamento de obrigação. | `evaluateSpendingScenario`; tela `cycle-scenario.tsx` (Mais → Simular cenário); valores + mensagem baseline vs cenário. | UX mais rica (slider, obrigação real da lista); impacto na **poupança** visível; integração opcional no Plano. |
| 🟡 | **Sugestões inteligentes** | Ex.: reduzir limite X pelo ciclo anterior. | `plan-nudges.ts` + `PlanNudgeBanner` (estouro, ritmo, poupança, fim de ciclo, início). | Sugestões **por categoria/limite** com histórico; dismiss/snooze; limite 1/dia de fato. |
| ⬜ | **Múltiplas rendas** | Salário + freelance etc. no ciclo. | Uma receita média / última receita no ciclo. | Modelo multi-fonte; soma no hero; etiquetas. |
| ⬜ | **Casa compartilhada / household** | Orçamento familiar. | — | Validar produto; modelo de dados + permissões. |
| 🟡 | **Import bancário (opcional)** | Open finance / CSV subordinado ao plano. | Import **CSV de fatura** (`app/card/import-csv.tsx`, `imports/statement-import/`). | Open finance; import de **conta corrente**; fluxo “sugestão → confirma” alinhado ao plano. |
| ✅ | **Bolso de ferramentas avançadas** | Fluxo, patrimônio, etc. em Mais. | `more.tsx`: Histórico, Análise, Patrimônio, Fluxo, Evolução patrimonial, Simular cenário, Configurações. | Microcopy “não afeta disponível” onde faltar; import CSV no menu se desejado. |

### Nudges e notificações (V3 no plano)

| Status | Item | Notas |
|--------|------|-------|
| 🟡 | **1 nudge na home** | `getPrimaryPlanNudge()` — um alerta por prioridade; sem cap diário nem dismiss. |
| 🟡 | **Gatilhos** (início, ritmo >80%, fim em 2d) | Regras em `plan-nudges.ts` (`over_budget`, `pace_high`, `cycle_end_soon`, `cycle_start`, `savings_at_risk`); **sem push**. |
| ⬜ | **Notificações push** de ciclo | `notification-services/` existe para lembretes de contas; **não** há notificação de revisão de ciclo ou fim de ciclo. |
| 🟡 | **Tom “ajustar plano”** | `PlanNudgeBanner` com severidade visual (crítico/atenção/info). |

### Jornadas que V3 deve suportar melhor

| Status | Jornada | Notas |
|--------|---------|-------|
| 🟡 | **Choque no meio do ciclo** | Compromissos + sync recalculam hero; falta destaque/educação na previsão. |
| ⬜ | **Fim de ciclo** | Notificação → previsão vs poupança → CTA próximo ciclo / carry surplus. |

### Referência técnica

| Área | Caminho |
|------|---------|
| Cenário | `services/financial-cycle/scenario.ts`, `app/cycle-scenario.tsx` |
| Nudges | `services/plan-nudges.ts`, `components/plan/PlanNudgeBanner.tsx` |
| Import extrato (cartão) | `imports/statement-import/`, `app/card/import-csv.tsx` |

---

## O que ficou de fora (explícito)

| Status | Item | Notas |
|--------|------|-------|
| ✅ | Patrimônio **fora** do hero do Plano | Link via Mais / saldo colapsado |
| ✅ | Feed longo de atividade na home | Atalho para Histórico |
| 🟡 | Hero de **gastos do mês civil** no Plano | Removido do Plano; Análise ainda pode usar outros presets |
| ✅ | Copy *disponível planejado* vs saldo bancário | Breakdown sheet + copy Carteira |

---

## Ordem sugerida quando retomar

Prioridade revisada com base no que ainda está **⬜** ou **🟡**:

1. **V2:** Histórico por ciclo + filtros + badge de impacto (`history.tsx` + componentes já existentes).
2. **V2:** Onboarding wizard unificado (substituir/complementar hub `cycle-plan`).
3. **V2:** Refinar previsão (obrigações na projeção, poupança no Plano, gasto por semana).
4. **V2:** Insights históricos por categoria + suavização de teto (opt-in).
5. **V3:** Notificações de ciclo + jornada fim de ciclo (carry surplus).
6. **V3:** Cenários e nudges mais profundos (limites por categoria, dismiss).
7. **V3:** Múltiplas rendas → household (só após validação).

---

## Branding — rename para Zofin

**Fase 1 (feito):** `package.json` name `zofin`, prefixo de backup `zofin-backup-*`, User-Agent HTTP, [`constants/branding.ts`](../../constants/branding.ts). Sem mudança em tabs, `finance.db`, slug/package em `app.json`.

**Fase 2 (código feito):** `app.json` (`name`/`slug` `zofin`, `scheme` `zofin`, `com.suzvrt.zofin`), copy lock/biometria via [`constants/branding.ts`](../../constants/branding.ts).

**Fase 2 — manual (você):**

| Item | Ação |
|------|------|
| Assets | Substituir PNGs em `assets/images/` (mesmos nomes de arquivo) |
| Expo / EAS | Alinhar slug `zofin` no [expo.dev](https://expo.dev); validar `projectId` |
| Build nativo | `npx expo prebuild --clean` ou `eas build` após assets |
| APK antigo | Desinstalar app com `com.suzvrt.financeapp` antes do novo package |
| Pasta do repo | opcional (`finance-app` → `zofin`) |

**Nunca sem migração:** renomear `finance.db` em [`database/index.ts`](../../database/index.ts).

---

## Origem

Plano: *Decision-Support Repositioning* (reposicionamento dashboard → decisão por ciclo).  
Seções originais: **§10 Prioritized roadmap** (V2 / V3) e wireframes **§13**.

Atualizar a coluna **Status** deste arquivo quando itens forem entregues ou o escopo mudar.
