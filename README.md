<p align="center">
  <img src="Simbolo Evolui.jpeg" alt="Evolui Finance" width="140">
</p>

# Evolui Finance — Gestão Financeira Estratégica

Sistema de gestão operacional para a Evolui Finance, BPO Financeiro, Controladoria Estratégica, Planejamento Financeiro e CFO as a Service especializado em escritórios de advocacia.

> "Seu parceiro estratégico para transformar números em direção e crescimento sustentável."

## O que é

Plataforma multi-tenant usada primeiro pela equipe interna da Evolui (multi-cliente, visão consolidada) e preparada, desde o desenho do banco de dados, para no futuro dar a cada escritório-cliente acesso direto à própria ficha. Centraliza lançamentos, plano de contas, contas a pagar/receber, conciliação bancária, fluxo de caixa, DRE gerencial, orçamento, honorários e repasses jurídicos, indicadores e dashboards executivos.

## Status

**Fase 0 (documentação e arquitetura) concluída.** Próximo passo: Fase 1 — fundação técnica (Next.js, auth, multi-tenant, RBAC, PWA). Ver progresso e critérios de saída de cada fase em [docs/06-roadmap-fases.md](docs/06-roadmap-fases.md).

## Documentação

| Doc | Conteúdo |
|---|---|
| [00-visao-geral.md](docs/00-visao-geral.md) | Contexto, objetivo, personas, jornadas-chave |
| [01-arquitetura.md](docs/01-arquitetura.md) | Stack técnica, estratégia multi-tenant, segurança/LGPD |
| [02-modelo-de-dados.md](docs/02-modelo-de-dados.md) | Schema completo (pseudo-Prisma) |
| [03-matriz-permissoes.md](docs/03-matriz-permissoes.md) | Papéis × módulos × ações (RBAC) |
| [04-regras-financeiras.md](docs/04-regras-financeiras.md) | As 20 regras financeiras obrigatórias |
| [05-mapa-modulos.md](docs/05-mapa-modulos.md) | Módulos funcionais e dependências |
| [06-roadmap-fases.md](docs/06-roadmap-fases.md) | Fases de implementação e escopo do MVP |
| [07-riscos-premissas.md](docs/07-riscos-premissas.md) | Riscos, dependências, premissas |
| [08-identidade-e-marketing.md](docs/08-identidade-e-marketing.md) | Identidade de marca aplicada ao produto (cores, tipografia, tom de voz, logo) |

Fonte completa da estratégia de marca: [`Manual Estratégico de Marca e Marketing.pdf`](Manual%20Estratégico%20de%20Marca%20e%20Marketing.pdf) (raiz do projeto).

## Stack (decidida — ver [01-arquitetura.md](docs/01-arquitetura.md))

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui · Auth.js self-hosted · PostgreSQL via Supabase + Prisma · Vercel · PWA instalável (desktop e mobile).

## Identidade de marca

- Azul-petróleo `#0B3F4B` (principal) · Turquesa `#63E6D6` (destaque) · Cinza-claro `#F2F3F1` (fundo) · Cinza-escuro `#253238` (texto).
- Tipografia: Inter.
- Detalhes completos em [docs/08-identidade-e-marketing.md](docs/08-identidade-e-marketing.md).
