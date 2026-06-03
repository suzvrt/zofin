# Zofin

App de finanças pessoais para celular (Expo / React Native). Os dados ficam no aparelho — não precisa de conta na nuvem para usar.

A pergunta que o app tenta responder bem é: **quanto posso gastar com tranquilidade até o fim do meu ciclo?** O resto (contas, cartões, compromissos, investimentos, histórico) orbita em torno disso.

## O que você encontra aqui

- **Plano** — disponível para gastar no ciclo, ritmo diário e obrigações à frente
- **Compromissos** — contas recorrentes e faturas de cartão
- **Carteira** — contas bancárias e cartões de crédito no mesmo lugar
- **Histórico e ferramentas** — extrato, análise por categoria, patrimônio, simuladores
- **Entrada rápida** — botão central na barra para lançar gasto, receita ou transferência

## Rodar no seu ambiente

```bash
npm install
npx expo start
```

Use um development build ou emulador conforme o fluxo que você já usa no Expo. O repositório chama-se `finance-app`; o produto no dispositivo é **zofin**.

## Documentação

- [Guia das telas](docs/produto/GUIA-TELAS.md) — o que cada tela faz e o que os números significam (produto)
- [Catálogo de UI](docs/UI-CATALOG.md) — componentes e padrões para quem desenvolve telas
- [AGENTS.md](AGENTS.md) — convenções para assistentes de código neste repo

Stack: Expo 54, Expo Router, SQLite local.
