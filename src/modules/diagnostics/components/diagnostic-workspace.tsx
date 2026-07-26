"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { TemplateBlock, DiagnosticAnswers } from "@/modules/diagnostics/domain/types";
import { totalAnswered, totalQuestions } from "@/modules/diagnostics/domain/scoring";
import { FichaTab } from "./ficha-tab";
import { QuestionsTab } from "./questions-tab";
import { MatrizTab } from "./matriz-tab";

export interface DiagnosticData {
  id: string;
  tenantId: string;
  razaoSocial: string | null;
  document: string | null;
  responsavel: string | null;
  segmento: string | null;
  faturamentoMedioMensal: string | null;
  numeroFuncionarios: number | null;
  tempoEmpresa: string | null;
  cidadeEstado: string | null;
  email: string | null;
  whatsapp: string | null;
  consultor: string | null;
  meetingDate: string | null;
  reportDueDate: string | null;
  projectNumber: string;
  phase: string;
  paymentConfirmed: boolean;
  docsReceived: string;
  analysisStatus: string;
  proposalSent: boolean;
  initialContext: string | null;
  answers: DiagnosticAnswers;
  behavioralNotes: string | null;
}

const TABS = [
  { key: "ficha", label: "Ficha do projeto" },
  { key: "diagnostico", label: "Diagnóstico financeiro" },
  { key: "matriz", label: "Matriz de maturidade" },
] as const;

export function DiagnosticWorkspace({
  diagnostic,
  blocks,
}: {
  diagnostic: DiagnosticData;
  blocks: TemplateBlock[];
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("ficha");
  const answered = totalAnswered(blocks, diagnostic.answers);
  const total = totalQuestions(blocks);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {diagnostic.razaoSocial || "Diagnóstico sem nome"}
        </h1>
        <p className="text-sm text-muted-foreground">{diagnostic.projectNumber}</p>
      </div>

      <div className="flex gap-2 border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {t.key === "diagnostico" && (
              <span className="ml-1.5 text-xs text-muted-foreground">
                ({answered}/{total})
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "ficha" && <FichaTab diagnostic={diagnostic} />}
      {tab === "diagnostico" && (
        <QuestionsTab
          tenantId={diagnostic.tenantId}
          diagnosticId={diagnostic.id}
          blocks={blocks}
          answers={diagnostic.answers}
          behavioralNotes={diagnostic.behavioralNotes}
        />
      )}
      {tab === "matriz" && (
        <MatrizTab blocks={blocks} answers={diagnostic.answers} answered={answered} />
      )}
    </div>
  );
}
