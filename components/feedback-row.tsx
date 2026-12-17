"use client";
import { ChevronDown } from "lucide-react";
import { useState, useTransition } from "react";
import { updateFeedback } from "@/app/(app)/feedback/actions";
import { SeverityBadge } from "@/components/severity";
import { Button, Textarea } from "@/components/ui";
import { FEEDBACK_STATUSES, type Feedback, type FeedbackStatus } from "@/lib/types";

const statusTone: Record<FeedbackStatus, string> = {
  Open: "text-ink",
  "In Progress": "text-brand",
  Resolved: "text-ok",
  "Partially Resolved": "text-medium",
  "Not Addressed": "text-critical",
  "Won't Fix": "text-ink-3",
};

export function FeedbackRow({ f, project, iteration }: { f: Feedback; project: string; iteration: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [desc, setDesc] = useState(f.description);
  const [sugg, setSugg] = useState(f.suggestion ?? "");

  return (
    <>
      <tr className={`border-b border-line hover:bg-canvas ${pending ? "opacity-50" : ""}`}>
        <td className="px-4 py-2.5 align-top font-mono text-xs text-ink-2">{f.ref}</td>
        <td className="px-4 py-2.5 align-top">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-start gap-1 text-left font-medium hover:underline">
            <ChevronDown className={`mt-0.5 size-3.5 shrink-0 text-ink-3 transition-transform ${open ? "" : "-rotate-90"}`} />
            {f.title}
          </button>
          <p className="ml-[18px] mt-0.5 text-xs text-ink-2">{project} · {f.screen_name ?? "General"} · {f.category}</p>
        </td>
        <td className="px-4 py-2.5 align-top"><SeverityBadge severity={f.severity} /></td>
        <td className="px-4 py-2.5 align-top text-xs text-ink-2">{iteration}</td>
        <td className="px-4 py-2.5 align-top text-xs text-ink-2">{new Date(f.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
        <td className="px-4 py-2.5 align-top">
          <select
            aria-label={`Status of ${f.ref}`}
            value={f.status}
            disabled={pending}
            onChange={(e) => start(() => updateFeedback(f.id, { status: e.target.value as FeedbackStatus }))}
            className={`h-7 rounded-md border border-line bg-white px-1.5 text-xs font-medium ${statusTone[f.status]}`}
          >
            {FEEDBACK_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-line bg-canvas/60">
          <td />
          <td colSpan={5} className="px-4 py-3">
            <div className="grid max-w-3xl gap-3">
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-2">Feedback</p>
                <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
              </div>
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-2">Suggested improvement</p>
                <Textarea rows={2} className="min-h-0" value={sugg} onChange={(e) => setSugg(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button
                  disabled={pending || (desc === f.description && sugg === (f.suggestion ?? ""))}
                  onClick={() => start(() => updateFeedback(f.id, { description: desc, suggestion: sugg || null }))}
                >
                  Save changes
                </Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
