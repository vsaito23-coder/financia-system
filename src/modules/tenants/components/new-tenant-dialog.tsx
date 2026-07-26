"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  createTenantAction,
  type CreateTenantState,
} from "@/modules/tenants/actions/tenant.actions";

const initialState: CreateTenantState = {};

export function NewTenantDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prevState: CreateTenantState, formData: FormData) => {
      const result = await createTenantAction(prevState, formData);
      if (!result.error) {
        setOpen(false);
      }
      return result;
    },
    initialState
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>+ Novo cliente</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo cliente Evolui</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do escritório</Label>
            <Input id="name" name="name" placeholder="Ex.: Barros & Associados" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="document">CNPJ ou CPF</Label>
            <Input id="document" name="document" placeholder="00.000.000/0000-00" required />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Criando..." : "Criar cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
