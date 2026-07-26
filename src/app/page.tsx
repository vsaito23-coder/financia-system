import Link from "next/link";
import { redirect } from "next/navigation";
import { listTenantsForUser } from "@/modules/tenants/repository/tenant.repository";
import { NewTenantDialog } from "@/modules/tenants/components/new-tenant-dialog";
import { getCurrentUser } from "@/shared/actor/current-user";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const tenants = await listTenantsForUser(user.id, user.role === "SUPERADMIN");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
          <p className="text-sm text-muted-foreground">
            Escritórios de advocacia atendidos pela Evolui Finance.
          </p>
        </div>
        {user.role === "SUPERADMIN" && <NewTenantDialog />}
      </div>

      {tenants.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum cliente vinculado à sua conta ainda.
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {tenants.map((tenant) => (
            <li key={tenant.id}>
              <Link
                href={`/${tenant.id}/dashboard`}
                className="flex items-center justify-between px-4 py-3 hover:bg-accent"
              >
                <span className="font-medium">{tenant.name}</span>
                <span className="text-xs text-muted-foreground">
                  {tenant.companies[0]?.document}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
