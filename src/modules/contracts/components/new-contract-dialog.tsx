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
  createContractAction,
  type CreateContractState,
} from "@/modules/contracts/actions/contract.actions";

const initialState: CreateContractState = {};

interface Option {
  id: string;
  label: string;
}

type LaunchType = "UNICO" | "PARCELADO" | "RECORRENTE";

export function NewContractDialog({
  tenantId,
  customers,
  accounts,
}: {
  tenantId: string;
  customers: Option[];
  accounts: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [launchType, setLaunchType] = useState<LaunchType>("RECORRENTE");
  const [state, formAction, pending] = useActionState(
    async (prevState: CreateContractState, formData: FormData) => {
      const result = await createContractAction(prevState, formData);
      if (!result.error) setOpen(false);
      return result;
    },
    initialState
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={customers.length === 0 || accounts.length === 0}>+ Novo contrato</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo contrato</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="tenantId" value={tenantId} />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contractNumber">Número do contrato</Label>
              <Input id="contractNumber" name="contractNumber" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerId">Cliente</Label>
              <Select name="customerId">
                <SelectTrigger id="customerId">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descrição / objeto do contrato</Label>
            <Input id="description" name="description" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chartOfAccountId">Conta do plano</Label>
              <Select name="chartOfAccountId">
                <SelectTrigger id="chartOfAccountId">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="launchType">Tipo de cobrança</Label>
              <Select
                name="launchType"
                value={launchType}
                onValueChange={(v) => setLaunchType(v as LaunchType)}
              >
                <SelectTrigger id="launchType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNICO">Honorário único</SelectItem>
                  <SelectItem value="PARCELADO">Parcelado</SelectItem>
                  <SelectItem value="RECORRENTE">Mensal recorrente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="totalAmount">
                {launchType === "RECORRENTE" ? "Valor de cada parcela (R$)" : "Valor total (R$)"}
              </Label>
              <Input id="totalAmount" name="totalAmount" required />
            </div>
            {launchType === "UNICO" ? (
              <input type="hidden" name="installmentsCount" value={1} />
            ) : (
              <div className="space-y-2">
                <Label htmlFor="installmentsCount">
                  {launchType === "RECORRENTE" ? "Número de ocorrências" : "Parcelas"}
                </Label>
                <Input
                  id="installmentsCount"
                  name="installmentsCount"
                  type="number"
                  min={2}
                  max={60}
                  defaultValue={launchType === "RECORRENTE" ? 12 : 2}
                  required
                />
              </div>
            )}
          </div>
          {launchType === "RECORRENTE" && (
            <div className="space-y-2">
              <Label htmlFor="recurrenceFrequency">Frequência da recorrência</Label>
              <Select name="recurrenceFrequency" defaultValue="MENSAL">
                <SelectTrigger id="recurrenceFrequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MENSAL">Mensal</SelectItem>
                  <SelectItem value="QUINZENAL">Quinzenal</SelectItem>
                  <SelectItem value="ANUAL">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="signedAt">Data de assinatura</Label>
              <Input id="signedAt" name="signedAt" type="date" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="firstDueDate">
                {launchType === "UNICO" ? "Vencimento" : "1º vencimento"}
              </Label>
              <Input id="firstDueDate" name="firstDueDate" type="date" required />
            </div>
          </div>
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
