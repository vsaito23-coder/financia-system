"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/shared/db/prisma";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

const createCustomerSchema = z.object({
  tenantId: z.string().min(1),
  personType: z.enum(["PF", "PJ"]),
  name: z.string().trim().min(1, "Informe o nome"),
  document: z.string().trim().min(1, "Informe o documento"),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
});

export interface CreateCustomerState {
  error?: string;
}

export async function createCustomerAction(
  _prevState: CreateCustomerState,
  formData: FormData
): Promise<CreateCustomerState> {
  const parsed = createCustomerSchema.safeParse({
    tenantId: formData.get("tenantId"),
    personType: formData.get("personType"),
    name: formData.get("name"),
    document: formData.get("document"),
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const customer = await prisma.customer.create({ data: parsed.data });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "CUSTOMER_CREATE",
      entity: "Customer",
      entityId: customer.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o cliente." };
  }

  revalidatePath(`/${parsed.data.tenantId}/customers`);
  return {};
}
