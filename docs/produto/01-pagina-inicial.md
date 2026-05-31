# Página inicial (Visão geral)

> Documentação de produto **detalhada** — o que o usuário vê e o que cada número significa.  
> Versão resumida (todas as telas em um arquivo): [`GUIA-TELAS.md`](./GUIA-TELAS.md)

---

## Para que serve

A página inicial é o **painel diário** do app. Ela responde, em uma única rolagem:

- Quanto ainda posso gastar até o próximo salário?
- Estou no ritmo certo de consumo?
- Qual é meu saldo real hoje?
- Como estão minhas metas do mês?
- O que aconteceu recentemente nas minhas finanças?

Ao abrir ou voltar para esta aba, os dados são **atualizados automaticamente** (incluindo sincronização de contas a pagar).

---

## Estrutura da tela (de cima para baixo)

```
┌─────────────────────────────────────┐
│ Visão geral          [⏱] [⚙]        │  ← cabeçalho
├─────────────────────────────────────┤
│ Card: Pendências (se houver)        │
│ Card: Ciclo salarial                │
│ Card: Ritmo de gastos               │
│ Atalhos: Gasto / Receita / Transfer │
│ Card: Saldo consolidado             │
│ Card: Metas do mês                  │
│ Lista: Atividade recente            │
└─────────────────────────────────────┘
```

---

## Cabeçalho

| Elemento | O que faz |
|----------|-----------|
| **Visão geral** | Título da tela — não é personalizado com nome do usuário. |
| **Ícone de relógio com badge** | Aparece quando existem **pendências financeiras** (rendimentos de contas/investimentos aguardando confirmação). O número indica quantas pendências existem. A cor muda conforme o tempo sem atualização: neutro (recente), destaque (30+ dias), alerta (60+ dias). Toque abre a tela de pendências. |
| **Configurações** | Abre as configurações gerais do app. |

---

## Pendências financeiras (card opcional)

**Quando aparece:** há uma ou mais atualizações de rendimento esperando confirmação do usuário.

**O que comunica:** quantas confirmações estão pendentes — por exemplo, rendimento mensal de conta remunerada ou atualização de valor de renda fixa que ainda não foi registrada no saldo.

**Ações do usuário:**

- **Revisar** — vai para a tela de pendências, onde pode confirmar ou ajustar cada item.
- **Fechar (×)** — esconde o card nesta sessão; o ícone no cabeçalho continua disponível enquanto houver pendências.

> Pendências são lembretes para manter rendimentos alinhados com a realidade. Confirmar uma pendência **altera o saldo**; projeções na home **não alteram** o saldo sozinhas.

---

## Ciclo salarial

Seção principal para quem organiza finanças **entre um salário e outro**.

### Antes de configurar

Mostra um convite: **"Configure seu ciclo salarial"**, pedindo o dia em que o usuário recebe. Toque leva às configurações do ciclo.

### Depois de configurar

**Número em destaque — Disponível até o próximo salário**

Quanto sobra, em reais, para gastar livremente até o próximo pagamento, **já descontando contas e faturas que vencem nesse intervalo**.

```
Disponível = Salário restante − Contas até o próximo salário
```

Onde:

| Métrica | Significado |
|---------|-------------|
| **Salário restante** | Valor do salário do ciclo menos os gastos já realizados no ciclo. |
| **Salário do ciclo** | Última receita registrada como salário no período; se não houver, usa a **média configurada**; se nenhuma das duas existir, aparece aviso para registrar o salário. |
| **Gastos do ciclo** | Despesas em conta + compras no cartão atribuídas ao ciclo (cartão entra pela **competência da fatura**, não só pela data do pagamento). |
| **Contas até o próximo salário** | Contas a pagar e faturas de cartão com vencimento **antes** do próximo salário e ainda não quitadas. Para faturas, o app evita contar duas vezes o que já entrou nos gastos do ciclo. |

**Metadados do ciclo:** intervalo de datas do ciclo atual e data do próximo recebimento.

**Ações:**

- Toque no card → configurações do ciclo salarial.
- Toque em **Contas até o próximo salário** → lista de vencimentos, valores e status antes do próximo pagamento.

---

## Ritmo de gastos

**Quando aparece:** ciclo salarial configurado.

**Quando não aparece:** card convidando a configurar o ciclo salarial.

Resume se o consumo do **ciclo atual** está alinhado ao que ainda pode ser gasto. Toque abre a tela detalhada de ritmo de gastos.

### O que é exibido (modo compacto na home)

| Indicador | O que significa |
|-----------|-----------------|
| **Meta diária atual** | Quanto ainda pode gastar **por dia**, dividindo o que resta do orçamento variável pelos dias que faltam no ciclo. |
| **Barras de ritmo** | Indicador visual com 4 níveis: confortável → no plano → acima do ritmo → acima do orçamento. |
| **Barra de progresso** | Percentual do orçamento variável do ciclo já consumido. |
| **Gasto no ciclo** | Total de gastos variáveis no ciclo (mesma base dos gastos do ciclo salarial). |
| **Ainda pode gastar / Acima do plano** | Diferença entre o teto de consumo e o que já foi gasto. Se negativo, mostra quanto passou do plano. |

### Como o orçamento variável do ciclo é calculado

```
Orçamento variável = Salário do ciclo − Obrigações pendentes − Meta de economia do ciclo (se definida)
```

O **"Ainda pode gastar"** usa a mesma lógica do **Disponível até o próximo salário**, menos a meta de economia reservada.

### Status de ritmo (cores)

| Status | Quando |
|--------|--------|
| Confortável | Gastando até ~85% do ritmo ideal diário |
| No plano | Entre ~85% e ~110% do ritmo ideal |
| Acima do ritmo | Acima de ~110% do ritmo ideal, mas ainda dentro do teto |
| Acima do orçamento | Gastos variáveis ultrapassaram o planejado |

---

## Lançamento rápido

Três atalhos para registrar movimentação sem sair da home:

| Botão | Abre formulário para |
|-------|----------------------|
| **Gasto** | Nova despesa (conta ou cartão, categoria, parcelamento etc.) |
| **Receita** | Nova entrada de dinheiro |
| **Transferir** | Movimentação entre contas |

O formulário abre como **folha inferior** (bottom sheet). Após salvar, a home é atualizada. Também há atalho para **escanear QR** (PIX ou NFC-e) dentro do fluxo de lançamento.

---

## Saldo total consolidado

Card central com a fotografia financeira mais ampla.

### Saldo total consolidado (hero)

**Soma dos saldos de todas as contas** (saldo inicial + entradas − saídas de cada conta).

- Valor **verde** se positivo ou zero.
- Valor **vermelho** se negativo.

> Reflete dinheiro **real já registrado**. Não inclui projeções de rendimento.

### Gastos reais no mês

Total de despesas no **mês civil atual** (do dia 1 ao último dia do mês), considerando transações que entram em análises — conta e cartão, excluindo pagamentos de fatura, transferências e movimentações de investimento.

Toque abre a tela de **Análise** (detalhamento por categoria e metas).

### Rendimento est. mensal

Soma das **projeções mensais de rendimento** de contas remuneradas configuradas (ex.: % do CDI, taxa fixa).

- Mostra **"—"** quando não há rendimento estimado.
- É **projeção local** — **não entra no saldo** até ser confirmado (inclusive via pendências financeiras).

### Patrimônio investido (condicional)

Aparece apenas se houver investimentos com valor positivo. Mostra a **soma dos valores atuais** de todos os investimentos ativos.

Toque leva à aba **Investimentos**.

### Nota de projeções

Quando há rendimento estimado ou patrimônio investido, aparece: *"Projeções locais · não alteram saldo real"*.

### Análise avançada

Atalho para **Evolução patrimonial** — gráfico de evolução do patrimônio, fluxo projetado e horizonte financeiro (tela separada, fora da home).

---

## Metas do mês

**Quando há metas definidas:** até **3 metas** com barra de progresso e percentual usado.

| Tipo de meta | O que mede |
|--------------|------------|
| **Por categoria** | Quanto já gastou na categoria vs. limite mensal definido |
| **Meta global** | Gasto total do mês vs. limite global |

**Cores da barra:** normal (ok), amarelo (≥ 85% do limite), vermelho (limite ultrapassado).

Se existirem mais de 3 metas, mostra contador **"+N metas"**.

**Quando não há metas, mas o ciclo está configurado:** convite para **"Definir metas por categoria"**.

Toque em qualquer estado do card → tela de **Orçamento / Metas**.

> Metas usam o **mês civil**, enquanto o ritmo de gastos na home usa o **ciclo salarial**. Os dois podem divergir se o dia de pagamento não coincide com o início do mês.

---

## Atividade recente

Lista cronológica das últimas movimentações financeiras **já realizadas** (conta + compras no cartão com data ≤ hoje).

### Cada linha mostra

- Descrição
- Valor (verde para entrada, vermelho para saída)
- Metadados: tipo de receita, categoria, conta, "Cartão", etc.
- Indicação visual para transações futuras ou excluídas de análises

### Interações

| Gesto | Ação |
|-------|------|
| **Toque** | Abre categorização rápida (quando aplicável ao tipo de transação) |
| **Toque longo** | Excluir transação (com confirmação) |

### Paginação na home

- Carrega **5 itens** inicialmente.
- **Mostrar mais** — carrega mais 5, até **15 itens** no total na home.
- **Ver todas em Transações** — quando há mais registros além do limite da home, leva à aba Transações com a lista completa.

**Contador** ao lado do título: total de eventos no histórico (não só os visíveis).

**Estado vazio:** *"Sem transações — Adicione contas e transações para começar."*

---

## Mapa de navegação a partir da home

| Destino | Como chegar |
|---------|-------------|
| Configurações | Ícone ⚙ no cabeçalho |
| Pendências financeiras | Badge/card de pendências |
| Ciclo salarial (config) | Card do ciclo ou card vazio de ritmo |
| Contas do ciclo | Linha "Contas até o próximo salário" |
| Ritmo de gastos (detalhe) | Card "Ritmo de gastos" |
| Análise / gastos por categoria | "Gastos reais no mês" |
| Investimentos | "Patrimônio investido" |
| Evolução patrimonial | "Análise avançada" |
| Metas / orçamento | Card "Metas do mês" |
| Transações (lista completa) | "Ver todas em Transações" |
| Lançamento rápido | Atalhos Gasto / Receita / Transferir |

---

## O que precisa estar configurado para cada bloco funcionar

| Bloco | Pré-requisito |
|-------|---------------|
| Saldo consolidado | Pelo menos uma conta com movimentações |
| Rendimento est. mensal | Conta do tipo remunerada com taxa configurada |
| Patrimônio investido | Investimentos cadastrados |
| Ciclo salarial completo | Dia de pagamento (+ salário registrado ou média) |
| Ritmo de gastos | Ciclo salarial configurado |
| Metas do mês | Metas de gasto criadas na tela de orçamento |
| Pendências | Contas remuneradas ou renda fixa sem confirmação no mês |
| Atividade recente | Qualquer transação ou compra no cartão |

---

## Glossário rápido (termos usados na home)

| Termo | Definição para o usuário |
|-------|--------------------------|
| **Ciclo salarial** | Período do dia do salário até a véspera do próximo |
| **Mês civil** | Do dia 1 ao último dia do mês calendário |
| **Gasto real** | Despesa que entra em relatórios (exclui transferências e pagamento de fatura) |
| **Projeção local** | Estimativa calculada no aparelho; não muda saldo automaticamente |
| **Obrigação pendente** | Conta ou fatura a pagar antes do próximo salário |
| **Orçamento variável** | Quanto sobrou para consumo discricionário após compromissos fixos |

---

*Última revisão com base no código da aba `index` (Visão geral).*
