"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { CashFlowGranularity } from "@/modules/cash-flow/services/cash-flow.service";

const OPTIONS: { value: CashFlowGranularity; label: string }[] = [
  { value: "dia", label: "Dia" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mês" },
  { value: "ano", label: "Ano" },
];

export function GranularityTabs({ granularity }: { granularity: CashFlowGranularity }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function go(value: CashFlowGranularity) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("granularity", value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="inline-flex rounded-md border bg-background p-0.5">
      {OPTIONS.map((opt) => (
        <Button
          key={opt.value}
          type="button"
          size="sm"
          variant={granularity === opt.value ? "default" : "ghost"}
          className="h-7 px-3"
          onClick={() => go(opt.value)}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}
