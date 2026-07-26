import { notFound } from "next/navigation";
import {
  getDiagnosticById,
} from "@/modules/diagnostics/repository/diagnostic.repository";
import { getTemplateBlocks } from "@/modules/diagnostics/services/diagnostic.service";
import { DiagnosticWorkspace } from "@/modules/diagnostics/components/diagnostic-workspace";
import type { DiagnosticAnswers } from "@/modules/diagnostics/domain/types";

export default async function DiagnosticDetailPage({
  params,
}: {
  params: Promise<{ tenant: string; id: string }>;
}) {
  const { tenant: tenantId, id } = await params;
  const [diagnostic, blocks] = await Promise.all([getDiagnosticById(id), getTemplateBlocks()]);
  if (!diagnostic || diagnostic.tenantId !== tenantId) notFound();

  return (
    <DiagnosticWorkspace
      diagnostic={{
        id: diagnostic.id,
        tenantId: diagnostic.tenantId,
        razaoSocial: diagnostic.razaoSocial,
        document: diagnostic.document,
        responsavel: diagnostic.responsavel,
        segmento: diagnostic.segmento,
        faturamentoMedioMensal: diagnostic.faturamentoMedioMensal?.toString() ?? null,
        numeroFuncionarios: diagnostic.numeroFuncionarios,
        tempoEmpresa: diagnostic.tempoEmpresa,
        cidadeEstado: diagnostic.cidadeEstado,
        email: diagnostic.email,
        whatsapp: diagnostic.whatsapp,
        consultor: diagnostic.consultor,
        meetingDate: diagnostic.meetingDate?.toISOString() ?? null,
        reportDueDate: diagnostic.reportDueDate?.toISOString() ?? null,
        projectNumber: diagnostic.projectNumber,
        phase: diagnostic.phase,
        paymentConfirmed: diagnostic.paymentConfirmed,
        docsReceived: diagnostic.docsReceived,
        analysisStatus: diagnostic.analysisStatus,
        proposalSent: diagnostic.proposalSent,
        initialContext: diagnostic.initialContext,
        answers: diagnostic.answers as DiagnosticAnswers,
        behavioralNotes: diagnostic.behavioralNotes,
      }}
      blocks={blocks}
    />
  );
}
