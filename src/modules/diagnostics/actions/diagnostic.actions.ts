"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createDiagnostic,
  answerQuestion,
  updateDiagnosticFicha,
  updateBehavioralNotes,
  type UpdateFichaInput,
} from "@/modules/diagnostics/services/diagnostic.service";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

export async function createDiagnosticAction(tenantId: string): Promise<{ error?: string }> {
  let diagnosticId: string;
  try {
    const userId = await requireCurrentUserId();
    const diagnostic = await createDiagnostic(tenantId, userId);
    await audit({
      tenantId,
      userId,
      action: "DIAGNOSTIC_CREATE",
      entity: "Diagnostic",
      entityId: diagnostic.id,
    });
    diagnosticId = diagnostic.id;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o diagnóstico." };
  }
  revalidatePath(`/${tenantId}/diagnostics`);
  redirect(`/${tenantId}/diagnostics/${diagnosticId}`);
}

export async function answerQuestionAction(
  tenantId: string,
  diagnosticId: string,
  questionN: number,
  letter: string
) {
  await answerQuestion(diagnosticId, questionN, letter);
  revalidatePath(`/${tenantId}/diagnostics/${diagnosticId}`);
}

export async function updateFichaFieldAction(
  tenantId: string,
  diagnosticId: string,
  patch: UpdateFichaInput
) {
  await updateDiagnosticFicha(diagnosticId, patch);
  revalidatePath(`/${tenantId}/diagnostics/${diagnosticId}`);
}

export async function updateBehavioralNotesAction(
  tenantId: string,
  diagnosticId: string,
  notes: string
) {
  await updateBehavioralNotes(diagnosticId, notes);
  revalidatePath(`/${tenantId}/diagnostics/${diagnosticId}`);
}
