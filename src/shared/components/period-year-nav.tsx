"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Espera `year` no formato AAAA. */
export function PeriodYearNav({ year }: { year: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function go(offset: number) {
    const next = String(Number(year) + offset);
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", next);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => go(-1)} aria-label="Ano anterior">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[60px] text-center text-sm font-medium">{year}</span>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => go(1)} aria-label="Próximo ano">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
