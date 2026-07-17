# Evolui Finance — Gestão Financeira Estratégica
## Documento de Visão (Fase 0)

Status: rascunho para validação | Data: 2026-07-17 | Versão: 0.1

---

## 1. Contexto e problema

A Evolui Finance presta BPO Financeiro, Controladoria e CFO as a Service para escritórios de advocacia. Hoje essa operação depende de planilhas e ferramentas genéricas que não capturam as particularidades do negócio jurídico: honorários de êxito, repasses a correspondentes, rentabilidade por processo, contratos recorrentes com reajuste, etc.

O sistema substitui essa operação manual por uma plataforma única, usada primeiro internamente pela equipe da Evolui (multi-cliente, visão consolidada) e preparada, desde o desenho do banco de dados, para no futuro dar a cada escritório acesso direto ao próprio ambiente.

## 2. Objetivo

Centralizar em uma única plataforma: contas a pagar/receber, faturamento e honorários, contratos recorrentes, honorários de êxito, repasses, conciliação bancária, fluxo de caixa, DRE gerencial, orçamento, cobrança/inadimplência, plano de contas e centros de custo, rentabilidade por cliente/processo/área jurídica, dashboards executivos e diagnóstico de maturidade financeira.

## 3. Personas

| Persona | Papel no sistema | Principal necessidade |
|---|---|---|
| Superadministrador (Evolui) | Administra a plataforma inteira | Criar tenants, usuários, planos; visão global |
| Administrador Evolui | Gestor de carteira de clientes | Configurar ambiente financeiro, aprovar lançamentos, relatórios |
| Analista Financeiro (Evolui) | Operação do dia a dia | Lançar, dar baixa, conciliar, cobrar — por tenant |
| Gestor do Escritório (futuro acesso do cliente) | Visão gerencial do próprio escritório | DRE, fluxo de caixa, aprovar pagamentos |
| Sócio/Diretor (futuro acesso do cliente) | Visão executiva | Dashboards, indicadores, aprovação por alçada |
| Usuário de Consulta | Somente leitura | Acompanhar números sem risco de alteração |

Observação de premissa: no MVP, apenas usuários internos da Evolui operam o sistema. O modelo de dados e permissões já contemplam `Gestor`, `Sócio/Diretor` e `Consulta` como papéis do tenant-cliente, mas o convite/self-service de acesso externo é uma fase futura (Fase 9+).

## 4. Jornadas-chave

1. **Onboarding de cliente**: Superadmin/Admin Evolui cria o tenant (escritório), unidades, contas bancárias, importa plano de contas e cadastros iniciais.
2. **Operação mensal**: Analista lança contas a pagar/receber, dá baixa, importa extrato, concilia.
3. **Fechamento**: checklist de fechamento mensal, bloqueio do período, geração de DRE e fluxo de caixa do mês.
4. **Gestão**: Gestor/Sócio acompanha dashboard executivo, aprova pagamentos por alçada, analisa rentabilidade por cliente/processo.
5. **Diagnóstico**: Evolui aplica questionário de maturidade financeira a um cliente e gera plano de ação 30/60/90.

## 5. Fora de escopo (nesta fase)

- Gestão processual completa (o sistema não substitui um software jurídico; guarda só o financeiro do processo).
- Emissão de boleto/nota fiscal, Open Finance, integração bancária automática, WhatsApp/e-mail automatizado — arquitetura preparada, implementação em fases futuras (Fase 9).
- Acesso self-service do escritório-cliente (login próprio) — modelo de dados pronto, ativação em fase futura.

## 6. Como este documento se conecta aos demais

- [01-arquitetura.md](01-arquitetura.md) — stack, decisões técnicas, estratégia multi-tenant.
- [02-modelo-de-dados.md](02-modelo-de-dados.md) — entidades, relacionamentos, convenções.
- [03-matriz-permissoes.md](03-matriz-permissoes.md) — papéis x módulos x ações.
- [04-regras-financeiras.md](04-regras-financeiras.md) — regras contábeis/financeiras obrigatórias.
- [05-mapa-modulos.md](05-mapa-modulos.md) — módulos funcionais e suas dependências.
- [06-roadmap-fases.md](06-roadmap-fases.md) — fases de implementação e escopo do MVP.
- [07-riscos-premissas.md](07-riscos-premissas.md) — riscos, dependências e premissas assumidas.
