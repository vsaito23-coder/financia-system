# Modelo de Dados — Evolui Finance

Status: rascunho para validação | Versão: 0.1

Notação: pseudo-Prisma (será convertido em `schema.prisma` real na Fase 1). `Decimal` sempre mapeia para `numeric(18,2)` no Postgres — **nunca** `float`/`double`.

---

## 1. Convenções gerais (valem para toda entidade de negócio)

- **Chave primária**: `id String @id @default(cuid())`.
- **Multi-tenant**: `tenantId String` obrigatório em toda tabela de dados de negócio, com índice composto `@@index([tenantId, ...])` nos campos mais filtrados (datas, status). Reforçado por Row Level Security no Postgres (ver [01-arquitetura.md](01-arquitetura.md)).
- **Auditoria de escrita**: `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`, `createdById String`, `updatedById String?`.
- **Soft delete**: `deletedAt DateTime?`, `deletedById String?`. Toda query de listagem filtra `deletedAt: null` por padrão. Hard delete só é permitido pelo motor para cadastros sem nenhum movimento vinculado (ver regra 14 do documento de [regras financeiras](04-regras-financeiras.md)).
- **Dinheiro**: campo `Decimal @db.Decimal(18,2)`. Nunca `Float`. Todo cálculo intermediário usa uma classe `Money` (wrapper sobre `Decimal.js`) no código, nunca `number`.
- **Datas e fuso horário**: timestamps armazenados em UTC (`timestamptz`); campos "de negócio" como vencimento/competência são `Date` (sem hora) para evitar bug de fuso na virada do dia. `Company.timezone` (default `America/Sao_Paulo`) define a exibição.
- **Concorrência/rastreio de alteração de valor sensível**: campos como `dueDate`, `amount`, `bankAccountId`, `supplierId` em lançamentos financeiros nunca são sobrescritos silenciosamente — toda alteração desses campos gera uma entrada em `AuditLog` com valor anterior/posterior (regra 15).

## 2. Identidade, tenants e acesso

```prisma
model Tenant {
  id            String   @id @default(cuid())
  name          String                    // nome do escritório-cliente, ou "Evolui Finance" para o tenant administrador
  isEvoluiAdmin Boolean  @default(false)   // true apenas para o tenant interno da Evolui
  status        TenantStatus @default(ACTIVE)
  companies     Company[]
  userTenants   UserTenant[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model Company {                            // Empresa dentro de um tenant (um escritório pode ter >1 CNPJ)
  id               String  @id @default(cuid())
  tenantId         String
  legalName        String                  // razão social
  tradeName        String?                 // nome fantasia
  document         String                  // CNPJ ou CPF
  taxRegime        String?                 // regime tributário
  timezone         String  @default("America/Sao_Paulo")
  currency         String  @default("BRL")
  fiscalStartMonth Int     @default(1)     // competência inicial
  closingDay       Int     @default(5)     // dia de fechamento financeiro
  logoUrl          String?
  status           CompanyStatus @default(ACTIVE)
  branches         Branch[]
  @@index([tenantId])
}

model Branch {                             // unidade/filial
  id        String  @id @default(cuid())
  tenantId  String
  companyId String
  name      String
  address   Json?
  status    BranchStatus @default(ACTIVE)
  @@index([tenantId, companyId])
}

model User {
  id             String   @id @default(cuid())
  name           String
  email          String   @unique
  phone          String?
  passwordHash   String
  role           RoleName                  // papel padrão; permissões finas em UserPermission
  status         UserStatus @default(ACTIVE)
  lastLoginAt    DateTime?
  userTenants    UserTenant[]
}

model UserTenant {                         // vínculo N:N usuário x tenant (usuário Evolui acessa vários clientes)
  id               String  @id @default(cuid())
  userId           String
  tenantId         String
  role             RoleName
  allowedBranchIds String[]                // unidades permitidas dentro do tenant
  canViewAllTenants Boolean @default(false) // flag explícita p/ visão consolidada Evolui — nunca implícita
  status           UserTenantStatus @default(ACTIVE)
  @@unique([userId, tenantId])
  @@index([tenantId])
}

model Permission {                         // catálogo de permissões granulares
  id     String @id @default(cuid())
  module String                            // ex: "payables", "dre", "budget"
  action PermissionAction                  // VIEW, CREATE, EDIT, DELETE, APPROVE, EXPORT, IMPORT, SETTLE, REOPEN, VIEW_SENSITIVE
}

model RolePermission {                     // matriz papel x permissão (default por RoleName)
  id           String @id @default(cuid())
  role         RoleName
  permissionId String
  @@unique([role, permissionId])
}

model UserTenantPermissionOverride {       // exceções finas por usuário dentro de um tenant (opcional ao papel padrão)
  id           String @id @default(cuid())
  userTenantId String
  permissionId String
  granted      Boolean                     // true = concede, false = revoga explicitamente
  @@unique([userTenantId, permissionId])
}

model AuditLog {                           // apêndice, nunca editável/apagável pela aplicação
  id            String   @id @default(cuid())
  tenantId      String
  userId        String
  action        String                     // ex: "PAYABLE_SETTLE", "RECEIVABLE_REOPEN"
  entity        String
  entityId      String
  beforeValue   Json?
  afterValue    Json?
  justification String?
  ipAddress     String?
  createdAt     DateTime @default(now())
  @@index([tenantId, entity, entityId])
  @@index([tenantId, createdAt])
}
```

Ver matriz completa de papéis x permissões em [03-matriz-permissoes.md](03-matriz-permissoes.md).

## 3. Estrutura financeira base (plano de contas, centros de custo, contas bancárias)

```prisma
model ChartOfAccount {                     // plano de contas hierárquico
  id           String  @id @default(cuid())
  tenantId     String
  parentId     String?
  code         String                      // código hierárquico, ex: "3.1.2"
  name         String
  kind         AccountKind                 // RECEITA, CUSTO_DIRETO, DESPESA, INVESTIMENTO, TRANSFERENCIA, RESULTADO_FINANCEIRO
  nature       AccountNature               // DEVEDORA, CREDORA
  level        AccountLevel                // SINTETICA, ANALITICA — só ANALITICA recebe lançamento
  isDefault    Boolean @default(false)     // plano padrão Evolui (template), clonado por tenant
  status       AccountStatus @default(ACTIVE)
  @@unique([tenantId, code])
  @@index([tenantId, kind])
}

model CostCenter {                         // hierárquico
  id       String  @id @default(cuid())
  tenantId String
  parentId String?
  name     String
  status   CostCenterStatus @default(ACTIVE)
  @@index([tenantId])
}

model LegalArea {                          // área jurídica (Previdenciário, Trabalhista, ...)
  id       String @id @default(cuid())
  tenantId String
  name     String
  status   LegalAreaStatus @default(ACTIVE)
  @@index([tenantId])
}

model FinancialAccount {                   // conta bancária, caixa, cartão ou aplicação
  id             String   @id @default(cuid())
  tenantId       String
  companyId      String
  branchId       String?
  kind           FinancialAccountKind       // BANCO, CAIXA, CARTAO, APLICACAO
  bankName       String?
  agency         String?
  accountNumber  String?
  openingBalance Decimal  @db.Decimal(18,2)
  openingDate    DateTime
  status         FinancialAccountStatus @default(ACTIVE)
  @@index([tenantId, companyId])
}
```

## 4. Cadastros de terceiros

```prisma
model Customer {                           // cliente do escritório
  id                String  @id @default(cuid())
  tenantId          String
  personType        PersonType             // PF, PJ
  name              String
  document          String                 // CPF/CNPJ
  contacts          Json?
  address           Json?
  internalOwnerId   String?                // responsável interno (User)
  legalAreaId       String?
  origin            String?
  billingData       Json?
  status            CustomerStatus @default(ACTIVE)
  @@index([tenantId, status])
  @@index([tenantId, document])
}

model Supplier {
  id               String  @id @default(cuid())
  tenantId         String
  name             String
  document         String
  serviceType      String?
  bankData         Json?                    // criptografado em repouso
  pixKey           String?
  defaultAccountId String?                  // ChartOfAccount padrão
  defaultCostCenterId String?
  status           SupplierStatus @default(ACTIVE)
  @@index([tenantId, status])
}

model Lawyer {                              // advogado parceiro / correspondente
  id              String  @id @default(cuid())
  tenantId        String
  name            String
  document        String
  oabNumber       String?
  oabState        String?
  specialty       String?
  partnershipType LawyerPartnershipType     // PARCEIRO, CORRESPONDENTE
  repassePercent  Decimal? @db.Decimal(5,2)
  bankData        Json?
  status          LawyerStatus @default(ACTIVE)
  @@index([tenantId, status])
}

model Partner {                             // sócio/diretor do escritório-cliente, para DRE por sócio e alçadas
  id        String @id @default(cuid())
  tenantId  String
  userId    String?                         // vínculo opcional com login futuro
  name      String
  approvalLimit Decimal? @db.Decimal(18,2)  // alçada de aprovação
  status    PartnerStatus @default(ACTIVE)
  @@index([tenantId])
}
```

## 5. Contratos, processos e honorários

```prisma
model LegalProcess {                        // ficha financeira simplificada do processo
  id              String  @id @default(cuid())
  tenantId        String
  processNumber   String
  customerId      String
  legalAreaId     String?
  actionType      String?
  court           String?
  county          String?
  responsibleLawyerId String?
  entryDate       DateTime
  phase           String?
  status          LegalProcessStatus @default(ACTIVE)
  contractId      String?
  // campos derivados (calculados por view/serviço, não editáveis diretamente):
  // receitaPrevista, receitaRecebida, custosDiretos, repasses, margemContribuicao, rentabilidade
  @@index([tenantId, customerId])
  @@index([tenantId, processNumber])
}

model Contract {
  id                 String  @id @default(cuid())
  tenantId           String
  customerId         String
  contractNumber     String
  signedAt           DateTime
  validFrom          DateTime
  validTo            DateTime?
  legalAreaId        String?
  responsibleLawyerId String?
  partnerId          String?
  feeType            FeeType                // FIXO, MENSAL_RECORRENTE, PARCELADO, POR_HORA, POR_ATO, EXITO, HIBRIDO, SUCUMBENCIA, CONSULTORIA, CORRESPONDENCIA
  totalAmount        Decimal? @db.Decimal(18,2)
  installmentsCount  Int?
  downPayment        Decimal? @db.Decimal(18,2)
  isRecurring        Boolean @default(false)
  successFeePercent  Decimal? @db.Decimal(5,2)
  successFeeBaseNote String?
  expectedSuccessDate DateTime?
  adjustmentIndex    String?                // índice de reajuste (ex: IPCA, IGPM)
  nextAdjustmentDate DateTime?
  costCenterId       String?
  legalProcessId     String?
  status             ContractStatus @default(ACTIVE) // ACTIVE, SUSPENDED, RENEGOTIATED, CANCELED
  @@index([tenantId, customerId])
}

model ContractAmendment {                    // aditivos, distratos, renegociações — preserva histórico do contrato
  id          String   @id @default(cuid())
  tenantId    String
  contractId  String
  kind        ContractAmendmentKind          // ADITIVO, REAJUSTE, RENEGOCIACAO, DISTRATO, PRORROGACAO
  description String
  previousValue Json?
  newValue    Json?
  effectiveAt DateTime
  createdById String
  createdAt   DateTime @default(now())
  @@index([tenantId, contractId])
}

model ContractInstallment {                  // gera a previsão financeira do contrato (não é receita realizada)
  id           String  @id @default(cuid())
  tenantId     String
  contractId   String
  number       Int
  dueDate      DateTime
  amount       Decimal @db.Decimal(18,2)
  status       ContractInstallmentStatus @default(PLANNED) // PLANNED, GENERATED, CANCELED
  receivableId String?                       // preenchido quando o Receivable é efetivamente gerado
  @@index([tenantId, contractId])
}

model SuccessFee {                           // controle específico de honorário de êxito (seção 13 do briefing)
  id                    String  @id @default(cuid())
  tenantId              String
  legalProcessId        String
  contractId            String?
  customerId            String
  economicValue         Decimal? @db.Decimal(18,2)
  agreedPercent         Decimal  @db.Decimal(5,2)
  calculationBaseNote   String?
  estimatedAmount       Decimal? @db.Decimal(18,2)
  recoveryProbability   SuccessFeeProbability?  // BAIXA, MEDIA, ALTA
  expectedDate          DateTime?
  phase                 String?
  receivedAmount        Decimal? @db.Decimal(18,2)
  receivedAt            DateTime?
  estimatedTaxes        Decimal? @db.Decimal(18,2)
  netRevenue            Decimal? @db.Decimal(18,2)
  status                SuccessFeeStatus @default(POTENTIAL) // POTENTIAL, EXPECTED, CONTRACTED, INVOICED, RECEIVED, LOST
  @@index([tenantId, legalProcessId])
}
```

Regra crítica ligada a este bloco: `ContractInstallment` e `SuccessFee` **nunca** contam como caixa disponível ou receita reconhecida até virarem, respectivamente, `Receivable` faturado e efetivamente `RECEIVED` — ver [04-regras-financeiras.md](04-regras-financeiras.md), regras 18 e 19.

## 6. Operação financeira: contas a pagar e a receber

```prisma
model Payable {
  id              String  @id @default(cuid())
  tenantId        String
  companyId       String
  branchId        String?
  supplierId      String
  description     String
  documentNumber  String?
  invoiceNumber   String?
  issueDate       DateTime?
  competenceDate  DateTime                  // mês de competência (para DRE)
  chartOfAccountId String                   // deve ser conta ANALITICA (constraint de aplicação)
  costCenterId    String?
  legalAreaId     String?
  customerId      String?                   // quando o custo é diretamente ligado a um cliente/processo
  legalProcessId  String?
  isRecurring     Boolean @default(false)
  recurrenceRule  Json?                      // periodicidade, dia, quantidade de ocorrências
  status          PayableStatus @default(DRAFT) // DRAFT, PENDING, AWAITING_APPROVAL, APPROVED, SCHEDULED, PAID, PARTIALLY_PAID, OVERDUE, CANCELED
  approvedById    String?
  approvedAt      DateTime?
  createdById     String
  installments    PayableInstallment[]
  attachments     Attachment[]
  @@index([tenantId, status])
  @@index([tenantId, companyId, competenceDate])
}

model PayableInstallment {
  id             String  @id @default(cuid())
  tenantId       String
  payableId      String
  number         Int
  dueDate        DateTime
  grossAmount    Decimal @db.Decimal(18,2)
  discount       Decimal @db.Decimal(18,2) @default(0)
  interest       Decimal @db.Decimal(18,2) @default(0)
  fine           Decimal @db.Decimal(18,2) @default(0)
  netAmount      Decimal @db.Decimal(18,2)  // calculado: gross - discount + interest + fine
  paidAmount     Decimal @db.Decimal(18,2) @default(0) // suporta baixa parcial — saldo em aberto = netAmount - paidAmount
  financialAccountId String?
  paymentMethod  PaymentMethod?
  status         PayableInstallmentStatus @default(PENDING)
  payments       Payment[]
  @@index([tenantId, dueDate, status])
}

model Payment {                              // uma baixa (pode ser parcial) sobre uma parcela
  id                    String  @id @default(cuid())
  tenantId              String
  payableInstallmentId  String
  amount                Decimal @db.Decimal(18,2)
  paidAt                DateTime
  financialAccountId    String
  paymentMethod         PaymentMethod
  reopenedFromPaymentId String?              // rastreia reabertura (regra 15/17)
  createdById           String
  @@index([tenantId, payableInstallmentId])
}

model Receivable {
  id               String  @id @default(cuid())
  tenantId         String
  companyId        String
  customerId       String
  contractId       String?
  legalProcessId   String?
  legalAreaId      String?
  responsibleLawyerId String?
  description      String
  documentNumber   String?
  issueDate        DateTime?
  competenceDate   DateTime
  chartOfAccountId String                    // conta ANALITICA
  costCenterId     String?
  collectorId      String?                   // responsável pela cobrança
  status           ReceivableStatus @default(PLANNED) // PLANNED, INVOICED, UPCOMING, OVERDUE, IN_NEGOTIATION, PROMISED, PARTIALLY_RECEIVED, RECEIVED, DEFAULTED, PROTESTED, CANCELED, LOST
  installments     ReceivableInstallment[]
  attachments      Attachment[]
  @@index([tenantId, status])
  @@index([tenantId, companyId, competenceDate])
}

model ReceivableInstallment {
  id              String  @id @default(cuid())
  tenantId        String
  receivableId    String
  number          Int
  dueDate         DateTime
  originalDueDate DateTime                   // preserva vencimento original mesmo após renegociação (regra 13)
  grossAmount     Decimal @db.Decimal(18,2)
  discount        Decimal @db.Decimal(18,2) @default(0)
  interest        Decimal @db.Decimal(18,2) @default(0)
  fine            Decimal @db.Decimal(18,2) @default(0)
  withheldTaxes   Decimal @db.Decimal(18,2) @default(0)
  netAmount       Decimal @db.Decimal(18,2)
  receivedAmount  Decimal @db.Decimal(18,2) @default(0)
  status          ReceivableInstallmentStatus @default(PENDING)
  receipts        Receipt[]
  @@index([tenantId, dueDate, status])
}

model Receipt {                              // uma baixa (pode ser parcial) sobre uma parcela a receber
  id                       String  @id @default(cuid())
  tenantId                 String
  receivableInstallmentId  String
  amount                   Decimal @db.Decimal(18,2)
  receivedAt               DateTime
  financialAccountId       String
  paymentMethod            PaymentMethod
  reopenedFromReceiptId    String?
  createdById              String
  @@index([tenantId, receivableInstallmentId])
}

model Allocation {                           // rateio de um Payable/Receivable entre centros de custo, clientes ou processos
  id            String  @id @default(cuid())
  tenantId      String
  sourceType    AllocationSourceType         // PAYABLE, RECEIVABLE
  sourceId      String
  costCenterId  String?
  customerId    String?
  legalProcessId String?
  percent       Decimal? @db.Decimal(5,2)
  amount        Decimal  @db.Decimal(18,2)
  @@index([tenantId, sourceType, sourceId])
}

model Transfer {                              // transferência entre contas — nunca é receita/despesa (regra 3)
  id                 String  @id @default(cuid())
  tenantId           String
  fromAccountId      String
  toAccountId        String
  amount             Decimal @db.Decimal(18,2)
  transferredAt      DateTime
  description        String?
  createdById        String
  @@index([tenantId, transferredAt])
}
```

## 7. Bancário e conciliação

```prisma
model BankTransaction {                      // linha importada de OFX/CSV/Excel
  id                String  @id @default(cuid())
  tenantId          String
  financialAccountId String
  postedAt          DateTime
  description       String
  amount            Decimal @db.Decimal(18,2) // positivo = crédito, negativo = débito
  fitId             String?                   // identificador único do OFX, usado para deduplicar
  status            BankTransactionStatus @default(UNRECONCILED) // UNRECONCILED, PARTIALLY_RECONCILED, RECONCILED, IGNORED, DUPLICATE
  importBatchId     String
  @@unique([tenantId, financialAccountId, fitId])
  @@index([tenantId, financialAccountId, status])
}

model BankReconciliation {                    // vincula 1 transação bancária a N lançamentos (ou N:N)
  id                 String  @id @default(cuid())
  tenantId           String
  bankTransactionId  String
  payableInstallmentId    String?
  receivableInstallmentId String?
  transferId              String?
  amount             Decimal @db.Decimal(18,2)
  matchedById        String
  matchedAt          DateTime @default(now())
  matchType          ReconciliationMatchType  // AUTOMATIC, MANUAL
  @@index([tenantId, bankTransactionId])
}
```

## 8. Orçamento e forecast

```prisma
model Budget {
  id        String  @id @default(cuid())
  tenantId  String
  companyId String
  year      Int
  name      String
  status    BudgetStatus @default(DRAFT)     // DRAFT, APPROVED, CLOSED
  versions  BudgetVersion[]
  @@index([tenantId, companyId, year])
}

model BudgetVersion {                         // versão original, revisão 1, revisão 2, forecast atualizado
  id         String  @id @default(cuid())
  tenantId   String
  budgetId   String
  label      String                           // "Original", "Revisão 1", "Forecast Q3"...
  createdById String
  createdAt  DateTime @default(now())
  items      BudgetItem[]
  @@index([tenantId, budgetId])
}

model BudgetItem {
  id               String  @id @default(cuid())
  tenantId         String
  budgetVersionId  String
  chartOfAccountId String
  costCenterId     String?
  legalAreaId      String?
  month            Int                        // 1-12
  plannedAmount    Decimal @db.Decimal(18,2)
  @@index([tenantId, budgetVersionId])
}

model Forecast {                              // rolling forecast, separado do orçamento formal
  id               String  @id @default(cuid())
  tenantId         String
  companyId        String
  chartOfAccountId String
  month            Int
  year             Int
  forecastAmount   Decimal @db.Decimal(18,2)
  scenario         ForecastScenario @default(BASE) // OTIMISTA, BASE, PESSIMISTA
  @@index([tenantId, companyId, year, month])
}
```

## 9. Cobrança e inadimplência

```prisma
model CollectionAction {
  id             String  @id @default(cuid())
  tenantId       String
  receivableId   String
  kind           CollectionActionKind         // LIGACAO, WHATSAPP, EMAIL, VISITA, NEGOCIACAO
  outcome        String?
  delayReason    String?
  nextActionAt   DateTime?
  riskClass      CollectionRiskClass?         // BAIXO, MEDIO, ALTO
  recoveryProbability Decimal? @db.Decimal(5,2)
  createdById    String
  createdAt      DateTime @default(now())
  @@index([tenantId, receivableId])
}

model PaymentPromise {
  id            String  @id @default(cuid())
  tenantId      String
  receivableId  String
  promisedAmount Decimal @db.Decimal(18,2)
  promisedDate  DateTime
  status        PaymentPromiseStatus @default(OPEN) // OPEN, KEPT, BROKEN
  createdById   String
  @@index([tenantId, receivableId])
}
```

## 10. Repasses e participações

```prisma
model RepasseRule {
  id              String  @id @default(cuid())
  tenantId        String
  lawyerId        String?
  partnerId       String?
  contractId      String?
  legalProcessId  String?
  basis           RepasseBasis                // RECEITA_BRUTA, RECEITA_RECEBIDA, RECEITA_LIQUIDA, VALOR_FIXO, POR_ATO, PERSONALIZADA
  percent         Decimal? @db.Decimal(5,2)
  fixedAmount     Decimal? @db.Decimal(18,2)
  triggerOnReceiptOnly Boolean @default(true) // regra: não paga repasse sobre valor ainda não recebido, por padrão
  status          RepasseRuleStatus @default(ACTIVE)
  @@index([tenantId])
}

model RepasseProvision {                      // memória de cálculo do repasse, gerada a partir de um recebimento
  id             String  @id @default(cuid())
  tenantId       String
  repasseRuleId  String
  receiptId      String?                       // Receipt que originou a provisão
  baseAmount     Decimal @db.Decimal(18,2)
  calculatedAmount Decimal @db.Decimal(18,2)
  adjustment     Decimal @db.Decimal(18,2) @default(0)
  withholding    Decimal @db.Decimal(18,2) @default(0)
  payableId      String?                       // Payable gerado a partir desta provisão
  status         RepasseProvisionStatus @default(PROVISIONED) // PROVISIONED, PAYABLE_GENERATED, PAID, ADJUSTED
  @@index([tenantId, repasseRuleId])
}
```

## 11. Fechamento financeiro

```prisma
model ClosingPeriod {
  id          String  @id @default(cuid())
  tenantId    String
  companyId   String
  year        Int
  month       Int
  status      ClosingStatus @default(NOT_STARTED) // NOT_STARTED, IN_PROGRESS, WITH_PENDING_ITEMS, IN_REVIEW, CLOSED, REOPENED
  closedById  String?
  closedAt    DateTime?
  reopenedById String?
  reopenedAt   DateTime?
  reopenJustification String?
  checklist   ClosingChecklistItem[]
  @@unique([tenantId, companyId, year, month])
}

model ClosingChecklistItem {
  id              String  @id @default(cuid())
  tenantId        String
  closingPeriodId String
  item            String                       // "Importação de extratos", "Conciliação bancária", ...
  done            Boolean @default(false)
  doneById        String?
  doneAt          DateTime?
  @@index([tenantId, closingPeriodId])
}
```

Regra: com `ClosingPeriod.status = CLOSED`, toda tentativa de alterar `Payable`/`Receivable` com `competenceDate` dentro do período bloqueado é recusada pela camada de serviço, exceto para usuários com permissão `REOPEN`, que precisam reabrir o período (com justificativa obrigatória, logada) antes de editar.

## 12. Suporte, diagnóstico e metas

```prisma
model Attachment {
  id          String  @id @default(cuid())
  tenantId    String
  entityType  String                          // "Payable", "Receivable", "Contract", ...
  entityId    String
  fileName    String
  fileUrl     String                           // Supabase Storage
  mimeType    String
  sizeBytes   Int
  uploadedById String
  @@index([tenantId, entityType, entityId])
}

model Notification {
  id        String  @id @default(cuid())
  tenantId  String
  userId    String
  kind      String                             // "PAYABLE_DUE_SOON", "CASH_PROJECTED_NEGATIVE", ...
  payload   Json
  readAt    DateTime?
  createdAt DateTime @default(now())
  @@index([tenantId, userId, readAt])
}

model FinancialGoal {                          // metas de receita/margem por período
  id          String  @id @default(cuid())
  tenantId    String
  companyId   String
  kind        String                            // "REVENUE", "MARGIN", ...
  year        Int
  month       Int?
  targetValue Decimal @db.Decimal(18,2)
  @@index([tenantId, companyId, year])
}

model Diagnostic {
  id          String  @id @default(cuid())
  tenantId    String
  companyId   String
  appliedAt   DateTime
  appliedById String
  blocks      DiagnosticBlockResult[]
  overallScore Decimal? @db.Decimal(5,2)
  maturityProfile MaturityProfile?              // OPERADOR, TATICO, GESTOR, DECISOR
  actionPlan  Json?                              // plano 30/60/90
}

model DiagnosticTemplateBlock {                 // configurável, reutilizável entre diagnósticos
  id      String @id @default(cuid())
  name    String                                 // "Relação com os números", "Gestão de caixa", ...
  weight  Decimal @db.Decimal(5,2)
  questions DiagnosticTemplateQuestion[]
}

model DiagnosticTemplateQuestion {
  id      String @id @default(cuid())
  blockId String
  text    String
  weight  Decimal @db.Decimal(5,2)
}

model DiagnosticBlockResult {
  id           String  @id @default(cuid())
  diagnosticId String
  blockId      String
  score        Decimal @db.Decimal(5,2)
  answers      Json                              // respostas + pontuação individual
}
```

## 13. Enums principais (resumo — lista completa no `schema.prisma` da Fase 1)

`RoleName`: SUPERADMIN, EVOLUI_ADMIN, EVOLUI_ANALYST, OFFICE_MANAGER, PARTNER_DIRECTOR, VIEWER.
`PermissionAction`: VIEW, CREATE, EDIT, DELETE, APPROVE, EXPORT, IMPORT, SETTLE, REOPEN, VIEW_SENSITIVE.
`PayableStatus` / `ReceivableStatus`: conforme seções 9 e 10 do briefing (rascunho → pago/recebido → cancelado, com variações de atraso/negociação).
`AccountKind`: RECEITA, CUSTO_DIRETO, DESPESA_PESSOAL, DESPESA_ADMINISTRATIVA, DESPESA_COMERCIAL, DESPESA_FINANCEIRA, TRIBUTO, INVESTIMENTO, TRANSFERENCIA.

## 14. Índices e unicidade — pontos de atenção

- `ChartOfAccount(tenantId, code)` único — impede código duplicado dentro do mesmo tenant.
- `BankTransaction(tenantId, financialAccountId, fitId)` único — deduplica importação de OFX reprocessado.
- `UserTenant(userId, tenantId)` único — um vínculo por par usuário/tenant (papel/permite trocar o `role` sem duplicar linha).
- `ClosingPeriod(tenantId, companyId, year, month)` único — um único período de fechamento por empresa/mês.
- Todo índice de listagem por período combina `tenantId` + a data relevante (`dueDate`, `competenceDate`) para sustentar os filtros de dashboard sem *table scan*.

## 15. Saldo contábil x financeiro x bancário (regra 20)

O modelo mantém os três conceitos sempre calculáveis separadamente, nunca fundidos em um único campo "saldo":
- **Saldo bancário**: soma de `BankTransaction` conciliadas de uma `FinancialAccount` (o extrato real).
- **Saldo financeiro**: `FinancialAccount.openingBalance` + `Payment`/`Receipt`/`Transfer` lançados no sistema (o caixa "sistêmico", pode divergir do bancário até a conciliação).
- **Saldo contábil/gerencial**: resultado da DRE por competência, independente de caixa.

A tela de conciliação bancária existe justamente para reconciliar o saldo financeiro contra o bancário (seção 15 do briefing).
