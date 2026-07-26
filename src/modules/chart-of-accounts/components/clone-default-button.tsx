"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cloneDefaultChartOfAccountsAction } from "@/modules/chart-of-accounts/actions/chart-of-account.actions";

export function CloneDefaultButton({ tenantId }: { tenantId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await cloneDefaultChartOfAccountsAction(tenantId);
          if (result.error) {
            toast.error(result.error);
          } else {
            toast.success("Plano de contas padrão clonado.");
          }
        });
      }}
    >
      {pending ? "Clonando..." : "Clonar plano padrão Evolui"}
    </Button>
  );
}
