"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  closePeriodAction,
  reopenPeriodAction,
} from "@/modules/period-closing/actions/period-closing.actions";

export function PeriodClosingButton({
  tenantId,
  companyId,
  yearMonth,
  monthLabel,
  isClosed,
}: {
  tenantId: string;
  companyId: string;
  yearMonth: string;
  monthLabel: string;
  isClosed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const action = isClosed ? reopenPeriodAction : closePeriodAction;
      const result = await action(tenantId, companyId, yearMonth);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(isClosed ? "Mês reaberto." : "Mês fechado.");
        setOpen(false);
      }
    });
  }

  return (
    <>
      <Button variant={isClosed ? "outline" : "default"} onClick={() => setOpen(true)}>
        {isClosed ? "Reabrir mês" : "Fechar mês"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isClosed ? "Reabrir" : "Fechar"} {monthLabel}?</DialogTitle>
            <DialogDescription>
              {isClosed
                ? "O mês volta a aceitar novos lançamentos e cancelamentos com competência neste período."
                : "Depois de fechado, não será possível criar ou cancelar lançamentos com competência neste mês. Dar baixa/receber continua liberado normalmente."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button onClick={confirm} disabled={pending}>
              {pending ? "Salvando..." : isClosed ? "Reabrir mês" : "Fechar mês"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
