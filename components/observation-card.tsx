"use client";
import clsx from "clsx";
import { Check, Info, Pencil, Undo2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { approveObservation, saveObservation, setDecision } from "@/app/(app)/projects/[id]/reviews/actions";
import { SeverityBadge } from "@/components/severity";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui";
import { CATEGORIES, SEVERITIES, type Observation, type Severity } from "@/lib/types";

const decisionBadge = {
  approved: { tone: "ok" as const, label: "Approved as feedback" },
  rejected: { tone: "neutral" as const, label: "Rejected" },
  informational: { tone: "brand" as const, label: "Informational" },
};

const select = "h-9 w-full rounded-md border border-line bg-white px-2 text-[13px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15";

export function ObservationCard({ o, index }: { o: Observation; index: number }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState({
    title: o.title, severity: o.severity, category: o.category, description: o.description,
    why_it_matters: o.why_it_matters ?? "", suggestion: o.suggestion ?? "",
  });
  const decided = o.decision !== "pending";
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); });

  if (editing) {
    return (
      <div className="rounded-lg border border-brand/40 bg-white p-4 ring-2 ring-brand/10">
        <div className="grid grid-cols-[1fr_130px_170px] gap-3">
          <div><Label htmlFor={`t-${o.id}`}>Title</Label><Input id={`t-${o.id}`} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
          <div>
            <Label htmlFor={`s-${o.id}`}>Severity</Label>
            <select id={`s-${o.id}`} className={select} value={draft.severity} onChange={(e) => setDraft({ ...draft, severity: e.target.value as Severity })}>
              {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor={`c-${o.id}`}>Category</Label>
            <select id={`c-${o.id}`} className={select} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
              {[...new Set([draft.category, ...CATEGORIES])].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          <div><Label htmlFor={`d-${o.id}`}>Feedback</Label><Textarea id={`d-${o.id}`} rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
          <div><Label htmlFor={`w-${o.id}`}>Why it matters</Label><Textarea id={`w-${o.id}`} rows={2} className="min-h-0" value={draft.why_it_matters} onChange={(e) => setDraft({ ...draft, why_it_matters: e.target.value })} /></div>
          <div><Label htmlFor={`g-${o.id}`}>Suggested improvement</Label><Textarea id={`g-${o.id}`} rows={2} className="min-h-0" value={draft.suggestion} onChange={(e) => setDraft({ ...draft, suggestion: e.target.value })} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setEditing(false)} disabled={pending}>Cancel</Button>
          {o.decision !== "approved" && (
            <Button variant="secondary" disabled={pending} onClick={() => act(async () => { await saveObservation(o.id, draft); setEditing(false); })}>Save</Button>
          )}
          <Button disabled={pending} onClick={() => act(async () => { await approveObservation(o.id, draft); setEditing(false); })}>
            <Check className="size-3.5" />{o.decision === "approved" ? "Save feedback" : "Save & approve"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <article
      className={clsx(
        "rounded-lg border bg-white p-4 transition-opacity",
        o.decision === "approved" ? "border-emerald-200" : "border-line",
        (o.decision === "rejected" || o.decision === "informational") && "opacity-60",
        pending && "pointer-events-none opacity-50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded bg-canvas text-[11px] font-semibold tabular-nums text-ink-2">{index}</span>
            <SeverityBadge severity={o.severity} />
            <Badge>{o.category}</Badge>
            {o.origin === "manual" && <Badge tone="brand">Your feedback</Badge>}
            {o.confidence === "low" && <Badge tone="warn">Low confidence</Badge>}
          </div>
          <h3 className="font-semibold leading-snug">{o.title}</h3>
          {o.location && <p className="mt-0.5 text-xs text-ink-3">{o.location}</p>}
        </div>
        {decided && <Badge tone={decisionBadge[o.decision as keyof typeof decisionBadge].tone}>{decisionBadge[o.decision as keyof typeof decisionBadge].label}</Badge>}
      </div>

      <p className="mt-2 text-[13px] leading-relaxed">{o.description}</p>
      {(o.why_it_matters || o.suggestion) && (
        <dl className="mt-3 grid gap-2 text-[13px]">
          {o.why_it_matters && (
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-2">Why it matters</dt><dd className="mt-0.5 text-ink-2">{o.why_it_matters}</dd></div>
          )}
          {o.suggestion && (
            <div className="rounded-md bg-canvas px-3 py-2"><dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-2">Suggestion</dt><dd className="mt-0.5 text-ink-2">{o.suggestion}</dd></div>
          )}
        </dl>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
        {!decided ? (
          <>
            <Button onClick={() => act(() => approveObservation(o.id))}><Check className="size-3.5" />Approve</Button>
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Edit</Button>
            <Button variant="ghost" onClick={() => act(() => setDecision(o.id, "informational"))}><Info className="size-3.5" />Informational</Button>
            <Button variant="ghost" className="ml-auto" onClick={() => act(() => setDecision(o.id, "rejected"))}><X className="size-3.5" />Reject</Button>
          </>
        ) : (
          <>
            {o.decision === "approved" && <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Edit feedback</Button>}
            <Button variant="ghost" onClick={() => act(() => setDecision(o.id, "pending"))}><Undo2 className="size-3.5" />Undo</Button>
          </>
        )}
      </div>
    </article>
  );
}
