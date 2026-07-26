"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generatePayableFromProvisionAction } from "@/modules/repasses/actions/repasse.actions";

export function GeneratePayableButton({
  tenantId,
  provisionId,
}: {
  tenantId: string;
  provisionId: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await generatePayableFromProvisionAction(tenantId, provisionId);
          if (result.error) {
            toast.error(result.error);
          } else {
            toast.success("Conta a pagar de repasse gerada.");
          }
        });
      }}
    >
      Gerar conta a pagar
    </Button>
  );
}
