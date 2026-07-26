"use client";

import { useActionState, useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  settlePayableInstallmentAction,
  cancelPayableAction,
  type SettlePayableState,
} from "@/modules/payables/actions/payable.actions";

const initialState: SettlePayableState = {};

export function PayableRowActions({
  tenantId,
  payableId,
  installmentId,
  isSettled,
  openBalanceLabel,
  financialAccounts,
}: {
  tenantId: string;
  payableId: string;
  installmentId: string;
  isSettled: boolean;
  openBalanceLabel: string;
  financialAccounts: { id: string; label: string }[];
}) {
  const [settleOpen, setSettleOpen] = useState(false);
  const [cancelPending, startCancelTransition] = useTransition();
  const [state, formAction, pending] = useActionState(
    async (prevState: SettlePayableState, formData: FormData) => {
      const result = await settlePayableInstallmentAction(prevState, formData);
      if (!result.error) setSettleOpen(false);
      return result;
    },
    initialState
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Ações</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(e) => {
            // Sem isso, o Radix devolve o foco ao botão "..." depois que o Dialog já abriu,
            // e o Dialog interpreta a mudança de foco como um clique fora e se fecha sozinho.
            e.preventDefault();
          }}
        >
          {!isSettled && (
            <DropdownMenuItem
              onSelect={() => {
                // Deixa o Radix fechar o dropdown normalmente antes de abrir o Dialog —
                // abrir no mesmo tick (ou impedir o fechamento) deixa os dois abertos ao mesmo tempo.
                setTimeout(() => setSettleOpen(true), 0);
              }}
            >
              Dar baixa
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            variant="destructive"
            disabled={cancelPending}
            onSelect={() => {
              startCancelTransition(async () => {
                const result = await cancelPayableAction(tenantId, payableId);
                if (result.error) {
                  toast.error(result.error);
                } else {
                  toast.success("Lançamento cancelado.");
                }
              });
            }}
          >
            Cancelar lançamento
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={settleOpen} onOpenChange={setSettleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dar baixa — saldo em aberto: {openBalanceLabel}</DialogTitle>
          </DialogHeader>
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="tenantId" value={tenantId} />
            <input type="hidden" name="installmentId" value={installmentId} />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Valor (R$)</Label>
                <Input id="amount" name="amount" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paidAt">Data</Label>
                <Input id="paidAt" name="paidAt" type="date" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="financialAccountId">Conta</Label>
                <Select name="financialAccountId">
                  <SelectTrigger id="financialAccountId">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {financialAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Forma</Label>
                <Select name="paymentMethod" defaultValue="PIX">
                  <SelectTrigger id="paymentMethod">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PIX">PIX</SelectItem>
                    <SelectItem value="TED">TED</SelectItem>
                    <SelectItem value="BOLETO">Boleto</SelectItem>
                    <SelectItem value="CARTAO">Cartão</SelectItem>
                    <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                    <SelectItem value="OUTRO">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Salvando..." : "Confirmar baixa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
