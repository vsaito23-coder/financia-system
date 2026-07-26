"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/shared/db/prisma";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { audit } from "@/shared/audit/log";

const createSupplierSchema = z.object({
  tenantId: z.string().min(1),
  name: z.string().trim().min(1, "Informe o nome"),
  document: z.string().trim().min(1, "Informe o documento"),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  pixKey: z.string().trim().optional(),
});

export interface CreateSupplierState {
  error?: string;
}

export async function createSupplierAction(
  _prevState: CreateSupplierState,
  formData: FormData
): Promise<CreateSupplierState> {
  const parsed = createSupplierSchema.safeParse({
    tenantId: formData.get("tenantId"),
    name: formData.get("name"),
    document: formData.get("document"),
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    pixKey: formData.get("pixKey") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const supplier = await prisma.supplier.create({ data: parsed.data });
    await audit({
      tenantId: parsed.data.tenantId,
      userId,
      action: "SUPPLIER_CREATE",
      entity: "Supplier",
      entityId: supplier.id,
      afterValue: parsed.data,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o fornecedor." };
  }

  revalidatePath(`/${parsed.data.tenantId}/suppliers`);
  return {};
}
