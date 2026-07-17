# Roadmap de Fases e Escopo do MVP — Evolui Finance

Status: rascunho para validação | Versão: 0.1

Princípio de execução: cada fase entrega algo funcional e testável antes de avançar para a próxima. Não se implementa o sistema inteiro de uma vez.

---

## 1. Fases

### Fase 0 — Descoberta e arquitetura (este pacote de documentos)
Documento de visão, arquitetura, modelo de dados inicial, matriz de permissões, regras financeiras, mapa de módulos, roadmap, riscos e premissas.
**Critério de saída**: documentos revisados e aprovados pelo time Evolui Finance.

### Fase 1 — Fundação técnica
Projeto Next.js + TypeScript + Tailwind + shadcn/ui configurado; Postgres (Supabase) + Prisma; Auth.js com login e sessão; estrutura multi-tenant (`Tenant`, `Company`, `Branch`); usuários e permissões (RBAC); auditoria básica; layout principal (menu lateral, cabeçalho, seletor de empresa/tenant); PWA configurada (manifest, service worker, instalável).
**Critério de saída**: login funcional, troca de tenant/empresa, um usuário Superadmin consegue criar um segundo tenant e um usuário dentro dele, tudo logado em auditoria.

### Fase 2 — Cadastros financeiros
Plano de contas (com clonagem do plano padrão Evolui por tenant), centros de custo, áreas jurídicas, contas bancárias, clientes, fornecedores, advogados parceiros/correspondentes, processos (ficha simplificada), contratos de honorários (cadastro, sem geração automática de parcelas ainda).
**Critério de saída**: um tenant de demonstração consegue ser cadastrado ponta a ponta manualmente pela interface.

### Fase 3 — Operação financeira
Contas a pagar e a receber completas: lançamento único, parcelamento, recorrência, rateio, baixa parcial/total, aprovação por alçada, anexos, transferência entre contas.
**Critério de saída**: um ciclo completo de lançar → aprovar → baixar (total e parcial) funciona para pagar e receber, com saldo em aberto correto.

### Fase 4 — Bancos e conciliação
Importação de OFX/CSV/Excel, conciliação manual e automática (valor/data/descrição), divisão e agrupamento de movimentos, identificação de duplicidade.
**Critério de saída**: extrato de demonstração importado concilia com os lançamentos das fases 2-3 sem duplicar saldo.

### Fase 5 — Gestão e controladoria
Fluxo de caixa (realizado/previsto, diário a anual), DRE gerencial (mensal, comparativos, por dimensão), fechamento mensal com checklist e bloqueio de período, relatórios básicos.
**Critério de saída**: DRE e fluxo de caixa do mês de demonstração batem manualmente com os lançamentos inseridos.

### Fase 6 — Planejamento orçamentário
Orçamento anual/mensal por conta/centro de custo, versões e revisões, orçado x realizado.
**Critério de saída**: orçamento de demonstração comparado ao realizado das fases anteriores, com variação calculada.

### Fase 7 — Advocacia e cobrança
Geração automática de parcelas a partir de contratos, honorários de êxito, repasses a parceiros/correspondentes, rentabilidade por processo/cliente/área, régua de cobrança e aging.
**Critério de saída**: um contrato de demonstração gera suas parcelas previstas, um recebimento dispara a provisão de repasse correta, e a inadimplência aparece por faixa de aging.

### Fase 8 — Dashboards e diagnóstico
Dashboard executivo, operacional e Evolui (multi-cliente); módulo de diagnóstico de maturidade financeira com plano de ação 30/60/90.
**Critério de saída**: dashboards refletem os dados reais dos módulos anteriores sem cálculo duplicado; um diagnóstico de demonstração gera radar e plano de ação.

### Fase 9 — Integrações e automações (fora do MVP)
APIs bancárias/Open Finance, WhatsApp, e-mail transacional para alertas, emissão de boletos e nota fiscal, integração contábil, integração com sistemas jurídicos. Nesta fase também se ativa o acesso self-service do escritório-cliente (login próprio de `OFFICE_MANAGER`/`PARTNER_DIRECTOR`/`VIEWER`), já modelado desde a Fase 1.

## 2. Escopo do MVP (briefing seção 35)

O MVP corresponde às Fases 1 a 5 completas, mais um recorte funcional das Fases 6-8 necessário para o dashboard executivo funcionar de ponta a ponta:

- Autenticação, multi-tenant, empresas, usuários e permissões.
- Plano de contas, centros de custo, contas bancárias.
- Clientes, fornecedores.
- Contas a pagar e a receber, com parcelamento, recorrência, baixas parciais/totais, transferências.
- Importação de extrato e conciliação básica.
- Fluxo de caixa e DRE gerencial.
- Dashboard executivo (recorte mínimo: cards principais + 3-4 gráficos essenciais).
- Relatórios básicos (contas a pagar, contas a receber, extrato, DRE, fluxo de caixa).
- Logs de auditoria.
- Dados de demonstração (escritório fictício Barros & Associados).

**Explicitamente fora do MVP**: contratos de honorários com geração automática de parcelas, honorários de êxito, repasses, rentabilidade por processo, cobrança/régua, orçamento, diagnóstico de maturidade, dashboard Evolui multi-cliente, qualquer integração externa. Essas entram nas Fases 6-9, na ordem acima, cada uma como um incremento entregável sobre o MVP — não como um "big bang" depois do MVP.

## 3. Definição de pronto (DoD) por módulo

Um módulo só é considerado entregue quando:
1. Regras financeiras aplicáveis (ver [04-regras-financeiras.md](04-regras-financeiras.md)) estão implementadas na camada de serviço, com teste automatizado cobrindo cada uma.
2. Toda query respeita isolamento de tenant (teste de isolamento entre tenants passa).
3. Permissões da [matriz](03-matriz-permissoes.md) aplicadas e testadas (usuário sem permissão recebe 403, não apenas UI escondida).
4. Interface funcional testada manualmente em desktop e em viewport mobile.
5. Dados de demonstração cobrem o módulo o suficiente para preencher dashboards/relatórios relacionados.
