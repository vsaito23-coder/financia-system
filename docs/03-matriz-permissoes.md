# Matriz de Permissões — Evolui Finance

Status: rascunho para validação | Versão: 0.1

---

## 1. Modelo de permissão

Permissão = **módulo** × **ação**. A tabela abaixo define o padrão de cada papel (`RoleName`); dentro de um tenant, um administrador pode conceder/revogar permissões pontuais por usuário via `UserTenantPermissionOverride` (ver [02-modelo-de-dados.md](02-modelo-de-dados.md) §2), sem alterar o papel base.

**Legenda de ações**: `V` Visualizar · `C` Criar · `E` Editar · `D` Excluir (soft delete) · `A` Aprovar · `X` Exportar · `I` Importar · `S` Baixar/Liquidar · `R` Reabrir lançamento/período · `VS` Visualizar valores confidenciais (dados bancários, honorários de êxito não realizados, remuneração). Célula vazia = sem acesso ao módulo.

**Papéis**: `SUPERADMIN` (Superadministrador) · `EVOLUI_ADMIN` (Administrador Evolui) · `EVOLUI_ANALYST` (Analista Financeiro) · `OFFICE_MANAGER` (Gestor do Escritório) · `PARTNER_DIRECTOR` (Sócio/Diretor) · `VIEWER` (Usuário de Consulta).

Premissa: `OFFICE_MANAGER`, `PARTNER_DIRECTOR` e `VIEWER` já existem no modelo de permissões desde o MVP, mesmo sem login self-service ativo (ver [07-riscos-premissas.md](07-riscos-premissas.md)), para que a ativação futura do acesso do escritório-cliente não exija remodelar RBAC.

## 2. Matriz por módulo

| Módulo | SUPERADMIN | EVOLUI_ADMIN | EVOLUI_ANALYST | OFFICE_MANAGER | PARTNER_DIRECTOR | VIEWER |
|---|---|---|---|---|---|---|
| Plataforma: tenants, planos | V,C,E,D | — | — | — | — | — |
| Usuários e permissões (do próprio tenant) | V,C,E,D | V,C,E | — | V (só a própria unidade) | — | — |
| Empresas, unidades, filiais | V,C,E,D | V,C,E | V | V | V | V |
| Plano de contas | V,C,E,D,X,I | V,C,E,X,I | V,X | V | V | V |
| Centros de custo / áreas jurídicas | V,C,E,D | V,C,E | V | V | V | V |
| Contas bancárias | V,C,E,D,VS | V,C,E,VS | V,VS | V,VS | V,VS | V |
| Clientes, fornecedores, advogados/parceiros | V,C,E,D,X,I | V,C,E,X,I | V,C,E,X,I | V,X | V | V |
| Contas a pagar | V,C,E,D,A,X,I,S,R | V,C,E,A,X,I,S,R | V,C,E,X,I,S | V,A | V,A (só alçada própria) | V |
| Contas a receber | V,C,E,D,A,X,I,S,R | V,C,E,A,X,I,S,R | V,C,E,X,I,S | V | V | V |
| Contratos de honorários | V,C,E,D,X | V,C,E,X | V,C,E,X | V | V | V |
| Processos e rentabilidade | V,C,E,D,X | V,C,E,X | V,C,E,X | V | V | V |
| Honorários de êxito | V,C,E,D,X,VS | V,C,E,X,VS | V,C,E,X | V,VS | V,VS | V (sem VS) |
| Repasses | V,C,E,D,A,X | V,C,E,A,X | V,C,E,X | V | V | — |
| Conciliação bancária | V,C,E,D,I | V,C,E,I | V,C,E,I | V | V | V |
| Fluxo de caixa | V,X | V,X | V,X | V,X | V,X | V |
| DRE gerencial | V,X | V,X | V,X | V,X | V,X | V |
| Orçamento e forecast | V,C,E,D,A,X | V,C,E,A,X | V,C,E,X | V,A | V,A | V |
| Cobrança e inadimplência | V,C,E,D,X | V,C,E,X | V,C,E,X | V | V | V |
| Fechamento financeiro | V,A,R | V,A,R | V,C,E | V | V | V |
| Relatórios | V,X | V,X | V,X | V,X | V,X | V,X |
| Central de importação | V,C,I | V,C,I | V,C,I | — | — | — |
| Dashboards executivo/operacional | V | V | V | V | V | V |
| Dashboard Evolui (multi-cliente) | V | V (carteira própria) | V (carteira própria) | — | — | — |
| Diagnóstico financeiro | V,C,E,D,X | V,C,E,X | V,C,E | V | V | — |
| Log de auditoria | V,X | V,X (tenant próprio) | V (tenant próprio) | — | — | — |

## 3. Regras de composição relevantes para o back-end

1. **Alçada de aprovação** (`Partner.approvalLimit`): mesmo com ação `A` concedida, a Server Action de aprovação de `Payable`/`Budget` recusa a operação se `amount > approvalLimit` do aprovador — isso é regra de negócio, não apenas de RBAC, e mora em `modules/payables/domain`, nunca só na UI.
2. **`VIEW_SENSITIVE` é aditiva, nunca implícita**: um papel com `V` mas sem `VS` recebe os dados com campos sensíveis mascarados na resposta do server (não apenas escondidos no CSS) — dado sensível nunca trafega para um client sem a permissão.
3. **Reabertura (`R`)** sempre exige `justification` preenchida e gera `AuditLog`; nenhum papel tem `R` como ação "livre" — mesmo `SUPERADMIN`.
4. **`canViewAllTenants`** (visão consolidada Evolui) é um flag separado da matriz acima — controla se as queries agregam todos os tenants ou só os vinculados ao usuário em `UserTenant`; por padrão só `SUPERADMIN` e `EVOLUI_ADMIN` o recebem, e mesmo assim precisa ser concedido explicitamente por tenant/carteira.
5. **Isolamento por unidade** (`UserTenant.allowedBranchIds`): quando preenchido, filtra adicionalmente os módulos operacionais (contas a pagar/receber, fluxo de caixa) às unidades permitidas, além do filtro de tenant.
