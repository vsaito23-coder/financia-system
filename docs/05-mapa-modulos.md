# Mapa de Módulos — Evolui Finance

Status: rascunho para validação | Versão: 0.1

---

## 1. Camadas de dependência

```mermaid
flowchart TB
  subgraph L0["Camada 0 — Fundação"]
    AUTH[Autenticação e sessão]
    TENANT[Tenants / Empresas / Unidades]
    RBAC[Usuários e permissões]
    AUDIT[Auditoria]
  end

  subgraph L1["Camada 1 — Cadastros base"]
    COA[Plano de contas]
    CC[Centros de custo / áreas jurídicas]
    BANK[Contas bancárias]
    CUST[Clientes]
    SUPP[Fornecedores]
    LAWYER[Advogados parceiros / correspondentes]
  end

  subgraph L2["Camada 2 — Jurídico-financeiro"]
    PROC[Processos e rentabilidade]
    CONTRACT[Contratos de honorários]
    EXITO[Honorários de êxito]
  end

  subgraph L3["Camada 3 — Operação financeira"]
    PAY[Contas a pagar]
    REC[Contas a receber]
    REPASSE[Repasses e participações]
  end

  subgraph L4["Camada 4 — Bancário"]
    RECON[Conciliação bancária]
  end

  subgraph L5["Camada 5 — Gestão e controladoria"]
    CASH[Fluxo de caixa]
    DRE[DRE gerencial]
    BUDGET[Orçamento e forecast]
    CLOSING[Fechamento financeiro]
  end

  subgraph L6["Camada 6 — Relacionamento e decisão"]
    COLLECT[Cobrança e inadimplência]
    REPORTS[Relatórios]
    DASH[Dashboards]
    DIAG[Diagnóstico financeiro]
  end

  subgraph LX["Transversais"]
    IMPORT[Central de importação]
    ALERTS[Alertas e notificações]
  end

  L0 --> L1 --> L2 --> L3 --> L4 --> L5 --> L6
  IMPORT -.-> L1
  IMPORT -.-> L3
  IMPORT -.-> L4
  ALERTS -.-> L3
  ALERTS -.-> L4
  ALERTS -.-> L5
  CONTRACT --> REC
  EXITO --> REC
  PROC --> CONTRACT
  PROC --> EXITO
  REC --> REPASSE
  PAY --> RECON
  REC --> RECON
  RECON --> CASH
  PAY --> CASH
  REC --> CASH
  PAY --> DRE
  REC --> DRE
  CASH --> CLOSING
  DRE --> CLOSING
  DRE --> BUDGET
  REC --> COLLECT
  DRE --> REPORTS
  CASH --> REPORTS
  DRE --> DASH
  CASH --> DASH
  DIAG -.-> DASH
```

## 2. Descrição por módulo

| Módulo | Propósito | Depende de | Fase de entrega |
|---|---|---|---|
| Autenticação e sessão | Login, sessão, recuperação de senha | — | Fase 1 |
| Tenants / Empresas / Unidades | Estrutura organizacional multi-tenant | Autenticação | Fase 1 |
| Usuários e permissões | RBAC granular, `UserTenant` | Tenants | Fase 1 |
| Auditoria | Log imutável de ações críticas | Autenticação | Fase 1 |
| Plano de contas | Estrutura hierárquica de contas gerenciais | Tenants | Fase 2 |
| Centros de custo / áreas jurídicas | Dimensões de análise gerencial | Tenants | Fase 2 |
| Contas bancárias | Cadastro de contas, caixa, cartão, aplicação | Tenants | Fase 2 |
| Clientes / Fornecedores / Advogados | Cadastros de terceiros | Tenants | Fase 2 |
| Processos e rentabilidade | Ficha financeira do processo | Clientes, áreas jurídicas | Fase 2/7 |
| Contratos de honorários | Geração de previsão financeira | Clientes, processos, plano de contas | Fase 2/7 |
| Honorários de êxito | Controle de receita potencial x realizada | Processos, contratos | Fase 7 |
| Contas a pagar | Lançamento, aprovação, baixa | Fornecedores, plano de contas, centros de custo | Fase 3 |
| Contas a receber | Lançamento, faturamento, baixa | Clientes, contratos, plano de contas | Fase 3 |
| Repasses e participações | Cálculo e provisão de repasse | Contas a receber, advogados/parceiros | Fase 7 |
| Conciliação bancária | Importação e casamento de extrato | Contas bancárias, contas a pagar/receber | Fase 4 |
| Fluxo de caixa | Visão de caixa realizado/projetado | Pagar, receber, conciliação | Fase 5 |
| DRE gerencial | Resultado por competência | Pagar, receber | Fase 5 |
| Orçamento e forecast | Planejamento e orçado x realizado | DRE, plano de contas | Fase 6 |
| Fechamento financeiro | Checklist e bloqueio de período | Fluxo de caixa, DRE, conciliação | Fase 5 |
| Cobrança e inadimplência | Régua de cobrança, aging | Contas a receber | Fase 7 |
| Relatórios | Extração e exportação | Todos os módulos operacionais | Fase 5+ |
| Dashboards | Executivo, operacional, Evolui | DRE, fluxo de caixa, cobrança | Fase 8 |
| Diagnóstico financeiro | Questionário de maturidade | Independente (pode rodar sem dados operacionais) | Fase 8 |
| Central de importação | Upload/mapeamento/validação em massa | Cadastros, pagar/receber, extratos | Transversal, entregue por etapas |
| Alertas e notificações | Motor de eventos internos | Pagar, receber, conciliação, caixa, fechamento | Fase 9 (alertas internos podem antecipar para Fase 5) |

## 3. Regra de dependência de código

Um módulo em `modules/X` só pode importar de `modules/Y` através da camada `services` de `Y` (nunca de `repository` ou `domain` de outro módulo diretamente) — evita acoplamento por acesso direto a dados de outro domínio e mantém o grafo de dependência acima verdadeiro no código, não só no papel.
