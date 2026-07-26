"use server";

import { revalidatePath } from "next/cache";
import { closePeriod, reopenPeriod } from "@/modules/period-closing/services/period-closing.service";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

export async function closePeriodAction(
  tenantId: string,
  companyId: string,
  yearMonth: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    const closing = await closePeriod(tenantId, companyId, yearMonth, userId);
    await audit({
      tenantId,
      userId,
      action: "PERIOD_CLOSE",
      entity: "PeriodClosing",
      entityId: closing.id,
      afterValue: { yearMonth },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível fechar o mês." };
  }
  revalidatePath(`/${tenantId}/dre`);
  return {};
}

export async function reopenPeriodAction(
  tenantId: string,
  companyId: string,
  yearMonth: string
): Promise<{ error?: string }> {
  try {
    const userId = await requireCurrentUserId();
    await reopenPeriod(tenantId, companyId, yearMonth);
    await audit({
      tenantId,
      userId,
      action: "PERIOD_REOPEN",
      entity: "PeriodClosing",
      entityId: `${companyId}:${yearMonth}`,
      afterValue: { yearMonth },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível reabrir o mês." };
  }
  revalidatePath(`/${tenantId}/dre`);
  return {};
}
