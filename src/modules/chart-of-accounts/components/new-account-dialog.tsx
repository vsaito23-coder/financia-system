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
  createAccountAction,
  type CreateAccountState,
} from "@/modules/chart-of-accounts/actions/chart-of-account.actions";

const KIND_LABELS: Record<string, string> = {
  RECEITA: "Receita",
  CUSTO_DIRETO: "Custo direto",
  DESPESA_PESSOAL: "Despesa com pessoal",
  DESPESA_ADMINISTRATIVA: "Despesa administrativa",
  DESPESA_COMERCIAL: "Despesa comercial",
  DESPESA_FINANCEIRA: "Despesa financeira",
  TRIBUTO: "Tributo",
  INVESTIMENTO: "Investimento",
};

interface AccountOption {
  id: string;
  code: string;
  name: string;
  level: string;
}

const initialState: CreateAccountState = {};

export function NewAccountDialog({
  tenantId,
  accounts,
}: {
  tenantId: string;
  accounts: AccountOption[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prevState: CreateAccountState, formData: FormData) => {
      const result = await createAccountAction(prevState, formData);
      if (!result.error) setOpen(false);
      return result;
    },
    initialState
  );
  const syntheticAccounts = accounts.filter((a) => a.level === "SINTETICA");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>+ Nova conta</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova conta do plano</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="tenantId" value={tenantId} />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">Código</Label>
              <Input id="code" name="code" placeholder="1.1" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="level">Nível</Label>
              <Select name="level" defaultValue="ANALITICA">
                <SelectTrigger id="level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SINTETICA">Sintética (grupo)</SelectItem>
                  <SelectItem value="ANALITICA">Analítica (recebe lançamento)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" placeholder="Ex.: Honorários Contratuais" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="kind">Grupo</Label>
              <Select name="kind" defaultValue="RECEITA">
                <SelectTrigger id="kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KIND_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nature">Natureza</Label>
              <Select name="nature" defaultValue="DEVEDORA">
                <SelectTrigger id="nature">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEVEDORA">Devedora</SelectItem>
                  <SelectItem value="CREDORA">Credora</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {syntheticAccounts.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="parentId">Conta pai (opcional)</Label>
              <Select name="parentId">
                <SelectTrigger id="parentId">
                  <SelectValue placeholder="Nenhuma" />
                </SelectTrigger>
                <SelectContent>
                  {syntheticAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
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
