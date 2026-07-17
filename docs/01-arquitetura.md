# Arquitetura — Evolui Finance

Status: rascunho para validação | Versão: 0.1

---

## 1. Decisões técnicas (confirmadas com o time Evolui Finance)

| Decisão | Escolha | Justificativa |
|---|---|---|
| Forma de entrega | PWA responsiva (Next.js) | Instalável pelo navegador em desktop e mobile ("Adicionar à tela inicial"/"Instalar app"), um único código-base, sem app store. Arquitetura mantida pronta para empacotar como app nativo (Capacitor/Expo) numa fase futura, se necessário. |
| Autenticação | Auth.js (NextAuth) self-hosted | RBAC e isolamento multi-tenant modelados 100% no schema Prisma/Postgres — controle total sobre dados de identidade (relevante para LGPD) e sobre a regra "um usuário Evolui acessa N tenants", que não mapeia bem para o modelo padrão de organizações de provedores de auth gerenciados. |
| Banco de dados | PostgreSQL gerenciado via Supabase | Postgres com Decimal nativo (sem imprecisão de ponto flutuante), Row Level Security disponível como camada extra de defesa no futuro. |
| Storage de arquivos | Supabase Storage (S3-compatible) | Mesma conta do banco, reduz peças móveis operacionais; compatível com S3 caso seja necessário migrar depois. |
| Hospedagem da aplicação | Vercel | Deploy nativo para Next.js, preview deployments por PR, edge network. |
| ORM | Prisma | Tipagem forte ponta a ponta, migrations versionadas, mapeamento explícito de `Decimal` para colunas monetárias. |

## 2. Stack completa

**Front-end**: Next.js (App Router) · React · TypeScript estrito · Tailwind CSS · shadcn/ui · React Hook Form · Zod · Recharts · TanStack Table · TanStack Query.

**Back-end**: Next.js Server Actions + Route Handlers (API) · Node.js · TypeScript · serviços organizados por domínio · validação Zod duplicada no back-end (nunca confiar só no front).

**Autenticação/Segurança**: Auth.js (Credentials + suporte a provedores OAuth futuros) · RBAC granular por módulo/ação · isolamento por `tenantId` reforçado em toda query do back-end · logs de auditoria · criptografia de dados sensíveis em repouso (campos como dados bancários) · políticas alinhadas à LGPD.

**Infraestrutura**: Vercel (app) · Supabase Postgres (dados) · Supabase Storage (documentos/anexos) · variáveis de ambiente por ambiente · três ambientes (dev/homolog/prod) · Docker Compose para Postgres local em desenvolvimento (evita depender de acesso à nuvem no dia a dia).

## 3. Estilo de arquitetura da aplicação

Modular por domínio dentro de um único app Next.js (evita a complexidade operacional de microsserviços num MVP, mas evita também o "arquivo gigante" proibido pelas diretrizes do projeto):

```
src/
  app/                      # rotas (App Router) — camada de apresentação
    (auth)/                 # login, recuperação de senha
    (app)/[tenant]/...      # área autenticada, roteada por tenant
    api/                    # route handlers (webhooks, exportações, importação)
  modules/                  # um diretório por domínio de negócio
    payables/
      domain/               # regras de negócio puras (sem I/O)
      services/             # orquestração, chama repository + domain
      repository/           # acesso a dados (Prisma), sempre filtrado por tenantId
      actions/               # Server Actions (validação Zod + chamada ao service)
      components/           # UI do módulo
    receivables/
    contracts/
    legal-processes/
    bank-reconciliation/
    cash-flow/
    dre/
    budget/
    collections/
    repasses/
    closing/
    diagnostics/
    ...
  shared/
    ui/                     # design system compartilhado (shadcn customizado)
    auth/                   # sessão, permissões, guards
    money/                  # tipo Money, formatação BRL, arredondamento
    audit/                  # helper de log de auditoria
    tenant/                 # contexto de tenant ativo, guards de isolamento
  prisma/
    schema.prisma
    seed/
```

Regras arquiteturais obrigatórias (ligadas à seção 31 do briefing):
- Regra financeira nunca vive em componente visual — sempre em `domain/` ou `services/`.
- Nenhuma query ao banco fora de `repository/` sem `tenantId` explícito no `WHERE`.
- Cálculos monetários usam um tipo `Money` (baseado em `Decimal.js` ou `Prisma.Decimal`) — nunca `number` nativo para valores financeiros.
- Toda Server Action valida entrada com Zod antes de chamar o service, mesmo que o front já tenha validado.

## 4. Estratégia multi-tenant

Modelo escolhido: **single database, shared schema, `tenantId` em toda tabela de dados de negócio** (não schema-per-tenant nem database-per-tenant), pelos motivos:
- Volume esperado (dezenas/centenas de escritórios) não justifica o custo operacional de bancos separados.
- Permite a "visão consolidada" da Evolui Finance sobre todos os clientes com uma query simples, sem *fan-out* entre bancos.
- Prisma + Postgres com índice composto `(tenantId, ...)` em todas as tabelas de negócio dá isolamento e performance suficientes.

Camadas de proteção (defesa em profundidade — nunca confiar só na UI):
1. **Sessão** carrega `tenantId(s)` permitido(s) para o usuário logado.
2. **Camada de repositório**: todo `findMany/findUnique/update/delete` passa `tenantId` obrigatoriamente — nível de tipo do TypeScript recusa compilar uma chamada sem esse parâmetro (repository nunca expõe método "sem tenant").
3. **Middleware de rota**: toda rota `(app)/[tenant]/...` resolve o tenant pela URL e confirma que o usuário logado tem vínculo ativo com aquele tenant (tabela `UserTenant`) antes de renderizar.
4. **Row Level Security (Postgres)** como camada adicional de defesa, ativada a partir da Fase 1 usando `SET app.tenant_id` por conexão — mitiga o risco de um bug de aplicação vazar dado entre tenants.
5. **Usuários Evolui multi-tenant**: um usuário interno pode ter múltiplas linhas em `UserTenant` (uma por cliente atendido); o "modo consolidado" (ver todos os tenants) é um flag de permissão à parte (`canViewAllTenants`), restrito a Superadmin/Admin Evolui, nunca implícito.

## 5. Segurança e LGPD (visão geral — detalhe operacional na seção de auditoria)

- Senہas com hash forte (bcrypt/argon2), política de complexidade e expiração configurável.
- Dados bancários e documentos de identificação armazenados com criptografia em repouso e mascarados na interface por padrão (exigem permissão "visualizar valores confidenciais" para exibição completa).
- Log de auditoria imutável (append-only) para toda ação crítica (seção 29 do briefing).
- Soft delete em vez de exclusão física para registros financeiros; hard delete restrito a cadastros sem movimento e a rotinas de retenção/expurgo conforme política LGPD.
- Rate limiting nas rotas de autenticação e de importação/exportação em massa.
- Sanitização e validação de toda entrada (Zod) tanto no client quanto no server.

## 6. Ambientes e deploy

- **Desenvolvimento**: Postgres local via Docker Compose, `.env.local`, dados de seed fictícios (Barros & Associados).
- **Homologação**: banco Supabase separado, deploy automático da branch `develop` na Vercel (preview fixo).
- **Produção**: banco Supabase de produção, deploy da branch `main` na Vercel, variáveis de ambiente segregadas por ambiente, backups automáticos diários do banco.

## 7. O que ainda não decidimos (perguntar antes da Fase 1)

- Provedor de e-mail transacional (para recuperação de senha e futuros alertas por e-mail).
- Se haverá domínio próprio (`app.evolui.finance` ou similar) já na Fase 1 ou apenas domínio da Vercel no início.
