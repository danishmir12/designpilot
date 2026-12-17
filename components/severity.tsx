import clsx from "clsx";
import type { Severity } from "@/lib/types";

const tone: Record<Severity, string> = {
  Critical: "bg-red-50 text-critical ring-red-200",
  High: "bg-orange-50 text-high ring-orange-200",
  Medium: "bg-amber-50 text-medium ring-amber-200",
  Low: "bg-slate-100 text-low ring-slate-200",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset", tone[severity])}>
      <span className="size-1.5 rounded-full bg-current" />
      {severity}
    </span>
  );
}

export const severityRank: Record<Severity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
