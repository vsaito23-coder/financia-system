import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/actor/current-user";
import { listUsersWithAccess } from "@/modules/account/repository/account.repository";
import { listTenants } from "@/modules/tenants/repository/tenant.repository";
import { ChangePasswordDialog } from "@/modules/account/components/change-password-dialog";
import { CreateSecondaryUserDialog } from "@/modules/account/components/create-secondary-user-dialog";
import { ROLE_LABELS } from "@/modules/account/domain/roles";
import { StatusBadge } from "@/shared/components/status-badge";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isSuperAdmin = user.role === "SUPERADMIN";
  const [users, tenants] = await Promise.all([
    isSuperAdmin ? listUsersWithAccess() : Promise.resolve([]),
    isSuperAdmin ? listTenants() : Promise.resolve([]),
  ]);

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Minha conta</h1>
        <p className="text-sm text-muted-foreground">{user.name} · {user.email}</p>
        <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role] ?? user.role}</p>
      </div>

      <div className="flex items-center gap-3">
        <ChangePasswordDialog />
        {isSuperAdmin && (
          <CreateSecondaryUserDialog
            tenants={tenants.map((t) => ({ id: t.id, label: t.name }))}
          />
        )}
      </div>

      {isSuperAdmin && (
        <div>
          <h2 className="mb-3 text-lg font-semibold tracking-tight">Acessos do sistema</h2>
          <ul className="divide-y rounded-lg border">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                  {u.userTenants.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Clientes: {u.userTenants.map((ut) => ut.tenant.name).join(", ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{ROLE_LABELS[u.role] ?? u.role}</span>
                  <StatusBadge
                    label={u.status === "ACTIVE" ? "Ativo" : "Inativo"}
                    tone={u.status === "ACTIVE" ? "success" : "neutral"}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
