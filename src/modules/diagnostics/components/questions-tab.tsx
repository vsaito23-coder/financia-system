"use client";

import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateBlock, DiagnosticAnswers } from "@/modules/diagnostics/domain/types";
import { blockAnswered } from "@/modules/diagnostics/domain/scoring";
import {
  answerQuestionAction,
  updateBehavioralNotesAction,
} from "@/modules/diagnostics/actions/diagnostic.actions";

export function QuestionsTab({
  tenantId,
  diagnosticId,
  blocks,
  answers,
  behavioralNotes,
}: {
  tenantId: string;
  diagnosticId: string;
  blocks: TemplateBlock[];
  answers: DiagnosticAnswers;
  behavioralNotes: string | null;
}) {
  const [localAnswers, setLocalAnswers] = useState(answers);
  const [notes, setNotes] = useState(behavioralNotes ?? "");
  const [, startTransition] = useTransition();

  function selectAnswer(questionN: number, letter: string) {
    setLocalAnswers((prev) => ({ ...prev, [String(questionN)]: letter }));
    startTransition(() => {
      answerQuestionAction(tenantId, diagnosticId, questionN, letter);
    });
  }

  return (
    <div className="space-y-6">
      {blocks.map((block) => (
        <div key={block.id} className="overflow-hidden rounded-lg border">
          <div className="flex items-center justify-between bg-primary px-4 py-2 text-primary-foreground">
            <h3 className="text-sm font-semibold">
              Bloco {block.n} — {block.title}
            </h3>
            <span className="text-xs text-primary-foreground/70">
              {blockAnswered(block, localAnswers)}/{block.questions.length} respondidas
            </span>
          </div>
          <div className="divide-y">
            {block.questions.map((question) => (
              <div key={question.id} className="p-4">
                <p className="mb-3 text-sm font-medium">
                  {question.n}. {question.text}
                </p>
                <div className="grid gap-2">
                  {question.options.map((option) => {
                    const selected = localAnswers[String(question.n)] === option.letter;
                    return (
                      <button
                        key={option.letter}
                        type="button"
                        onClick={() => selectAnswer(question.n, option.letter)}
                        className={cn(
                          "flex items-start gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                          selected
                            ? "border-primary bg-secondary"
                            : "border-border bg-background hover:border-primary/50"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground text-muted-foreground"
                          )}
                        >
                          {option.letter}
                        </span>
                        <span>{option.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="space-y-2 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">Observações comportamentais do consultor</h3>
        <Textarea
          rows={4}
          value={notes}
          placeholder="Ex.: demonstrou desconforto ao falar de números, revelou receio sobre X..."
          onChange={(e) => setNotes(e.target.value)}
          onBlur={(e) => {
            startTransition(() => {
              updateBehavioralNotesAction(tenantId, diagnosticId, e.target.value);
            });
          }}
        />
      </div>
    </div>
  );
}
