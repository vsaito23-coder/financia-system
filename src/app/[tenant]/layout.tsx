import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTenantById } from "@/modules/tenants/repository/tenant.repository";
import { getCurrentUserId } from "@/shared/actor/current-user";
import { assertTenantAccess } from "@/shared/actor/tenant-access";
import { TenantNav } from "./tenant-nav";

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: tenantId } = await params;
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  await assertTenantAccess(userId, tenantId);

  const tenant = await getTenantById(tenantId);
  if (!tenant) notFound();

  return (
    <div className="flex min-h-[calc(100vh-49px)] flex-col md:flex-row">
      <aside className="flex flex-col gap-4 bg-sidebar p-4 text-sidebar-foreground md:w-64 md:shrink-0">
        <div>
          <Link href="/" className="text-xs text-white/60 hover:text-white">
            ← Todos os clientes
          </Link>
          <h2 className="mt-1 truncate text-base font-semibold">{tenant.name}</h2>
        </div>
        <TenantNav tenantId={tenantId} />
      </aside>
      <main className="flex-1 overflow-x-hidden p-4 md:p-8">{children}</main>
    </div>
  );
}
