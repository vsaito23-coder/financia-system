"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "dashboard", label: "Visão geral" },
  { href: "dre", label: "DRE" },
  { href: "cash-flow", label: "Fluxo de Caixa" },
  { href: "chart-of-accounts", label: "Plano de contas" },
  { href: "customers", label: "Clientes" },
  { href: "contracts", label: "Contratos" },
  { href: "suppliers", label: "Fornecedores" },
  { href: "financial-accounts", label: "Contas bancárias" },
  { href: "payables", label: "Contas a pagar" },
  { href: "receivables", label: "Contas a receber" },
  { href: "repasses", label: "Repasses" },
  { href: "diagnostics", label: "Diagnóstico financeiro" },
];

export function TenantNav({ tenantId }: { tenantId: string }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {NAV_ITEMS.map((item) => {
        const href = `/${tenantId}/${item.href}`;
        const active = pathname?.startsWith(href);
        return (
          <Link
            key={item.href}
            href={href}
            className={cn(
              "shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-white/10 text-white"
                : "text-white/70 hover:bg-white/5 hover:text-white"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
