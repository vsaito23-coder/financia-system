"use client";

import { useState } from "react";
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

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function ExportPresentationButton({ tenantId }: { tenantId: string }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Exportar apresentação (PPT)</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Exportar apresentação por período</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="presentationMonth">Mês de referência</Label>
          <Input
            id="presentationMonth"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button asChild>
            <a href={`/${tenantId}/dashboard/presentation?month=${month}`}>Baixar apresentação</a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
