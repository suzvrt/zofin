# Guia das telas principais

Visão de **produto** — o que cada tela oferece e o que os números significam. Formato compacto para consulta rápida.

Documentação detalhada (quando existir): [`01-pagina-inicial.md`](./01-pagina-inicial.md)

Roadmap futuro (V2/V3 do reposicionamento): [`ROADMAP-V2-V3.md`](./ROADMAP-V2-V3.md)

---

## 1. Página inicial · Visão geral

**Função:** painel do dia a dia. Atualiza ao abrir a aba.

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| Pendências | Rendimentos de conta/investimento aguardando confirmação | Badge no cabeçalho; card dismissível. Confirmar **altera saldo**. |
| Ciclo salarial | **Disponível até o próximo salário** | `Salário do ciclo − gastos do ciclo − contas/faturas a vencer antes do próximo salário`. Gastos incluem cartão por competência da fatura. |
| Ritmo de gastos | Meta diária, barra e status do consumo no **ciclo** | Orçamento variável = salário − obrigações − meta de economia. Meta diária = o que resta ÷ dias do ciclo. |
| Lançamento rápido | Gasto, receita, transferência (+ QR) | Bottom sheet; ao salvar, atualiza a tela. |
| Saldo consolidado | Saldo real, gastos do mês, rendimento est., investimentos | Saldo = soma das contas. Gastos = mês **civil**. Rendimento e patrimônio investido são **projeções** — não mudam saldo sozinhos. |
| Metas do mês | Até 3 barras de progresso | Limite vs. gasto no mês **civil** (por categoria ou global). |
| Atividade recente | Últimas transações realizadas | 5 iniciais, até 15 na home; restante na aba Transações. Toque = categorizar; longo = excluir. |

**Atalhos:** Análise (gastos do mês) · Investimentos · Evolução patrimonial · Orçamento/metas · Transações · Configurações.

**Atenção:** ciclo salarial e mês civil são períodos diferentes — disponível/ritmo usam o ciclo; gastos do mês e metas usam o calendário.

---

## 2. Contas

**Função:** cadastrar contas bancárias/carteiras e ver saldo real consolidado. Atualiza ao abrir a aba.

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| Resumo | **Saldo disponível** (+ rendimento est. mensal, se houver) | Soma dos saldos de todas as contas. Rendimento = projeção das contas remuneradas (~30 dias, taxa configurada). **Não credita saldo** sozinho. |
| Lista | Uma linha por conta | Saldo atual = saldo inicial + entradas − saídas. Comum: mostra saldo inicial. Remunerada: taxa (% CDI ou fixa a.a.) e ~R$/mês estimado. |
| **+** (FAB) | Criar conta | Nome, tipo (Comum / Remunerada), saldo inicial. Remunerada exige rentabilidade (% CDI ou taxa fixa). CDI global vem da aba Investimentos. |
| Detalhe da conta | Saldo, resumo, transações recentes (até 25) | Toque na linha. **Editar** reabre o formulário na aba Contas. Remunerada: status da última confirmação de rendimento + atalho **Ver pendências**. Toque numa transação → detalhe dela. |

**Tipos de conta**

| Tipo | Uso |
|------|-----|
| **Comum** | Conta corrente, carteira digital etc. Só saldo e movimentações. |
| **Remunerada** | Poupança, CDB liquidez diária etc. Projeta rendimento; confirmação mensal vira pendência financeira (como na home). |

**Excluir conta:** só se não houver cartão vinculado. Remove a conta **e todas as transações** dela.

**Atalhos:** Detalhe da conta · Editar · Pendências (remunerada) · Transação individual.

**Atenção:** alterar saldo inicial na edição **não recalcula** transações passadas — o saldo atual reflete inicial + histórico. Rendimento é sempre projeção até confirmar.

---

## 3. Cartões

**Função:** gerenciar cartões de crédito, faturas e compras. Atualiza ao abrir a aba.

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| Lista | Card visual por cartão | Limite, barra de uso, usado/disponível, dias de fechamento e vencimento. **Usado** = soma das compras em faturas **não pagas**. **Disponível** = limite − usado. |
| **+** (FAB) | Criar cartão | Nome, bandeira (opc.), limite, conta para pagar fatura, dia de fechamento/vencimento, cor. Exige conta cadastrada. |
| Toque | Detalhe do cartão | Faturas, compras, nova compra, importar CSV. |
| Toque longo | Editar cartão | Mesmo formulário; toggle **ativo/inativo** (só na edição). |

**Detalhe do cartão**

| Seção | O que faz |
|-------|-----------|
| Faturas | Uma por **competência** (mês de fechamento). Status: Aberta → Fechada → Paga. **Pagar** debita a conta vinculada. Toque abre a fatura; longo pressionar exclui. |
| Compras e parcelas | Todas as compras do cartão. Toque = categorizar; longo = excluir. Paginação incremental. |
| **+** | Nova compra/parcelamento (cartão já fixo). |
| Importar fatura | **CSV (XP)** ou **PDF (Itaú)** — seleção de arquivo, revisão e confirmação antes de gravar. PDF: senha digitada a cada importação (não é salva). |

**Cadastro — campos que importam**

- **Fechamento / vencimento** — definem em qual fatura cada compra cai e quando ela vence (impacta ciclo salarial e contas a pagar).
- **Conta vinculada** — usada no pagamento da fatura; não é onde a compra “fica”, e sim de onde sai o débito ao pagar.

**Excluir cartão:** só se não houver faturas em aberto com lançamentos.

**Atalhos:** Detalhe do cartão · Fatura · Importar fatura (CSV/PDF) · Contas a pagar (via pagamento).

**Atenção:** compras entram nos gastos/análises pela **competência da fatura**, não pela data de pagamento. Limite usado só considera faturas ainda não pagas.

---

## 4. Transações

**Função:** extrato completo do que **já aconteceu** (conta + cartão), com busca e filtros. Atualiza ao abrir a aba.

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| Lista | Movimentações **realizadas**, agrupadas por data | Conta (data da transação) + cartão (data da compra ≤ hoje). Ordenação cronológica decrescente. Paginação: 25 + 25. |
| Filtros | Barra “Filtrar” → folha de filtros | Direção (entradas/saídas), período (7 dias, mês atual, 3/12 meses), conta, categoria (incl. sem categoria), busca por texto (≥ 2 caracteres). |
| **+** (FAB) | Nova transação | Gasto, receita ou transferência; conta ou cartão; parcelamento; atalho QR. |
| **Futuros** *(se houver)* | Lançamentos futuros | Parcelas com data futura + projeções ainda fora do extrato. Horizonte ~90 dias. |
| **Fluxo** | Fluxo projetado | Saldo real vs. projeção pessimista no horizonte (obrigações, receitas futuras, timeline). |

**Interações na lista**

| Gesto | Ação |
|-------|------|
| Toque | Categorizar (tipos elegíveis) |
| Toque longo | Excluir (com confirmação) |

**Telas relacionadas**

| Tela | Conteúdo |
|------|----------|
| **Lançamentos futuros** | Itens que ainda não entraram no extrato. Categorizar/excluir projeções manuais; parcelas futuras do cartão. |
| **Fluxo projetado** | **Dados reais:** saldo atual, disponível após compromissos no horizonte. **Projeção:** obrigações, receitas futuras, saldo pessimista ao fim do período. Listas de ocorrências + linha do tempo com saldo acumulado. **+** cria projeção manual (entrada/saída). |
| **Detalhe da transação** | Somente leitura (acesso via detalhe de conta). Edição completa ainda não disponível aqui. |

**Atalhos:** Fluxo · Futuros · Categorias (via toque) · QR (no formulário de nova transação).

**Atenção:** esta aba ≠ projeções. Futuros e Fluxo ficam separados. Filtros por categoria aplicam-se a conta e cartão; pagamento de fatura e transferências aparecem conforme tipo, mas muitos gastos de cartão entram em análises pela **competência da fatura**.

---

## 5. Investimentos

**Função:** patrimônio **fora do saldo em contas** — renda fixa e FIIs. Atualiza ao abrir a aba (inclui vencimentos automáticos pendentes).

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| Resumo | Patrimônio investido, valorização %, realizado vs. estimado, mix RF/FII | **Patrimônio** = soma dos valores atuais ativos. **Valorização** = (atual − capital aplicado) ÷ capital. **Realizado** = rendimentos já creditados; **estimado** = ganho ainda não lançado em conta. |
| CDI (cabeçalho) | Taxa CDI anual global | Informada manualmente; usada em RF atrelada ao CDI e contas remuneradas. Sem cotação externa. |
| Posições | Lista de investimentos ativos | Valor atual, retorno %, projeções por posição. Toque → detalhe. |
| **+** (FAB) | Novo investimento | **Renda fixa** ou **FII**. |

**Tipos de investimento**

| Tipo | Campos principais | Valor atual |
|------|-------------------|-------------|
| **Renda fixa** | Valor inicial, taxa (% CDI ou fixa a.a.), subtipo (CDB, caixinha…), vencimento opcional | Manual informado **ou** estimativa pela taxa desde a data de início. |
| **FII** | Ticker, quantidade, preço médio, cotação atual, dividendo mensal opcional | Quantidade × cotação. |

**Vencimento (renda fixa):** **Resgate manual** ou **Creditar na conta ao vencer** (conta destino padrão). Ao abrir a aba, vencidos com crédito automático são liquidados na conta.

**Detalhe da posição:** capital aplicado, realizado, estimado; **Ajustar valor** (RF — cria snapshot); **Editar**; histórico de snapshots. Na edição: **Resgatar** / **Vender** credita o valor atual na conta e encerra a posição.

**Atalhos:** Pendências financeiras (atualização mensal de RF) · Evolução patrimonial (home) · Contas (crédito no resgate/vencimento).

**Atenção:** patrimônio investido **não entra no saldo disponível** até resgate, vencimento automático ou confirmação de rendimento. Estimativas são locais — FIIs exigem cotação manual; RF pode usar valor manual ou projeção por taxa.

---

## 6. Contas a pagar · Pagamentos

**Função:** central de **contas recorrentes** e **faturas de cartão** — o que vence, pagar e acompanhar histórico. Sincroniza ao abrir a aba (gera competências, atualiza vencidas, fecha faturas).

| Bloco | O que mostra | Cálculo / regra principal |
|-------|--------------|---------------------------|
| **Vencidas** | Contas e faturas com vencimento passado | Status derivado da data de vencimento vs. hoje. |
| **Próximos pagamentos** | Pendentes por ordem de vencimento | 5 iniciais + expandir. Inclui contas recorrentes **e** faturas de cartão (valor = soma das compras da fatura). |
| **Pagas recentemente** | Quitadas nos últimos ~30 dias | Contas marcadas como pagas + faturas pagas no período. |
| **Templates** | Regras das contas recorrentes | Fixa ou variável; mensal, anual ou única; dia de vencimento; conta/categoria/lembrete padrão. |
| **+** (FAB) | Nova conta recorrente | Gera instâncias (competências) automaticamente conforme recorrência. |

**Duas origens de item**

| Origem | Como aparece | Ao pagar |
|--------|--------------|----------|
| **Conta recorrente** | Template → uma linha por competência (ex.: aluguel de março) | **Conta bancária:** debita e registra despesa no **dia do pagamento** (Histórico). **Cartão:** lança na fatura; saldo bancário só muda ao pagar a fatura. Antes de pagar, confirme ou ajuste o **valor desta competência** (fixa ou variável). |
| **Fatura de cartão** | Título com nome do cartão + competência | Debita a conta vinculada; valor padrão = saldo em aberto (total das compras menos pagamentos parciais). Pode pagar **parcialmente**; a fatura só fecha quando o acumulado quitou o total. Cada pagamento gera `invoice_payment` no Histórico na data do pagamento. |

**Interações**

| Gesto | Ação |
|-------|------|
| Toque | Abrir folha de pagamento/edição (valor, vencimento, forma de pagamento) |
| Deslizar → **Pagar** | Atalho para marcar como paga |
| Deslizar → **Excluir** | Só competência de conta recorrente não paga |
| Deslizar → **Desfazer** | Em itens já pagos — reverte o pagamento |

**Template — campos úteis:** valor fixo ou estimado (variável); lembrete (0/1/3/7 dias antes); ativo/inativo; categoria padrão para a despesa ao pagar.

**Atalhos:** Cartões (faturas) · Ciclo salarial (“Contas até o próximo salário”) · Fluxo projetado (obrigações no horizonte).

**Atenção:** pagar no **cartão** não sai do saldo hoje — entra na fatura. Faturas também alimentam o **disponível até o salário** (com deduplicação dos gastos já contados no ciclo). Templates inativos não geram novas competências.

---

## Glossário (comum a todas as telas)

| Termo | Significado |
|-------|-------------|
| Ciclo salarial | Do dia do salário até a véspera do próximo |
| Mês civil | Dia 1 ao último dia do mês |
| Gasto real | Despesa que entra em análises (sem transferência, pagamento de fatura etc.) |
| Projeção local | Estimativa no aparelho; não credita saldo automaticamente |
