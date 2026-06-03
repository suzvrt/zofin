# Guia das telas — Zofin

Visão de **produto**: o que cada tela oferece e o que os números significam. Formato compacto para consulta rápida.

- Roadmap e status de features: [`ROADMAP-V2-V3.md`](./ROADMAP-V2-V3.md)
- A home antiga (“Visão geral”) está descrita em [`01-pagina-inicial.md`](./01-pagina-inicial.md) — **desatualizado** até revisão futura; use este guia.

---

## Mapa de navegação

| Onde | Rotas / telas |
|------|----------------|
| **Abas** (barra inferior) | **Plano** · **Compromissos** · **(+)** lançamento rápido · **Carteira** · **Mais** |
| **Tab oculta** | **Patrimônio** (`/(tabs)/investments`) — abre pelo menu Mais |
| **Stack** (empilhadas sobre as abas) | Histórico, Gastos, Fluxo, Planejar ciclo, detalhes de conta/cartão/investimento, ferramentas, configurações |
| **Overlays** (não são rotas) | Onboarding na primeira abertura · Bloqueio por PIN/biometria |

```text
[Plano] [Compromissos]  (+)  [Carteira] [Mais]
                              │
                    Histórico · Gastos · Patrimônio · …
```

**Dado local:** não há login em nuvem; backup/restauração em Configurações.

---

## 1. Plano (aba)

**Função:** responder *quanto posso gastar com tranquilidade até o fim do ciclo?* Atualiza ao abrir a aba (inclui sync de compromissos).

| Bloco | O que mostra | Regra principal |
|-------|--------------|-----------------|
| Cabeçalho | Dias restantes no ciclo; ícone de pendências; atalho configurações | Pendências = rendimentos aguardando confirmação (conta remunerada / RF). Badge com cor por tempo sem atualizar. |
| Card pendências | Resumo quando há itens | Toque → **Pendências financeiras**. |
| Nudge | Alerta contextual (ritmo alto, fim de ciclo…) | Toque → Ritmo, Previsão ou Planejar ciclo conforme o tipo. |
| Hero | **Disponível para gastar** no ciclo | Receita do ciclo − obrigações (contas + faturas no período) − reserva de poupança do ciclo. Toque no valor → folha com breakdown. Sem ciclo configurado → convite a configurar. |
| Faixa diária | Meta de gasto por dia / previsão | Orçamento variável do ciclo ÷ dias restantes. Atalhos para **Ritmo de gastos** e **Previsão do ciclo**. |
| Obrigações | Próximas contas/faturas até o fim do ciclo | Mesma lógica que alimenta o disponível. Toque → **Compromissos** (com foco no item). |
| Planejar ciclo | Poupança reservada e quantidade de limites | Atalho para hub **Planejar ciclo**. |
| Saldo colapsado | Soma dos saldos em **contas** | Saldo **real** (não é o disponível do Plano). Toque → **Carteira**. |
| Rodapé | Ver histórico e ferramentas | → **Histórico** (menu Mais equivalente). |

**Entrada rápida:** botão **(+)** na tab bar abre o sheet de gasto, receita ou transferência (conta, cartão, parcelas, QR).

**Atalhos:** Planejar ciclo · Ritmo · Previsão · Compromissos · Carteira · Histórico · Pendências · Configurações.

**Atenção:** *disponível para gastar* (Plano) ≠ *saldo em contas* (Carteira). Limites de gasto no Plano referem-se ao **ciclo ativo**, não ao mês civil.

---

## 2. Compromissos (aba)

**Função:** pagar e acompanhar **contas recorrentes** e **faturas de cartão**. Sincroniza ao abrir (gera competências, atualiza vencidas, fecha faturas).

| Bloco | O que mostra | Regra principal |
|-------|--------------|-----------------|
| **Neste ciclo** | Obrigações com vencimento antes do próximo marco do ciclo salarial | Separado da lista geral; evita duplicar o bloco do Plano. |
| **Vencidas** | Itens com vencimento passado | Status pela data vs. hoje. |
| **Próximos pagamentos** | Pendentes por vencimento | 5 iniciais + expandir. Contas recorrentes e faturas. |
| **Pagas recentemente** | Quitadas nos últimos ~30 dias | Fora do bloco “neste ciclo”. |
| **Templates** | Regras das contas recorrentes | Fixa/variável; mensal, anual ou única; lembrete; ativo/inativo. |
| **FAB** | Nova conta recorrente | Gera competências automaticamente. |

**Duas origens de item**

| Origem | Ao pagar |
|--------|----------|
| **Conta recorrente** | **Conta:** debita e registra despesa no dia (aparece no Histórico). **Cartão:** lança na fatura; saldo bancário muda só ao pagar a fatura. Ajuste o valor da competência se for variável. |
| **Fatura de cartão** | Debita conta vinculada; valor padrão = saldo em aberto. Pagamento **parcial** permitido; fatura fecha quando o total foi quitado. |

**Interações**

| Gesto | Ação |
|-------|------|
| Toque | Folha de pagamento/edição |
| Deslizar → Pagar | Atalho para quitar |
| Deslizar → Excluir | Só competência de recorrente não paga |
| Deslizar → Desfazer | Reverte pagamento recente |

**Atalhos:** Carteira (cartões) · Plano (obrigações do ciclo) · Fluxo projetado.

**Atenção:** pagar no cartão não reduz saldo hoje. Faturas entram no **disponível do Plano** com deduplicação de gastos já contados no ciclo. Templates inativos não geram novas competências.

---

## 3. Carteira (aba)

**Função:** cadastrar **contas** e **cartões** e ver saldo real consolidado. Atualiza ao abrir a aba.

| Bloco | O que mostra | Regra principal |
|-------|--------------|-----------------|
| Resumo | Total em contas; crédito usado / limite (se houver cartões) | Saldo = soma das contas. Uso do cartão = compras em faturas **não pagas**. |
| Segmentos | **Contas** \| **Cartões** | Alterna lista e formulário de criação. |
| Lista contas | Nome, tipo, saldo atual | Comum ou Remunerada. Toque → detalhe da conta. |
| Lista cartões | Nome, usado/limite, barra de uso | Toque → detalhe do cartão. |

### Contas (detalhe)

| Bloco | Regra |
|-------|--------|
| Saldo e movimentações recentes (até 25) | Saldo = inicial + entradas − saídas |
| Editar | Reabre formulário; alterar saldo inicial **não recalcula** o passado |
| Remunerada | Projeção de rendimento; confirmação mensal → pendência financeira |
| Excluir | Só sem cartão vinculado; remove conta e transações dela |

**Tipos:** **Comum** (corrente, carteira…) · **Remunerada** (poupança, CDB liquidez…) com taxa % CDI ou fixa; CDI global em Patrimônio.

### Cartões (detalhe)

| Seção | O que faz |
|-------|-----------|
| Faturas | Por **competência** (mês de fechamento). Aberta → Fechada → Paga. Pagar debita conta vinculada. |
| Compras e parcelas | Toque = categorizar; longo = excluir. Paginação incremental. |
| Nova compra | Sheet no próprio cartão. |
| Importar fatura | **CSV (XP)** ou **PDF (Itaú)** → revisão → confirmar. Senha do PDF não é salva. |

**Cadastro cartão:** fechamento/vencimento definem competência e impacto no ciclo; conta vinculada só para **pagar** a fatura.

**Excluir cartão:** só sem faturas em aberto com lançamentos.

**Atenção:** compras entram em análises pela **competência da fatura**, não pela data de pagamento.

---

## 4. Mais — histórico, análise e ferramentas

Menu da aba **Mais** e telas empilhadas na stack.

### Histórico (`/history`)

Extrato do que **já aconteceu** (conta + cartão), com filtros. Atualiza ao focar a tela.

| Bloco | Regra |
|-------|--------|
| Atalhos | **Lançamentos futuros** (se houver itens) · **Fluxo projetado** |
| Período | Presets (ex.: 7 dias, mês atual, 3/12 meses) |
| Filtrar | Direção, conta, categoria, busca (≥ 2 caracteres) |
| Lista | Agrupada por data; paginação incremental; teto com aviso para refinar filtros |
| **FAB** | Nova transação (gasto, receita, transferência, cartão, QR) |

| Gesto | Ação |
|-------|------|
| Toque | Categorizar (tipos elegíveis) |
| Toque longo | Excluir |

**Detalhe da transação** (`/transaction/[id]`): somente leitura (via detalhe de conta). Edição completa ainda não disponível aqui.

### Lançamentos futuros

Parcelas com data futura + projeções manuais (~90 dias). Categorizar/excluir projeções; parcelas futuras do cartão.

### Fluxo projetado

Saldo real, compromissos no horizonte, projeção pessimista, timeline com saldo acumulado. **+** cria projeção manual (entrada/saída).

### Gastos — análise por categoria (`/analytics`)

Título da stack: **Gastos**. Padrão: período **Ciclo ativo** (também 7 dias, mês atual, 3/12 meses).

| Bloco | Regra |
|-------|--------|
| Total no período | Soma de **gastos reais** no intervalo |
| Gráfico / ranking | Por categoria |
| Metas | Barras de limite vs. gasto no **período selecionado** (ciclo ativo usa o ciclo financeiro configurado) |

### Patrimônio (`/(tabs)/investments`)

Investimentos **fora do saldo em contas**. Atualiza ao abrir (inclui vencimentos automáticos pendentes).

| Bloco | Regra |
|-------|--------|
| Resumo | Patrimônio, valorização %, realizado vs. estimado |
| CDI | Taxa anual manual (cabeçalho); usada em RF e contas remuneradas |
| Posições | RF ou FII; toque → detalhe |
| **FAB** | Novo investimento |

**RF:** valor manual ou estimativa por taxa; vencimento com resgate manual ou crédito automático na conta.

**FII:** quantidade × cotação (manual).

**Detalhe:** ajustar valor (RF), editar, resgatar/vender (credita conta e encerra).

**Atenção:** patrimônio não entra no disponível do Plano até resgate, vencimento ou confirmação de rendimento.

### Ferramentas (menu Mais)

| Tela | Função |
|------|--------|
| Histórico patrimonial | Gráfico de evolução do patrimônio |
| Simular cenário | Impacto de despesa extra no ciclo |
| Simular compra | À vista vs. parcelado (com rendimento) |
| Configurações | Aparência, bloqueio, backup/restauração, notificações |

### Sobre (menu Mais)

| Tela | Função |
|------|--------|
| **Sobre o app** | Apoio por Pix (chave copiável), autor, texto do produto, versão |

**QR Code:** no sheet de nova transação ou fluxo Escanear → Revisar lançamento (NFC-e).

---

## 5. Planejar o ciclo (hub e filhas)

**Hub** (`/cycle-plan`): resumo do ciclo e links.

| Link | Tela | Conteúdo |
|------|------|----------|
| Ciclo e receita | `/cycle-settings` | Tipo: salarial, mês calendário ou personalizado; receita; datas |
| Ritmo e teto variável | `/spending-pace` | Consumo no ciclo, termômetro, meta diária dinâmica, reserva de poupança do ciclo |
| Poupança e limites | `/budget` | Meta de poupança do ciclo; limites por categoria ou global no período ativo |
| Obrigações do ciclo | `/(tabs)/bills` | Mesma aba Compromissos |

**Previsão do ciclo** (`/cycle-forecast`): projeção de fechamento do ciclo (atalho desde Plano e nudges).

**Ritmo de gastos** — regra herdada do ciclo salarial:

- Orçamento variável ≈ receita do ciclo − obrigações fixas − meta de poupança do ciclo.
- Meta diária ≈ o que resta ÷ dias restantes.

---

## 6. Pendências, segurança e primeira abertura

### Pendências financeiras (`/financial-pending`)

Rendimentos de contas remuneradas e atualizações de RF aguardando confirmação. Confirmar **altera saldo**.

### Onboarding

Slides na primeira abertura (até concluir ou pular). Não bloqueia após conclusão.

### Bloqueio do app

PIN e/ou biometria; escudo de privacidade ao voltar do background. Configurável em **Configurações**. Independente de conta na nuvem.

---

## Glossário

| Termo | Significado |
|-------|-------------|
| Ciclo financeiro | Período ativo do Plano: salarial (dia do pagamento → véspera do próximo), mês calendário ou personalizado |
| Ciclo ativo (análise) | Intervalo usado em Gastos e limites quando o preset “Ciclo ativo” está selecionado |
| Mês civil | Dia 1 ao último dia do mês |
| Disponível para gastar | Valor do hero do Plano — já desconta obrigações e poupança reservada do ciclo |
| Saldo em contas | Soma real das contas na Carteira |
| Gasto real | Despesa que entra em análises (sem transferência, pagamento de fatura etc.) |
| Competência (fatura) | Mês de fechamento em que a compra entra na fatura |
| Projeção local | Estimativa no aparelho; não credita saldo automaticamente |
