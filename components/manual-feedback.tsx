"use client";
import { Plus } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { addManualFeedback } from "@/app/(app)/projects/[id]/reviews/actions";
import { Button, Input, Label, Textarea } from "@/components/ui";
import { CATEGORIES, SEVERITIES } from "@/lib/types";

const select = "h-9 w-full rounded-md border border-line bg-white px-2 text-[13px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15";

export function ManualFeedback({ reviewId, screenId }: { reviewId: string; screenId: string | null }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line py-2.5 text-[13px] text-ink-2 hover:border-ink-3 hover:text-ink">
        <Plus className="size-3.5" />Add your own feedback
      </button>
    );
  }

  return (
    <form
      ref={form}
      action={(fd) => start(async () => { await addManualFeedback(reviewId, screenId, fd); form.current?.reset(); setOpen(false); })}
      className="space-y-3 rounded-lg border border-line bg-white p-4"
    >
      <div className="grid grid-cols-[1fr_130px_170px] gap-3">
        <div><Label htmlFor={`mt-${screenId}`}>Title</Label><Input id={`mt-${screenId}`} name="title" required autoFocus /></div>
        <div><Label htmlFor={`ms-${screenId}`}>Severity</Label><select id={`ms-${screenId}`} name="severity" defaultValue="Medium" className={select}>{SEVERITIES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><Label htmlFor={`mc-${screenId}`}>Category</Label><select id={`mc-${screenId}`} name="category" defaultValue="Other" className={select}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>
      <div><Label htmlFor={`md-${screenId}`}>Feedback</Label><Textarea id={`md-${screenId}`} name="description" rows={3} required /></div>
      <div><Label htmlFor={`mg-${screenId}`} hint="Optional">Suggested improvement</Label><Textarea id={`mg-${screenId}`} name="suggestion" rows={2} className="min-h-0" /></div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add as feedback"}</Button>
      </div>
    </form>
  );
}
