# 💈 Jack Barber

**Aplicativo de gestão para barbearias** — PDV, controle de caixa, dashboard financeiro e relatórios executivos, 100% offline. Desenvolvido em React Native + Expo com TypeScript.

<!--
  Adicione aqui 3–4 screenshots do app lado a lado (Dashboard, PDV, Caixa, Relatório PDF).
  Exemplo:
  <p align="center">
    <img src="docs/screenshot-dashboard.png" width="200" />
    <img src="docs/screenshot-pdv.png" width="200" />
    <img src="docs/screenshot-caixa.png" width="200" />
  </p>
-->

![React Native](https://img.shields.io/badge/React%20Native-0.74-61DAFB?logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-SDK%2051-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)
![Offline First](https://img.shields.io/badge/offline--first-100%25-success)

## Sobre o projeto

Jack Barber é um sistema de gestão completo para barbearias, pensado para funcionar **inteiramente offline** — sem dependência de internet, backend ou assinatura de serviço em nuvem. Todo o dado financeiro (vendas, caixa, custos, metas) é armazenado localmente em SQLite no próprio aparelho.

O projeto nasceu como uma solução real para o dia a dia de uma barbearia: registrar vendas rapidamente no balcão, acompanhar o caixa por período, controlar custos fixos e variáveis, bater metas e gerar relatórios profissionais em PDF para análise gerencial.

## Funcionalidades

**PDV (Ponto de Venda)**
- Registro rápido de vendas por serviço, produto ou item avulso, com carrinho e múltiplas formas de pagamento (Pix, dinheiro, crédito, débito)
- Edição e exclusão de vendas já registradas, com reversão automática de estoque
- Controle de estoque com baixa automática por venda (e ajuste correto ao editar/excluir)
- Histórico de vendas com filtro por período (hoje / semana / mês)

**Gestão de caixa**
- Resumo financeiro por período com receita, despesas, lucro líquido, ticket médio e forma de pagamento predominante
- Lucro líquido calculado corretamente: desconta custos fixos, saídas avulsas **e** custo de compra (CMV) dos produtos revendidos
- Controle de custos fixos recorrentes com ciclos mensais, contas a pagar/vencidas e histórico de pagamentos
- Registro de saídas avulsas por categoria

**Dashboard e metas**
- Indicadores do dia e do mês com insights automáticos ("meta batida", "faltam R$X para bater a meta")
- Metas diárias e mensais com acompanhamento de progresso
- Mapa de calor de horários/dias mais lucrativos

**Relatórios**
- Geração de PDF executivo (KPIs, breakdown por categoria, formas de pagamento, produtividade) ou rápido (resumo de 1 página)
- Compartilhamento direto via WhatsApp ou qualquer app do sistema
- Backup e restauração completos dos dados em JSON

**Experiência do usuário**
- Microinterações em todo o app: ripple nativo, scale/fade ao toque, feedback tátil (haptics) e transições suaves — construído sobre a API `Animated` nativa do React Native, sem dependências externas de animação
- Skeleton loading, fade-in de conteúdo e estados vazios ilustrados
- Onboarding guiado para configuração inicial

## Stack técnica

| Camada | Tecnologia |
|---|---|
| Framework | React Native 0.74 + Expo SDK 51 |
| Linguagem | TypeScript (modo estrito) |
| Navegação | React Navigation 6 (native-stack + bottom-tabs) |
| Estado global | Zustand |
| Banco de dados | SQLite local (`expo-sqlite`) |
| Relatórios | Geração de PDF via `expo-print` + templates HTML |
| Notificações | `expo-notifications` (locais, agendadas) |
| Gráficos | `react-native-gifted-charts` |

## Destaques de arquitetura

- **Offline-first de verdade**: nenhuma chamada de rede, nenhuma dependência de backend — todo o app funciona 100% do banco de dados local.
- **Cálculo financeiro sem estado duplicado**: o resumo de caixa é uma função pura (`computeCashSummary`) que recebe um intervalo de datas e consulta o banco diretamente — permitindo que múltiplas telas calculem períodos diferentes simultaneamente sem conflito de estado global.
- **Correção de fuso horário**: todas as consultas por data convertem corretamente de horário local para UTC (evitando o bug comum de tratar strings de data como se já estivessem em UTC).
- **Design system próprio**: tokens centralizados de cor, tipografia, espaçamento e movimento (`theme.ts`), com um componente de toque único (`AnimatedPressable`) reaproveitado em todo o app para consistência visual e de interação.
- **Integridade transacional**: operações que afetam múltiplas tabelas (ex: registrar venda + baixar estoque) rodam dentro de transações SQLite, evitando estados inconsistentes.

## Estrutura do projeto

```
src/
├── components/     # Componentes reutilizáveis (AnimatedPressable, SummaryCard, Toast, etc.)
├── db/             # Cliente SQLite e schema do banco
├── design/         # Design tokens (cores, tipografia, espaçamento, motion)
├── navigation/     # Configuração de rotas e stacks
├── notifications/  # Agendamento de notificações locais
├── pdf/            # Templates e geração de relatórios PDF
├── screens/        # Telas, organizadas por domínio (pdv, caixa, dashboard, settings, reports...)
├── store/          # Estado global (Zustand) e tipos compartilhados
└── utils/          # Funções utilitárias (datas, moeda, uuid)
```

## Rodando o projeto

```bash
npm install
npm start
```

Escaneie o QR code com o app **Expo Go** (Android/iOS) para rodar em modo de desenvolvimento, ou gere um build de produção com [EAS Build](https://docs.expo.dev/build/introduction/).

## Autor

Desenvolvido por **Marcela Drumond** — estudante de Análise e Desenvolvimento de Sistemas, focada em backend e boas práticas de código.

[LinkedIn](https://linkedin.com/in/marcela-p-abreu) · [GitHub](https://github.com/MarcelaDrumond) · marcela.drumond22@gmail.com
