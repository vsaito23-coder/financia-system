# Riscos, Dependências e Premissas — Evolui Finance

Status: rascunho para validação | Versão: 0.1

---

## 1. Premissas adotadas (requisito incompleto → premissa registrada, arquitetura pronta para ajuste)

| # | Área | Premissa adotada | Onde impacta se mudar |
|---|---|---|---|
| P1 | Acesso do cliente | No MVP só usuários internos Evolui operam o sistema; papéis `OFFICE_MANAGER`/`PARTNER_DIRECTOR`/`VIEWER` existem no RBAC mas sem convite/login self-service ativo. | Ativar convite de usuário externo é trabalho de Fase 9, não muda o modelo de dados. |
| P2 | Moeda | Sistema opera em BRL; campo `currency` existe em `Company` para não travar multi-moeda futura, mas conversão cambial não é implementada. | Módulos de fluxo de caixa/DRE precisariam de camada de conversão. |
| P3 | Fuso horário | Padrão `America/Sao_Paulo`, configurável por empresa. | Baixo impacto — já parametrizado. |
| P4 | Isolamento multi-tenant | Filtro por `tenantId` na aplicação é a defesa primária; Row Level Security do Postgres é camada adicional ativada a partir da Fase 1, não a única defesa. | Se a decisão for RLS como única fonte de verdade, aumenta a complexidade de toda query. |
| P5 | E-mail transacional | Ainda não escolhido; obrigatório antes de "esqueci minha senha" funcionar em produção. | Bloqueia parte da Fase 1 em produção (funciona em dev com log/console). |
| P6 | Domínio | Início com domínio padrão da Vercel; domínio próprio pode ser plugado a qualquer momento sem mudança de arquitetura. | Nenhum. |
| P7 | Estrutura societária no cálculo de repasse | Regra padrão paga repasse só sobre valor efetivamente recebido (`triggerOnReceiptOnly = true`); tenants com política diferente precisam configurar exceção explícita. | Ver [04-regras-financeiras.md](04-regras-financeiras.md) §4. |
| P8 | Reconhecimento de honorário de êxito | Fato gerador = recebimento efetivo (`Receipt`), não sentença/decisão. | Se a política do cliente for reconhecer no trânsito em julgado, é um novo estágio no funil de `SuccessFee.status`. |
| P9 | Regime tributário | Fora de escopo calcular impostos automaticamente; campos de tributo são lançamentos manuais/categorizados, não motor de cálculo fiscal. | Módulo de tributos é categoria no plano de contas, não engine fiscal. |
| P10 | Volumetria | Dezenas a poucas centenas de tenants no horizonte de 2-3 anos — sustenta a decisão de "single database, shared schema" em vez de banco por tenant. | Acima de ~milhares de tenants ativos, reavaliar particionamento. |

## 2. Riscos identificados

| # | Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | Vazamento de dado entre tenants por query sem filtro | Média | Crítico | Camada de repositório que recusa compilar sem `tenantId`; RLS como segunda camada; teste automatizado de isolamento obrigatório em todo módulo (ver DoD em [06-roadmap-fases.md](06-roadmap-fases.md) §3). |
| R2 | Erro de arredondamento/precisão financeira | Baixa (mitigada por design) | Alto | `Decimal` em todo campo monetário desde o schema; proibido `number`/`float` em cálculo financeiro; testes de regressão de fórmulas (seção 32 do briefing). |
| R3 | Escopo muito amplo gera pressão para "pular" fases | Alta | Alto | Roadmap fixa DoD por módulo; MVP explicitamente delimitado em [06-roadmap-fases.md](06-roadmap-fases.md) §2; qualquer pedido de funcionalidade fora do MVP é registrado como backlog de fase futura, não implementado "de passagem". |
| R4 | Confusão entre regime de caixa e competência gerando número gerencial errado | Média | Alto | Serviços de cálculo fisicamente separados por módulo (regra 1 de [04-regras-financeiras.md](04-regras-financeiras.md)); nomenclatura explícita na UI ("previsto" vs "realizado", "competência" vs "caixa"). |
| R5 | Honorário de êxito ou repasse pago/reconhecido antes da hora | Baixa (mitigada por design) | Alto | Funil de reconhecimento com estágios explícitos (seção 3 de [04-regras-financeiras.md](04-regras-financeiras.md)); nenhum indicador lê `SuccessFee` fora de `RECEIVED` como caixa. |
| R6 | Dependência de fornecedor único (Vercel/Supabase) | Baixa | Médio | Uso de Prisma (portável entre Postgres gerenciados) e padrão S3-compatible no storage — troca de provedor é viável sem reescrever o domínio. |
| R7 | Performance de agregações (DRE, fluxo de caixa) em volume alto de lançamentos | Média (cresce com o tempo) | Médio | Índices compostos por `tenantId` + data desde o desenho inicial; possibilidade futura de materializar totais mensais em tabela de resumo se a query direta ficar lenta. |
| R8 | Falta de e-mail transacional atrasa fluxo de recuperação de senha em produção | Média | Baixo | Resolver decisão de provedor antes do fim da Fase 1 (ver P5); funciona em dev sem ele. |
| R9 | Complexidade de permissões granulares gerar inconsistência entre módulos | Média | Médio | Permissão centralizada em `Permission`/`RolePermission`/`UserTenantPermissionOverride`, nunca checagem ad-hoc espalhada pelo código — todo Server Action usa o mesmo helper `requirePermission(module, action)`. |

## 3. Dependências externas a resolver antes/durante a Fase 1

1. Criar conta e projeto no Supabase (Postgres + Storage) — dev, homolog e produção.
2. Criar conta/projeto na Vercel e conectar ao repositório.
3. Decidir provedor de e-mail transacional (P5).
4. Confirmar identidade visual final (cores já definidas na seção 27 do briefing: azul-petróleo `#0B3F4B`, verde-menta `#63E6D6`, fundo claro `#F2F3F1`) e logo em alta resolução para o manifest da PWA (ícones em múltiplos tamanhos).
5. Definir política de retenção de dados/backup formal para conformidade LGPD (o documento de arquitetura assume backup diário automático do Supabase como piso mínimo).

## 4. Como premissas e riscos serão revisitados

Cada fase do roadmap termina com uma checagem: premissas relevantes àquela fase são reconfirmadas com o time Evolui Finance antes de avançar para a próxima. Mudança de premissa vira atualização deste documento, não decisão silenciosa dentro do código.
