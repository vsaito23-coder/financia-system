"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MONTH_LABEL = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Espera `month` no formato AAAA-MM (mês de vencimento sendo filtrado). */
export function PeriodMonthNav({ month }: { month: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1, 1));
  const rawLabel = MONTH_LABEL.format(date);
  const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);

  function go(offset: number) {
    const next = new Date(Date.UTC(year, m - 1 + offset, 1));
    const nextMonth = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", nextMonth);
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => go(-1)} aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[140px] text-center text-sm font-medium">{label}</span>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => go(1)} aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
