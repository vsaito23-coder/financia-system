# Identidade de Marca e Marketing — Evolui Finance

Status: referência para produto/design | Fonte: `Manual Estratégico de Marca e Marketing.pdf` (raiz do projeto) | Versão: 0.1

Este documento extrai do manual de marca apenas o que é acionável para o **design system do app** e para o **tom de voz da interface** — não repete o manual completo (posicionamento comercial, funil, canais de captação etc. permanecem só no PDF original, pois não afetam o produto).

---

## 1. Marca

- **Nome**: Evolui Finance.
- **Categoria**: BPO Financeiro, Controladoria Estratégica, Planejamento Financeiro e CFO as a Service para escritórios de advocacia.
- **Tagline institucional**: "Seu parceiro estratégico para transformar números em direção e crescimento sustentável."
- **Promessa central**: "Mais controle, previsibilidade e lucratividade para o seu escritório de advocacia."
- **Fundadora**: Laís Barros Saito.

## 2. Logo

Arquivo fonte: [`Simbolo Evolui.jpeg`](../Simbolo%20Evolui.jpeg) (raiz do projeto) — símbolo de setas/chevrons empilhados (grande em turquesa, dois menores em branco/cinza-claro) sobre fundo azul-petróleo escuro, representando evolução/crescimento em camadas.

Uso no produto (Fase 1):
- Gerar a partir deste arquivo os ícones PWA (`public/icons/icon-192.png`, `icon-512.png`, `maskable-icon.png`) e o favicon.
- Como o símbolo já tem fundo azul-petróleo escuro embutido, usar a versão "as is" para `maskable icon` (o fundo já cobre a área de segurança); para favicon/monocromático, extrair só o glifo de setas.

## 3. Paleta de cores (usar como `theme.colors` no Tailwind)

| Papel | Cor | Hex | Uso |
|---|---|---|---|
| `brand-primary` (azul-petróleo) | Confiança, autoridade, estabilidade | `#0B3F4B` | Fundo do header/sidebar, elementos institucionais, texto sobre fundo claro em destaques executivos |
| `brand-accent` (verde-menta/turquesa) | Evolução, tecnologia, clareza | `#63E6D6` | Botões primários, ícones, gráficos, indicadores positivos, chamadas — **com moderação**, nunca como cor dominante |
| `surface` (cinza-claro de fundo) | Organização, neutralidade | `#F2F3F1` | Fundo geral das telas, cards, áreas de descanso visual |
| `surface-white` | Transparência, clareza | `#FFFFFF` | Cards sobre `surface`, texto sobre fundo escuro |
| `ink` (cinza-escuro de apoio) | Texto | `#253238` | Corpo de texto, títulos sobre fundo claro, ícones secundários, linhas/divisões |

**Cores funcionais** (dashboards/indicadores, não substituem a paleta institucional):
- Positivo: verde moderado (ex. `#2E8B57` — a validar visualmente contra `#63E6D6` para não colidir).
- Atenção: amarelo/âmbar (ex. `#D9A441`).
- Negativo: vermelho fechado (ex. `#B3261E`).

Regra do manual: o turquesa é destaque, não base — evitar telas onde ele domine a área visual (risco de perder a percepção "premium/executiva").

## 4. Tipografia

Sugeridas pelo manual (ordem de preferência para o app, todas com boa cobertura no Google Fonts / `next/font`): **Inter** → Manrope → DM Sans → Poppins → Montserrat.

Recomendação técnica para o app: **Inter** como fonte única (títulos em semibold/bold, corpo em regular/medium) — é a que melhor equilibra a lista do manual com legibilidade em telas densas de dados financeiros (tabelas, dashboards).

Regras de aplicação:
- Números/indicadores: tamanho destacado, alto contraste, sem elementos ao redor competindo por atenção — relevante para os cards de dashboard da Fase 8, mas já vale para qualquer card numérico da Fase 1 em diante.
- Evitar fontes pequenas em áreas densas (tabelas, cards de KPI).

## 5. Estilo visual

Clean, executivo, minimalista, profissional — sem excesso de elementos. Elementos jurídicos (balança, colunas, malhete) só se usados, devem ser **discretos**: a Evolui é uma marca financeira especializada no jurídico, não um escritório de advocacia.

## 6. Tom de voz na interface (textos, mensagens, microcopy)

Tom: profissional, consultivo, direto, claro, seguro — "autoridade sem arrogância". Evitar tom infantil, gírias, jargão contábil não explicado.

**Palavras/conceitos a favorecer em labels e mensagens do sistema**: controle, previsibilidade, lucro, margem, caixa, indicadores, decisão, rentabilidade, resultado.

**Evitar**: promessas ("resultado garantido"), termos técnicos sem explicação, tom informal demais.

Aplicação prática: mensagens de erro/vazio devem ser diretas e úteis (ex. "Nenhum lançamento neste período" em vez de textos genéricos), e textos de ajuda devem explicar o *porquê* de uma regra financeira quando ela bloquear uma ação (ex. período fechado, alçada de aprovação) — coerente com o arquétipo Sábio do manual (demonstrar, não só afirmar).

## 7. Personas (relevantes para UX quando o acesso self-service do cliente for ativado — Fase 9)

Estas personas não mudam o RBAC (já modelado em [03-matriz-permissoes.md](03-matriz-permissoes.md)), mas devem orientar a UX das telas que `OFFICE_MANAGER`/`PARTNER_DIRECTOR`/`VIEWER` vão usar quando o acesso do escritório-cliente for ativado:

- **Sócio sobrecarregado** (`PARTNER_DIRECTOR`/`OFFICE_MANAGER`): pouco tempo, quer clareza imediata — dashboards devem responder "quanto eu lucro, quanto posso retirar" sem exigir navegação profunda.
- **Sócia estratégica** (`PARTNER_DIRECTOR`): já tem controles básicos, quer DRE confiável, orçado x realizado, rentabilidade por cliente — telas de relatório/análise devem suportar comparação e exportação.
- **Gestora administrativa** (papel operacional interno do escritório-cliente, tipicamente sem login próprio no MVP): quer processos e checklists — relevante para o desenho do fechamento mensal (Fase 5) mesmo antes do acesso externo existir.

## 8. Conexão com os demais documentos

Este documento não substitui nem reabre decisões de [01-arquitetura.md](01-arquitetura.md) (stack) ou [03-matriz-permissoes.md](03-matriz-permissoes.md) (RBAC) — ele define **como o app deve parecer e soar**, a ser aplicado a partir da Fase 1 (tema Tailwind, manifest do PWA, logo/ícones) e reforçado em cada tela nova das fases seguintes.
