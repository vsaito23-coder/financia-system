"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateFichaFieldAction } from "@/modules/diagnostics/actions/diagnostic.actions";
import type { DiagnosticData } from "./diagnostic-workspace";
import type { UpdateFichaInput } from "@/modules/diagnostics/services/diagnostic.service";

function toDateInputValue(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export function FichaTab({ diagnostic }: { diagnostic: DiagnosticData }) {
  const [saving, startTransition] = useTransition();
  const [values, setValues] = useState({
    razaoSocial: diagnostic.razaoSocial ?? "",
    document: diagnostic.document ?? "",
    responsavel: diagnostic.responsavel ?? "",
    segmento: diagnostic.segmento ?? "",
    faturamentoMedioMensal: diagnostic.faturamentoMedioMensal ?? "",
    numeroFuncionarios: diagnostic.numeroFuncionarios?.toString() ?? "",
    tempoEmpresa: diagnostic.tempoEmpresa ?? "",
    cidadeEstado: diagnostic.cidadeEstado ?? "",
    email: diagnostic.email ?? "",
    whatsapp: diagnostic.whatsapp ?? "",
    consultor: diagnostic.consultor ?? "",
    meetingDate: toDateInputValue(diagnostic.meetingDate),
    reportDueDate: toDateInputValue(diagnostic.reportDueDate),
    initialContext: diagnostic.initialContext ?? "",
  });

  function setField<K extends keyof typeof values>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function saveField(field: string, value: string) {
    const patch: UpdateFichaInput = {};
    if (field === "numeroFuncionarios") {
      (patch as UpdateFichaInput).numeroFuncionarios = value ? Number(value) : undefined;
    } else if (field === "meetingDate" || field === "reportDueDate") {
      (patch as never as Record<string, Date | undefined>)[field] = value ? new Date(value) : undefined;
    } else {
      (patch as never as Record<string, string>)[field] = value;
    }
    startTransition(() => {
      updateFichaFieldAction(diagnostic.tenantId, diagnostic.id, patch);
    });
  }

  function saveSelect(field: keyof UpdateFichaInput, value: string) {
    startTransition(() => {
      updateFichaFieldAction(diagnostic.tenantId, diagnostic.id, { [field]: value } as UpdateFichaInput);
    });
  }

  function saveBoolean(field: keyof UpdateFichaInput, value: string) {
    startTransition(() => {
      updateFichaFieldAction(diagnostic.tenantId, diagnostic.id, {
        [field]: value === "true",
      } as UpdateFichaInput);
    });
  }

  const textField = (
    key: keyof typeof values,
    label: string,
    type: string = "text"
  ) => (
    <div className="space-y-2">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        type={type}
        value={values[key]}
        onChange={(e) => setField(key, e.target.value)}
        onBlur={(e) => saveField(key, e.target.value)}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {saving && <p className="text-right text-xs text-muted-foreground">salvando...</p>}

      <div className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">01 · Identificação do cliente</h3>
        <div className="grid grid-cols-2 gap-4">
          {textField("razaoSocial", "Razão social / nome")}
          {textField("document", "CNPJ / CPF")}
          {textField("responsavel", "Responsável / gestor")}
          {textField("segmento", "Segmento de atuação")}
          {textField("faturamentoMedioMensal", "Faturamento médio mensal (R$)")}
          {textField("numeroFuncionarios", "Número de funcionários", "number")}
          {textField("tempoEmpresa", "Tempo de empresa")}
          {textField("cidadeEstado", "Cidade / estado")}
          {textField("email", "E-mail", "email")}
          {textField("whatsapp", "WhatsApp / telefone")}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">02 · Equipe e logística</h3>
        <div className="grid grid-cols-2 gap-4">
          {textField("consultor", "Consultor responsável")}
          <div className="space-y-2">
            <Label>Número do projeto</Label>
            <Input value={diagnostic.projectNumber} disabled />
          </div>
          {textField("meetingDate", "Data da reunião", "date")}
          {textField("reportDueDate", "Prazo de entrega do laudo", "date")}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">03 · Status do projeto</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Fase atual</Label>
            <Select defaultValue={diagnostic.phase} onValueChange={(v) => saveSelect("phase", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ONBOARDING">Onboarding</SelectItem>
                <SelectItem value="DIAGNOSTICO">Diagnóstico</SelectItem>
                <SelectItem value="ANALISE">Análise</SelectItem>
                <SelectItem value="PROPOSTA">Proposta</SelectItem>
                <SelectItem value="FECHAMENTO">Fechamento</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Pagamento confirmado?</Label>
            <Select
              defaultValue={String(diagnostic.paymentConfirmed)}
              onValueChange={(v) => saveBoolean("paymentConfirmed", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false">Não</SelectItem>
                <SelectItem value="true">Sim</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Documentos recebidos</Label>
            <Select
              defaultValue={diagnostic.docsReceived}
              onValueChange={(v) => saveSelect("docsReceived", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NAO">Não</SelectItem>
                <SelectItem value="PARCIAL">Parcial</SelectItem>
                <SelectItem value="SIM">Sim</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Análise concluída?</Label>
            <Select
              defaultValue={diagnostic.analysisStatus}
              onValueChange={(v) => saveSelect("analysisStatus", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NAO_INICIADO">Não iniciado</SelectItem>
                <SelectItem value="EM_ANDAMENTO">Em andamento</SelectItem>
                <SelectItem value="CONCLUIDA">Concluída</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Proposta enviada?</Label>
            <Select
              defaultValue={String(diagnostic.proposalSent)}
              onValueChange={(v) => saveBoolean("proposalSent", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false">Não</SelectItem>
                <SelectItem value="true">Sim</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">04 · Contexto inicial</h3>
        <Textarea
          rows={4}
          value={values.initialContext}
          onChange={(e) => setField("initialContext", e.target.value)}
          onBlur={(e) => saveField("initialContext", e.target.value)}
          placeholder="Ex.: primeiro contato via indicação, principal dor relatada, receios do gestor..."
        />
      </div>
    </div>
  );
}
