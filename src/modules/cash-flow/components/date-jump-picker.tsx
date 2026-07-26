"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { CashFlowGranularity } from "@/modules/cash-flow/services/cash-flow.service";

/**
 * Calendário pra pular direto pra uma data. O parâmetro que muda depende da granularidade ativa:
 * dia/semana pulam de mês (mostram os buckets daquele mês), mês pula de ano; ano tem janela fixa
 * e não precisa de data (o componente nem renderiza nesse caso).
 */
export function DateJumpPicker({ granularity }: { granularity: CashFlowGranularity }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  if (granularity === "ano") return null;

  function handleSelect(date: Date | undefined) {
    if (!date) return;
    const params = new URLSearchParams(searchParams.toString());
    if (granularity === "mes") {
      params.set("year", String(date.getFullYear()));
    } else {
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      params.set("month", month);
    }
    router.push(`${pathname}?${params.toString()}`);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CalendarIcon className="h-4 w-4" />
          Ir para data
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" locale={ptBR} onSelect={handleSelect} />
      </PopoverContent>
    </Popover>
  );
}
