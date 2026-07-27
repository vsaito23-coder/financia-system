"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/shared/db/prisma";
import { requireCurrentUserId } from "@/shared/actor/current-user";
import { getUserById, findUserByEmail } from "@/modules/account/repository/account.repository";
import { ROLES_REQUIRING_TENANT } from "@/modules/account/domain/roles";
import { audit } from "@/shared/audit/log";

/** Tenant fixo usado só para registrar auditoria de ações de conta (não são ações de um cliente específico). */
const EVOLUI_INTERNAL_TENANT_ID = "evolui-internal-tenant";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual"),
    newPassword: z.string().min(8, "A nova senha precisa ter pelo menos 8 caracteres"),
    confirmPassword: z.string().min(1, "Confirme a nova senha"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "A confirmação não confere com a nova senha",
    path: ["confirmPassword"],
  });

export interface ChangePasswordState {
  error?: string;
  success?: boolean;
}

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  try {
    const userId = await requireCurrentUserId();
    const user = await getUserById(userId);
    if (!user) return { error: "Usuário não encontrado." };

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) return { error: "Senha atual incorreta." };

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    await audit({
      tenantId: EVOLUI_INTERNAL_TENANT_ID,
      userId,
      action: "USER_CHANGE_PASSWORD",
      entity: "User",
      entityId: userId,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível trocar a senha." };
  }

  return { success: true };
}

const createSecondaryUserSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome"),
  email: z.string().trim().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres"),
  role: z.enum([
    "SUPERADMIN",
    "EVOLUI_ADMIN",
    "EVOLUI_ANALYST",
    "OFFICE_MANAGER",
    "PARTNER_DIRECTOR",
    "VIEWER",
  ]),
  tenantIds: z.array(z.string()).default([]),
});

export interface CreateSecondaryUserState {
  error?: string;
  success?: boolean;
}

export async function createSecondaryUserAction(
  _prevState: CreateSecondaryUserState,
  formData: FormData
): Promise<CreateSecondaryUserState> {
  const parsed = createSecondaryUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
    tenantIds: formData.getAll("tenantIds"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }

  const requiresTenant = ROLES_REQUIRING_TENANT.includes(parsed.data.role);
  if (requiresTenant && parsed.data.tenantIds.length === 0) {
    return { error: "Selecione ao menos um cliente para este papel." };
  }

  try {
    const currentUserId = await requireCurrentUserId();
    const currentUser = await getUserById(currentUserId);
    if (!currentUser || currentUser.role !== "SUPERADMIN") {
      return { error: "Só um superadmin pode criar acessos secundários." };
    }

    const existing = await findUserByEmail(parsed.data.email);
    if (existing) return { error: "Já existe um usuário com este e-mail." };

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const newUser = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        passwordHash,
      },
    });

    if (requiresTenant) {
      await prisma.userTenant.createMany({
        data: parsed.data.tenantIds.map((tenantId) => ({
          userId: newUser.id,
          tenantId,
          role: parsed.data.role,
          status: "ACTIVE" as const,
        })),
      });
    }

    await audit({
      tenantId: EVOLUI_INTERNAL_TENANT_ID,
      userId: currentUserId,
      action: "USER_CREATE_SECONDARY_ACCESS",
      entity: "User",
      entityId: newUser.id,
      afterValue: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role },
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Não foi possível criar o acesso." };
  }

  revalidatePath("/account");
  return { success: true };
}
