import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-[color-mix(in_oklab,var(--chart-3)_16%,white)] text-[var(--chart-3)] border-transparent",
  warning: "bg-[color-mix(in_oklab,var(--chart-4)_18%,white)] text-[var(--chart-4)] border-transparent",
  danger: "bg-[color-mix(in_oklab,var(--chart-5)_14%,white)] text-[var(--chart-5)] border-transparent",
  info: "bg-secondary text-primary border-transparent",
  neutral: "bg-muted text-muted-foreground border-transparent",
};

export function StatusBadge({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone]
      )}
    >
      {label}
    </span>
  );
}

const PAYABLE_INSTALLMENT_TONES: Record<string, StatusTone> = {
  PENDING: "warning",
  PARTIALLY_PAID: "info",
  PAID: "success",
  OVERDUE: "danger",
  CANCELED: "neutral",
};

const RECEIVABLE_INSTALLMENT_TONES: Record<string, StatusTone> = {
  PENDING: "warning",
  PARTIALLY_RECEIVED: "info",
  RECEIVED: "success",
  OVERDUE: "danger",
  CANCELED: "neutral",
};

export function payableInstallmentTone(status: string): StatusTone {
  return PAYABLE_INSTALLMENT_TONES[status] ?? "neutral";
}

export function receivableInstallmentTone(status: string): StatusTone {
  return RECEIVABLE_INSTALLMENT_TONES[status] ?? "neutral";
}
