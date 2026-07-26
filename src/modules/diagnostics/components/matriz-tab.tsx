"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TemplateBlock, DiagnosticAnswers } from "@/modules/diagnostics/domain/types";
import { calcPillars, overallIndex, PILLAR_ICONS, PILLAR_ACTION_KEY } from "@/modules/diagnostics/domain/pillars";
import { totalScore, behaviorProfileInfo, maturityLevelInfo } from "@/modules/diagnostics/domain/scoring";
import { detectarRiscoPrincipal } from "@/modules/diagnostics/domain/risk-rules";
import { PLANO_ACAO } from "@/modules/diagnostics/domain/action-plan";
import { planoRecomendado } from "@/modules/diagnostics/domain/recommended-plan";

export function MatrizTab({
  blocks,
  answers,
  answered,
}: {
  blocks: TemplateBlock[];
  answers: DiagnosticAnswers;
  answered: number;
}) {
  if (answered === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
        A matriz de maturidade financeira é calculada automaticamente a partir das respostas do
        Diagnóstico Financeiro. Responda pelo menos algumas perguntas para ver os primeiros
        resultados.
      </div>
    );
  }

  const pillars = calcPillars(blocks, answers);
  const idxGeral = overallIndex(pillars);
  const nivel = maturityLevelInfo(idxGeral);
  const total = totalScore(blocks, answers);
  const perfil = behaviorProfileInfo(total);
  const sorted = [...pillars].sort((a, b) => b.pct - a.pct);
  const forte = sorted[0];
  const fraco = sorted[sorted.length - 1];
  const risco = detectarRiscoPrincipal(answers, fraco);
  const recomendado = planoRecomendado(nivel);
  const priorityKey = PILLAR_ACTION_KEY[fraco.nome];

  const radarData = pillars.map((p) => ({ pilar: p.nome, valor: Math.round(p.pct * 100) }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Índice geral de maturidade</p>
          <p className="font-mono text-xl font-semibold">{Math.round(idxGeral * 100)}%</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Nível</p>
          <p className="text-lg font-semibold">
            {nivel.emoji} {nivel.nome}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Base de cálculo</p>
          <p className="text-sm font-medium">{answered}/20 perguntas</p>
        </div>
      </div>

      <div className="rounded-lg border-l-4 border-l-primary bg-card p-4">
        <Badge className="mb-2">Plano recomendado</Badge>
        <p className="text-lg font-bold">{recomendado.plano.nome}</p>
        <p className="text-sm text-muted-foreground">{recomendado.plano.tagline}</p>
        <div className="mt-2 flex gap-6 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Perfil comportamental</p>
            <p className="font-medium">
              {perfil.emoji} {perfil.nome}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Serviço indicado</p>
            <p className="font-medium">{perfil.servico}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{recomendado.motivo}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <h4 className="mb-2 text-sm font-semibold">Radar dos 5 pilares</h4>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="pilar" tick={{ fontSize: 10 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="valor" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-col justify-center rounded-lg border bg-card p-4 text-center">
          <p className="font-mono text-4xl font-bold text-primary">{Math.round(idxGeral * 100)}%</p>
          <p className="text-sm text-muted-foreground">
            {nivel.emoji} {nivel.nome}
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold">Os 5 pilares</h4>
        <div className="grid grid-cols-3 gap-4">
          {pillars.map((p) => {
            const nv = maturityLevelInfo(p.pct);
            return (
              <div key={p.nome} className="rounded-lg border bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xl">{PILLAR_ICONS[p.nome]}</span>
                  <span className="text-2xl font-bold">{Math.round(p.pct * 100)}%</span>
                </div>
                <p className="mb-2 text-sm font-medium">{p.nome}</p>
                <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.round(p.pct * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {p.pontuacao}/{p.maximo} pts
                  </span>
                  <Badge variant="outline">
                    {nv.emoji} {nv.nome}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <span className="text-xl">{risco.critico ? "🚨" : "⚠️"}</span>
        <div>
          <p className="text-sm font-semibold">
            {risco.critico ? "Risco crítico identificado" : "Principal ponto de atenção"} —{" "}
            {risco.titulo}
          </p>
          <p className="text-sm text-muted-foreground">{risco.texto}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">🏆 Maior fortaleza</p>
          <p className="font-medium">{forte.nome}</p>
          <p className="text-xs text-muted-foreground">{Math.round(forte.pct * 100)}% de maturidade</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">⚠️ Maior risco</p>
          <p className="font-medium">{fraco.nome}</p>
          <p className="text-xs text-muted-foreground">{Math.round(fraco.pct * 100)}% de maturidade</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">🎯 Prioridade nº 1</p>
          <p className="font-medium">Estruturar: {fraco.nome}</p>
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold">Plano de ação — 30 / 60 / 90 dias</h4>
        <div className="grid grid-cols-3 gap-4">
          {PLANO_ACAO.map((periodo) => (
            <div key={periodo.periodo} className="rounded-lg border bg-card p-4">
              <h5 className="mb-2 border-b-2 border-primary pb-1 text-xs font-bold text-primary">
                {periodo.periodo}
              </h5>
              <div className="space-y-2">
                {periodo.itens.map((item) => {
                  const isPriority = priorityKey && item.key.startsWith(priorityKey);
                  return (
                    <div
                      key={item.key}
                      className={cn(
                        "rounded-md border p-2 text-xs",
                        isPriority ? "border-primary bg-accent" : "bg-background"
                      )}
                    >
                      {isPriority && (
                        <span className="mb-1 block text-[10px] font-bold uppercase text-primary">
                          🎯 prioridade
                        </span>
                      )}
                      {item.texto}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-primary p-4 text-primary-foreground">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide">Parecer Evolui</p>
        <p className="text-sm leading-relaxed">
          {answered < 20 ? `Com base nas ${answered} de 20 perguntas respondidas até o momento, o` : "O"}{" "}
          diagnóstico consolidado aponta maturidade financeira geral de{" "}
          <strong>{Math.round(idxGeral * 100)}%</strong>, classificada como{" "}
          <strong>{nivel.nome}</strong>. O pilar mais consolidado é <strong>{forte.nome}</strong> (
          {Math.round(forte.pct * 100)}%), enquanto <strong>{fraco.nome}</strong> (
          {Math.round(fraco.pct * 100)}%) concentra o maior risco e deve ser tratado como
          prioridade imediata de atuação da Evolui Finance.
        </p>
      </div>
    </div>
  );
}

