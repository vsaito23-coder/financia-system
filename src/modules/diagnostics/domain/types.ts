export interface TemplateOption {
  letter: string;
  text: string;
  points: number;
}

export interface TemplateQuestion {
  id: string;
  n: number;
  text: string;
  options: TemplateOption[];
}

export interface TemplateBlock {
  id: string;
  n: number;
  title: string;
  questions: TemplateQuestion[];
}

/** Respostas do diagnóstico: número da pergunta (como string) -> letra escolhida. */
export type DiagnosticAnswers = Record<string, string>;
