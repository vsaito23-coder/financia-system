# Regras Financeiras Obrigatórias — Evolui Finance

Status: rascunho para validação | Versão: 0.1

Estas regras são não-negociáveis: valem para todo tenant e são aplicadas na camada `domain`/`services`, nunca apenas na interface. Cada regra referencia onde é reforçada no [modelo de dados](02-modelo-de-dados.md).

---

## 1. Regime contábil — a distinção mais importante do sistema

| | Regime | O que mede | Onde vive |
|---|---|---|---|
| **Fluxo de caixa** | Caixa | Dinheiro que efetivamente entrou/saiu das contas (`Payment`, `Receipt`, `Transfer`) | `modules/cash-flow` |
| **DRE gerencial** | Competência | Resultado econômico do período, independente de quando o dinheiro se move (`competenceDate` de `Payable`/`Receivable`) | `modules/dre` |

Os dois módulos **nunca compartilham a mesma query de agregação** — cada um tem seu próprio service de cálculo, mesmo lendo das mesmas tabelas-base, exatamente para impedir que uma alteração num módulo corrompa silenciosamente o outro.

## 2. As 20 regras (briefing seção 28) e sua aplicação

1. **Fluxo de caixa usa regime de caixa.** → `modules/cash-flow` agrega apenas `Payment.paidAt`/`Receipt.receivedAt`/`Transfer.transferredAt`.
2. **DRE usa regime de competência.** → `modules/dre` agrega `Payable.competenceDate`/`Receivable.competenceDate`, independente de status de pagamento.
3. **Transferência entre contas não é receita nem despesa.** → `Transfer` é uma entidade própria, fora de `ChartOfAccount` de resultado; nunca aparece em `AccountKind = RECEITA/DESPESA`.
4. **Empréstimo recebido não é receita operacional.** → exige conta de plano de contas dedicada fora do grupo Receitas (grupo a criar: "Passivos/Financiamentos"), tratada como movimentação financeira, não operacional.
5. **Amortização de empréstimo não é integralmente despesa operacional.** → o lançamento de amortização é decomposto (ver regra 6): principal → conta patrimonial/financiamento; juros → despesa financeira.
6. **Juros são despesa financeira.** → categoria dedicada em `AccountKind = DESPESA_FINANCEIRA`; nunca lançados junto do custo direto ou da despesa administrativa de origem.
7. **Investimentos são separados de despesas operacionais.** → `AccountKind = INVESTIMENTO`, fora do cálculo de EBITDA gerencial.
8. **Pró-labore é separado de distribuição de lucros.** → contas distintas em `DESPESA_PESSOAL` (pró-labore) vs. uma conta fora do resultado operacional (distribuição de lucros).
9. **Distribuição de lucros não reduz o resultado operacional.** → lançada abaixo da linha de "Resultado operacional" na estrutura da DRE (ver [05-mapa-modulos.md](05-mapa-modulos.md) / doc de indicadores), nunca deduzida do EBITDA.
10. **Reembolso não é necessariamente receita operacional.** → o cadastro de `Receivable` permite marcar a natureza como "reembolso" (categoria própria no plano de contas), excluída por padrão dos indicadores de receita operacional recorrente.
11. **Pagamentos parciais mantêm saldo em aberto.** → `PayableInstallment.paidAmount` acumula baixas; saldo em aberto = `netAmount - paidAmount`, nunca sobrescrito; múltiplos registros `Payment` por parcela.
12. **Recebimentos parciais mantêm saldo em aberto.** → idem, via `ReceivableInstallment.receivedAmount` e múltiplos `Receipt`.
13. **Cancelamentos preservam o histórico.** → cancelar um `Payable`/`Receivable`/`Contract` muda `status` para `CANCELED`, nunca apaga a linha; histórico de renegociação fica em `ContractAmendment` e em `AuditLog`.
14. **Exclusões críticas usam soft delete.** → `deletedAt`/`deletedById` em toda entidade de negócio (ver convenções em [02-modelo-de-dados.md](02-modelo-de-dados.md) §1); hard delete só para cadastros auxiliares sem nenhum lançamento vinculado (validação de integridade antes de permitir).
15. **Toda alteração financeira relevante gera log.** → `AuditLog` obrigatório em qualquer `UPDATE` de campos sensíveis (`amount`, `dueDate`, `financialAccountId`, `supplierId`/`customerId`, dados bancários) e em toda ação crítica listada no documento de arquitetura §5.
16. **Não lançar em conta sintética.** → validação no service: `chartOfAccountId` de `Payable`/`Receivable`/`BudgetItem` precisa referenciar uma `ChartOfAccount` com `level = ANALITICA`; rejeitado com erro de validação caso contrário.
17. **Não permitir baixa maior que o saldo em aberto sem procedimento explícito.** → o service de `Payment`/`Receipt` valida `amount <= saldoEmAberto`; um valor maior só é aceito através de um fluxo explícito de "quitação com desconto/perdão" que registra a diferença como lançamento separado (desconto/perda), nunca como baixa comum.
18. **Não reconhecer receita apenas pela criação de uma previsão.** → `ContractInstallment` com `status = PLANNED` não entra em nenhum indicador de receita; só quando vira `Receivable` (`status` a partir de `INVOICED`) passa a compor "receita prevista/faturada", e só `RECEIVED` compõe "receita recebida".
19. **Não considerar honorário de êxito incerto como caixa disponível.** → `SuccessFee` com `status` diferente de `RECEIVED` nunca entra no fluxo de caixa nem no saldo disponível; entra apenas em relatórios de "potencial"/"pipeline", claramente rotulados como não realizados.
20. **Separar saldo contábil, financeiro e bancário.** → três cálculos independentes, detalhados em [02-modelo-de-dados.md](02-modelo-de-dados.md) §15; a tela de conciliação bancária é o ponto onde financeiro e bancário são comparados e ajustados.

## 3. Cadeia de reconhecimento de receita (honorários e êxito)

Para deixar explícito o que a regra 18/19 protege, o funil de um honorário segue sempre esta sequência, sem pular etapas:

```
Potencial (estimativa em SuccessFee/Contract, sem compromisso)
  → Previsto (ContractInstallment/SuccessFee com data/valor estimado)
    → Contratado (Contract assinado, com valor e condição definidos)
      → Faturado (Receivable emitido, status INVOICED)
        → Recebido (Receipt lançado, status RECEIVED)
          → Reconhecido gerencialmente (entra na DRE do mês de competência)
```

Cada estágio é uma leitura de campos diferentes — nenhum relatório "pula" direto de Potencial para Recebido.

## 4. Repasses — regra de gatilho por recebimento

Por padrão (`RepasseRule.triggerOnReceiptOnly = true`), nenhuma provisão de repasse (`RepasseProvision`) é criada antes de existir um `Receipt` correspondente — evita pagar parceiro/correspondente sobre honorário ainda não recebido pelo escritório. Uma regra pode ser marcada como exceção explícita (`false`) quando o cliente-tenant tiver política diferente, mas o padrão do sistema é o mais conservador.

## 5. Tratamento de divisão por zero e dados insuficientes em indicadores

Todo indicador financeiro (documentado em detalhe na Fase de indicadores, dentro de `modules/dashboards`) segue o padrão:
- Denominador zero → indicador exibido como "não aplicável" (não como `0%`, `Infinity` ou erro), com tooltip explicando o motivo.
- Período sem dados suficientes (ex.: menos de 2 meses de histórico para calcular crescimento) → indicador oculto ou com aviso explícito, nunca extrapolado silenciosamente.
