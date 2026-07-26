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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createRepasseRuleAction,
  type CreateRepasseRuleState,
} from "@/modules/repasses/actions/repasse.actions";

const initialState: CreateRepasseRuleState = {};

interface Option {
  id: string;
  label: string;
}

export function NewRepasseRuleDialog({
  tenantId,
  receivables,
  suppliers,
}: {
  tenantId: string;
  receivables: Option[];
  suppliers: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [basis, setBasis] = useState<"PERCENT_RECEIVED" | "FIXED_AMOUNT">("PERCENT_RECEIVED");
  const [state, formAction, pending] = useActionState(
    async (prevState: CreateRepasseRuleState, formData: FormData) => {
      const result = await createRepasseRuleAction(prevState, formData);
      if (!result.error) setOpen(false);
      return result;
    },
    initialState
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={receivables.length === 0 || suppliers.length === 0}>
          + Nova regra de repasse
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova regra de repasse</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="tenantId" value={tenantId} />
          <div className="space-y-2">
            <Label htmlFor="receivableId">Conta a receber</Label>
            <Select name="receivableId">
              <SelectTrigger id="receivableId">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {receivables.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="supplierId">Parceiro / correspondente</Label>
            <Select name="supplierId">
              <SelectTrigger id="supplierId">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="basis">Base de cálculo</Label>
              <Select name="basis" value={basis} onValueChange={(v) => setBasis(v as typeof basis)}>
                <SelectTrigger id="basis">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT_RECEIVED">% do valor recebido</SelectItem>
                  <SelectItem value="FIXED_AMOUNT">Valor fixo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {basis === "PERCENT_RECEIVED" ? (
              <div className="space-y-2">
                <Label htmlFor="percent">Percentual (%)</Label>
                <Input id="percent" name="percent" placeholder="30" />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="fixedAmount">Valor fixo (R$)</Label>
                <Input id="fixedAmount" name="fixedAmount" placeholder="500,00" />
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            A provisão de repasse só é gerada quando existir um recebimento para essa conta a
            receber — nunca sobre valor ainda não recebido.
          </p>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
