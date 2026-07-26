import { prisma } from "@/shared/db/prisma";
import { listTemplateBlocks } from "@/modules/diagnostics/repository/diagnostic.repository";
import { calcPillars, overallIndex } from "@/modules/diagnostics/domain/pillars";
import { totalScore, behaviorProfileInfo, maturityLevelInfo } from "@/modules/diagnostics/domain/scoring";
import type { TemplateBlock, TemplateOption, DiagnosticAnswers } from "@/modules/diagnostics/domain/types";

export async function getTemplateBlocks(): Promise<TemplateBlock[]> {
  const blocks = await listTemplateBlocks();
  return blocks.map((b) => ({
    id: b.id,
    n: b.n,
    title: b.title,
    questions: b.questions.map((q) => ({
      id: q.id,
      n: q.n,
      text: q.text,
      options: q.options as unknown as TemplateOption[],
    })),
  }));
}

export async function createDiagnostic(tenantId: string, createdById: string) {
  const year = new Date().getFullYear();
  const num = String(Math.floor(Math.random() * 900 + 100));
  return prisma.diagnostic.create({
    data: {
      tenantId,
      createdById,
      projectNumber: `RXBPO-${year}-${num}`,
    },
  });
}

/** Recalcula e persiste os campos de resultado a partir de `answers` — chamado após toda alteração de resposta. */
async function recomputeAndSave(diagnosticId: string, answers: DiagnosticAnswers) {
  const blocks = await getTemplateBlocks();
  const total = totalScore(blocks, answers);
  const pillars = calcPillars(blocks, answers);
  const pct = overallIndex(pillars);

  return prisma.diagnostic.update({
    where: { id: diagnosticId },
    data: {
      answers: answers as never,
      totalScore: total,
      overallIndex: pct,
      maturityLevel: maturityLevelInfo(pct).key,
      behaviorProfile: behaviorProfileInfo(total).key,
    },
  });
}

export async function answerQuestion(diagnosticId: string, questionN: number, letter: string) {
  const diagnostic = await prisma.diagnostic.findUniqueOrThrow({ where: { id: diagnosticId } });
  const answers = { ...(diagnostic.answers as DiagnosticAnswers), [String(questionN)]: letter };
  return recomputeAndSave(diagnosticId, answers);
}

export interface UpdateFichaInput {
  razaoSocial?: string;
  document?: string;
  responsavel?: string;
  segmento?: string;
  faturamentoMedioMensal?: string;
  numeroFuncionarios?: number;
  tempoEmpresa?: string;
  cidadeEstado?: string;
  email?: string;
  whatsapp?: string;
  consultor?: string;
  meetingDate?: Date;
  reportDueDate?: Date;
  phase?: "ONBOARDING" | "DIAGNOSTICO" | "ANALISE" | "PROPOSTA" | "FECHAMENTO";
  paymentConfirmed?: boolean;
  docsReceived?: "NAO" | "PARCIAL" | "SIM";
  analysisStatus?: "NAO_INICIADO" | "EM_ANDAMENTO" | "CONCLUIDA";
  proposalSent?: boolean;
  initialContext?: string;
}

export function updateDiagnosticFicha(diagnosticId: string, input: UpdateFichaInput) {
  return prisma.diagnostic.update({ where: { id: diagnosticId }, data: input });
}

export function updateBehavioralNotes(diagnosticId: string, notes: string) {
  return prisma.diagnostic.update({ where: { id: diagnosticId }, data: { behavioralNotes: notes } });
}
