-- CreateEnum
CREATE TYPE "AccountKind" AS ENUM ('RECEITA', 'CUSTO_DIRETO', 'DESPESA_PESSOAL', 'DESPESA_ADMINISTRATIVA', 'DESPESA_COMERCIAL', 'DESPESA_FINANCEIRA', 'TRIBUTO', 'INVESTIMENTO', 'TRANSFERENCIA');

-- CreateEnum
CREATE TYPE "AccountNature" AS ENUM ('DEVEDORA', 'CREDORA');

-- CreateEnum
CREATE TYPE "AccountLevel" AS ENUM ('SINTETICA', 'ANALITICA');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "PersonType" AS ENUM ('PF', 'PJ');

-- CreateEnum
CREATE TYPE "CustomerStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "SupplierStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "FinancialAccountKind" AS ENUM ('BANCO', 'CAIXA', 'CARTAO', 'APLICACAO');

-- CreateEnum
CREATE TYPE "FinancialAccountStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('PIX', 'TED', 'BOLETO', 'CARTAO', 'DINHEIRO', 'OUTRO');

-- CreateEnum
CREATE TYPE "PayableStatus" AS ENUM ('DRAFT', 'PENDING', 'AWAITING_APPROVAL', 'APPROVED', 'SCHEDULED', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "PayableInstallmentStatus" AS ENUM ('PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "ReceivableStatus" AS ENUM ('PLANNED', 'INVOICED', 'UPCOMING', 'OVERDUE', 'IN_NEGOTIATION', 'PROMISED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'DEFAULTED', 'PROTESTED', 'CANCELED', 'LOST');

-- CreateEnum
CREATE TYPE "ReceivableInstallmentStatus" AS ENUM ('PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'OVERDUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "RepasseBasis" AS ENUM ('PERCENT_RECEIVED', 'FIXED_AMOUNT');

-- CreateEnum
CREATE TYPE "RepasseRuleStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "RepasseProvisionStatus" AS ENUM ('PROVISIONED', 'PAYABLE_GENERATED', 'PAID');

-- CreateEnum
CREATE TYPE "DiagnosticPhase" AS ENUM ('ONBOARDING', 'DIAGNOSTICO', 'ANALISE', 'PROPOSTA', 'FECHAMENTO');

-- CreateEnum
CREATE TYPE "DiagnosticDocsStatus" AS ENUM ('NAO', 'PARCIAL', 'SIM');

-- CreateEnum
CREATE TYPE "DiagnosticAnalysisStatus" AS ENUM ('NAO_INICIADO', 'EM_ANDAMENTO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "DiagnosticMaturityLevel" AS ENUM ('INICIAL_CRITICO', 'EM_ESTRUTURACAO', 'EM_DESENVOLVIMENTO', 'CONSOLIDADO');

-- CreateEnum
CREATE TYPE "DiagnosticBehaviorProfile" AS ENUM ('OPERADOR', 'TATICO', 'ESTRATEGICO', 'DECISOR');

-- CreateTable
CREATE TABLE "ChartOfAccount" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "parentId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "AccountKind" NOT NULL,
    "nature" "AccountNature" NOT NULL,
    "level" "AccountLevel" NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChartOfAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "personType" "PersonType" NOT NULL,
    "name" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "status" "CustomerStatus" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "pixKey" TEXT,
    "status" "SupplierStatus" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialAccount" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "FinancialAccountKind" NOT NULL,
    "bankName" TEXT,
    "agency" TEXT,
    "accountNumber" TEXT,
    "openingBalance" DECIMAL(18,2) NOT NULL,
    "openingDate" TIMESTAMP(3) NOT NULL,
    "status" "FinancialAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payable" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "competenceDate" TIMESTAMP(3) NOT NULL,
    "chartOfAccountId" TEXT NOT NULL,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "status" "PayableStatus" NOT NULL DEFAULT 'PENDING',
    "isReimbursable" BOOLEAN NOT NULL DEFAULT false,
    "reimbursedByCustomerId" TEXT,
    "reimbursedByReceivableId" TEXT,
    "createdById" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayableInstallment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "payableId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "grossAmount" DECIMAL(18,2) NOT NULL,
    "discount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "interest" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "fine" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "netAmount" DECIMAL(18,2) NOT NULL,
    "paidAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "status" "PayableInstallmentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayableInstallment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "payableInstallmentId" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "financialAccountId" TEXT NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receivable" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "competenceDate" TIMESTAMP(3) NOT NULL,
    "chartOfAccountId" TEXT NOT NULL,
    "status" "ReceivableStatus" NOT NULL DEFAULT 'PLANNED',
    "createdById" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Receivable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReceivableInstallment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "grossAmount" DECIMAL(18,2) NOT NULL,
    "discount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "interest" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "fine" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "netAmount" DECIMAL(18,2) NOT NULL,
    "receivedAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "status" "ReceivableInstallmentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReceivableInstallment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receivableInstallmentId" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "financialAccountId" TEXT NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RepasseRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "basis" "RepasseBasis" NOT NULL,
    "percent" DECIMAL(5,2),
    "fixedAmount" DECIMAL(18,2),
    "triggerOnReceiptOnly" BOOLEAN NOT NULL DEFAULT true,
    "status" "RepasseRuleStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RepasseRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RepasseProvision" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "repasseRuleId" TEXT NOT NULL,
    "receiptId" TEXT NOT NULL,
    "baseAmount" DECIMAL(18,2) NOT NULL,
    "calculatedAmount" DECIMAL(18,2) NOT NULL,
    "payableId" TEXT,
    "status" "RepasseProvisionStatus" NOT NULL DEFAULT 'PROVISIONED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RepasseProvision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticTemplateBlock" (
    "id" TEXT NOT NULL,
    "n" INTEGER NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "DiagnosticTemplateBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticTemplateQuestion" (
    "id" TEXT NOT NULL,
    "n" INTEGER NOT NULL,
    "blockId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "options" JSONB NOT NULL,

    CONSTRAINT "DiagnosticTemplateQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Diagnostic" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "razaoSocial" TEXT,
    "document" TEXT,
    "responsavel" TEXT,
    "segmento" TEXT,
    "faturamentoMedioMensal" DECIMAL(18,2),
    "numeroFuncionarios" INTEGER,
    "tempoEmpresa" TEXT,
    "cidadeEstado" TEXT,
    "email" TEXT,
    "whatsapp" TEXT,
    "consultor" TEXT,
    "meetingDate" TIMESTAMP(3),
    "reportDueDate" TIMESTAMP(3),
    "projectNumber" TEXT NOT NULL,
    "phase" "DiagnosticPhase" NOT NULL DEFAULT 'ONBOARDING',
    "paymentConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "docsReceived" "DiagnosticDocsStatus" NOT NULL DEFAULT 'NAO',
    "analysisStatus" "DiagnosticAnalysisStatus" NOT NULL DEFAULT 'NAO_INICIADO',
    "proposalSent" BOOLEAN NOT NULL DEFAULT false,
    "initialContext" TEXT,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "behavioralNotes" TEXT,
    "totalScore" INTEGER NOT NULL DEFAULT 0,
    "overallIndex" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "maturityLevel" "DiagnosticMaturityLevel",
    "behaviorProfile" "DiagnosticBehaviorProfile",
    "createdById" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Diagnostic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChartOfAccount_tenantId_kind_idx" ON "ChartOfAccount"("tenantId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccount_tenantId_code_key" ON "ChartOfAccount"("tenantId", "code");

-- CreateIndex
CREATE INDEX "Customer_tenantId_status_idx" ON "Customer"("tenantId", "status");

-- CreateIndex
CREATE INDEX "Supplier_tenantId_status_idx" ON "Supplier"("tenantId", "status");

-- CreateIndex
CREATE INDEX "FinancialAccount_tenantId_companyId_idx" ON "FinancialAccount"("tenantId", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Payable_reimbursedByReceivableId_key" ON "Payable"("reimbursedByReceivableId");

-- CreateIndex
CREATE INDEX "Payable_tenantId_status_idx" ON "Payable"("tenantId", "status");

-- CreateIndex
CREATE INDEX "Payable_tenantId_companyId_competenceDate_idx" ON "Payable"("tenantId", "companyId", "competenceDate");

-- CreateIndex
CREATE INDEX "PayableInstallment_tenantId_dueDate_status_idx" ON "PayableInstallment"("tenantId", "dueDate", "status");

-- CreateIndex
CREATE INDEX "Payment_tenantId_payableInstallmentId_idx" ON "Payment"("tenantId", "payableInstallmentId");

-- CreateIndex
CREATE INDEX "Receivable_tenantId_status_idx" ON "Receivable"("tenantId", "status");

-- CreateIndex
CREATE INDEX "Receivable_tenantId_companyId_competenceDate_idx" ON "Receivable"("tenantId", "companyId", "competenceDate");

-- CreateIndex
CREATE INDEX "ReceivableInstallment_tenantId_dueDate_status_idx" ON "ReceivableInstallment"("tenantId", "dueDate", "status");

-- CreateIndex
CREATE INDEX "Receipt_tenantId_receivableInstallmentId_idx" ON "Receipt"("tenantId", "receivableInstallmentId");

-- CreateIndex
CREATE INDEX "RepasseRule_tenantId_receivableId_idx" ON "RepasseRule"("tenantId", "receivableId");

-- CreateIndex
CREATE INDEX "RepasseProvision_tenantId_repasseRuleId_idx" ON "RepasseProvision"("tenantId", "repasseRuleId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticTemplateBlock_n_key" ON "DiagnosticTemplateBlock"("n");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticTemplateQuestion_n_key" ON "DiagnosticTemplateQuestion"("n");

-- CreateIndex
CREATE INDEX "Diagnostic_tenantId_createdAt_idx" ON "Diagnostic"("tenantId", "createdAt");

-- AddForeignKey
ALTER TABLE "ChartOfAccount" ADD CONSTRAINT "ChartOfAccount_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ChartOfAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialAccount" ADD CONSTRAINT "FinancialAccount_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payable" ADD CONSTRAINT "Payable_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payable" ADD CONSTRAINT "Payable_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payable" ADD CONSTRAINT "Payable_chartOfAccountId_fkey" FOREIGN KEY ("chartOfAccountId") REFERENCES "ChartOfAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payable" ADD CONSTRAINT "Payable_reimbursedByCustomerId_fkey" FOREIGN KEY ("reimbursedByCustomerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payable" ADD CONSTRAINT "Payable_reimbursedByReceivableId_fkey" FOREIGN KEY ("reimbursedByReceivableId") REFERENCES "Receivable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayableInstallment" ADD CONSTRAINT "PayableInstallment_payableId_fkey" FOREIGN KEY ("payableId") REFERENCES "Payable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_payableInstallmentId_fkey" FOREIGN KEY ("payableInstallmentId") REFERENCES "PayableInstallment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receivable" ADD CONSTRAINT "Receivable_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receivable" ADD CONSTRAINT "Receivable_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receivable" ADD CONSTRAINT "Receivable_chartOfAccountId_fkey" FOREIGN KEY ("chartOfAccountId") REFERENCES "ChartOfAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReceivableInstallment" ADD CONSTRAINT "ReceivableInstallment_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "Receivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_receivableInstallmentId_fkey" FOREIGN KEY ("receivableInstallmentId") REFERENCES "ReceivableInstallment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepasseRule" ADD CONSTRAINT "RepasseRule_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "Receivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepasseRule" ADD CONSTRAINT "RepasseRule_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepasseProvision" ADD CONSTRAINT "RepasseProvision_repasseRuleId_fkey" FOREIGN KEY ("repasseRuleId") REFERENCES "RepasseRule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepasseProvision" ADD CONSTRAINT "RepasseProvision_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "Receipt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepasseProvision" ADD CONSTRAINT "RepasseProvision_payableId_fkey" FOREIGN KEY ("payableId") REFERENCES "Payable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticTemplateQuestion" ADD CONSTRAINT "DiagnosticTemplateQuestion_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "DiagnosticTemplateBlock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
