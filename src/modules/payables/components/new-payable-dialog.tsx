"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  createPayableAction,
  type CreatePayableState,
} from "@/modules/payables/actions/payable.actions";

const initialState: CreatePayableState = {};

interface Option {
  id: string;
  label: string;
}

type LaunchType = "UNICO" | "PARCELADO" | "RECORRENTE";

export function NewPayableDialog({
  tenantId,
  suppliers,
  accounts,
  customers,
}: {
  tenantId: string;
  suppliers: Option[];
  accounts: Option[];
  customers: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [reimbursable, setReimbursable] = useState(false);
  const [launchType, setLaunchType] = useState<LaunchType>("UNICO");
  const [state, formAction, pending] = useActionState(
    async (prevState: CreatePayableState, formData: FormData) => {
      const result = await createPayableAction(prevState, formData);
      if (!result.error) setOpen(false);
      return result;
    },
    initialState
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={suppliers.length === 0 || accounts.length === 0}>
          + Nova conta a pagar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova conta a pagar</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="tenantId" value={tenantId} />
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Input id="description" name="description" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplierId">Fornecedor</Label>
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
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="launchType">Tipo de lançamento</Label>
              <Select
                name="launchType"
                value={launchType}
                onValueChange={(v) => setLaunchType(v as LaunchType)}
              >
                <SelectTrigger id="launchType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNICO">Pagamento único</SelectItem>
                  <SelectItem value="PARCELADO">Parcelado (contrato)</SelectItem>
                  <SelectItem value="RECORRENTE">Recorrente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="plannedPaymentMethod">Forma de pagamento prevista</Label>
              <Select name="plannedPaymentMethod">
                <SelectTrigger id="plannedPaymentMethod">
                  <SelectValue placeholder="Não definida" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BOLETO">Boleto</SelectItem>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="TED">TED</SelectItem>
                  <SelectItem value="CARTAO">Cartão</SelectItem>
                  <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                  <SelectItem value="OUTRO">Outro</SelectItem>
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
              <Label htmlFor="competenceDate">Competência</Label>
              <Input id="competenceDate" name="competenceDate" type="date" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="firstDueDate">
                {launchType === "UNICO" ? "Vencimento" : "1º vencimento"}
              </Label>
              <Input id="firstDueDate" name="firstDueDate" type="date" required />
            </div>
          </div>
          <div className="space-y-2 rounded-md border p-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="isReimbursable"
                name="isReimbursable"
                checked={reimbursable}
                onCheckedChange={(v) => setReimbursable(v === true)}
              />
              <Label htmlFor="isReimbursable" className="cursor-pointer font-normal">
                Custa reembolsável pelo cliente
              </Label>
            </div>
            {reimbursable && (
              <div className="space-y-2">
                <Label htmlFor="reimbursedByCustomerId">Cliente que reembolsa</Label>
                <Select name="reimbursedByCustomerId">
                  <SelectTrigger id="reimbursedByCustomerId">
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
            )}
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
