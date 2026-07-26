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
import { cancelContractAction } from "@/modules/contracts/actions/contract.actions";

export function CancelContractButton({
  tenantId,
  contractId,
}: {
  tenantId: string;
  contractId: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await cancelContractAction(tenantId, contractId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Contrato cancelado.");
        setOpen(false);
      }
    });
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Cancelar contrato
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar este contrato?</DialogTitle>
            <DialogDescription>
              A conta a receber gerada por este contrato também será cancelada. Parcelas já
              recebidas não são desfeitas — só as ainda em aberto deixam de valer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={confirm} disabled={pending}>
              {pending ? "Cancelando..." : "Cancelar contrato"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
