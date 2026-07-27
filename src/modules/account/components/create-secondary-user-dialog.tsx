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
  createSecondaryUserAction,
  type CreateSecondaryUserState,
} from "@/modules/account/actions/account.actions";
import { ROLE_LABELS, ROLES_REQUIRING_TENANT } from "@/modules/account/domain/roles";

const initialState: CreateSecondaryUserState = {};

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let out = "";
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function CreateSecondaryUserDialog({
  tenants,
}: {
  tenants: { id: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("EVOLUI_ANALYST");
  const [password, setPassword] = useState("");
  const [state, formAction, pending] = useActionState(
    async (prevState: CreateSecondaryUserState, formData: FormData) => {
      const result = await createSecondaryUserAction(prevState, formData);
      if (result.success) {
        setOpen(false);
        setPassword("");
      }
      return result;
    },
    initialState
  );

  const needsTenants = ROLES_REQUIRING_TENANT.includes(role);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">+ Criar acesso secundário</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar acesso secundário</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Papel</Label>
            <Select name="role" value={role} onValueChange={setRole}>
              <SelectTrigger id="role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {needsTenants && (
            <div className="space-y-2">
              <Label>Clientes vinculados</Label>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                {tenants.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum cliente cadastrado.</p>
                ) : (
                  tenants.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-sm">
                      <Checkbox name="tenantIds" value={t.id} />
                      {t.label}
                    </label>
                  ))
                )}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="flex gap-2">
              <Input
                id="password"
                name="password"
                type="text"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Defina ou gere uma senha"
              />
              <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())}>
                Gerar
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Anote essa senha agora — ela não será mostrada de novo. Compartilhe com o usuário por um
              canal seguro.
            </p>
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Criando..." : "Criar acesso"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
