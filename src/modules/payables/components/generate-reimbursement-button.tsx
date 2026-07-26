"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateReimbursementReceivableAction } from "@/modules/payables/actions/payable.actions";

export function GenerateReimbursementButton({
  tenantId,
  payableId,
}: {
  tenantId: string;
  payableId: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await generateReimbursementReceivableAction(tenantId, payableId);
          if (result.error) {
            toast.error(result.error);
          } else {
            toast.success("Cobrança gerada em contas a receber.");
          }
        });
      }}
    >
      Gerar cobrança ao cliente
    </Button>
  );
}
