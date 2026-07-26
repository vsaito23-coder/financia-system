"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createDiagnosticAction } from "@/modules/diagnostics/actions/diagnostic.actions";

export function NewDiagnosticButton({ tenantId }: { tenantId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await createDiagnosticAction(tenantId);
          if (result?.error) {
            toast.error(result.error);
          }
        });
      }}
    >
      {pending ? "Criando..." : "+ Novo diagnóstico"}
    </Button>
  );
}
