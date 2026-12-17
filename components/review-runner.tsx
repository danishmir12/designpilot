"use client";
import clsx from "clsx";
import { Check, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { finishReview, startReview } from "@/app/(app)/projects/[id]/reviews/actions";
import { Button, Card, Notice } from "@/components/ui";

type ScreenRef = { id: string; name: string };
type Row = ScreenRef & { state: "queued" | "running" | "done" | "failed"; count?: number; error?: string; summary?: string };

const CONCURRENCY = 2;

async function reviewScreen(reviewId: string, screenId: string) {
  const res = await fetch(`/api/reviews/${reviewId}/screens/${screenId}`, { method: "POST" });
  const text = await res.text();
  const last = text.trim().split("\n").pop() ?? "";
  try {
    return JSON.parse(last) as { ok: boolean; count?: number; error?: string; summary?: string };
  } catch {
    return { ok: false, error: res.status === 504 ? "Timed out. Try this screen again." : `Request failed (${res.status}).` };
  }
}

/**
 * Runs the AI review one screen per request (2 at a time) so each call stays within
 * Netlify's function limits. Use `iterationId` to start a new review, or `reviewId` +
 * `screens` to retry specific screens of an existing review.
 */
export function ReviewRunner({
  iterationId,
  reviewId: existingReviewId,
  projectId: existingProjectId,
  screens: retryScreens,
  label = "Run AI review",
  aiConfigured,
}: {
  iterationId?: string;
  reviewId?: string;
  projectId?: string;
  screens?: ScreenRef[];
  label?: string;
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = rows?.some((r) => r.state === "queued" || r.state === "running") ?? false;

  async function run() {
    setError(null);
    try {
      let reviewId = existingReviewId;
      let projectId = existingProjectId;
      let screens = retryScreens ?? [];
      if (!reviewId && iterationId) {
        const started = await startReview(iterationId);
        reviewId = started.reviewId;
        projectId = started.projectId;
        screens = started.screens;
      }
      if (!reviewId || !projectId) throw new Error("Nothing to review.");

      const state: Row[] = screens.map((s) => ({ ...s, state: "queued" }));
      setRows([...state]);
      const update = (i: number, patch: Partial<Row>) => {
        state[i] = { ...state[i], ...patch };
        setRows([...state]);
      };

      let next = 0;
      const worker = async () => {
        while (next < state.length) {
          const i = next++;
          update(i, { state: "running" });
          const r = await reviewScreen(reviewId!, state[i].id);
          update(i, r.ok ? { state: "done", count: r.count, summary: r.summary } : { state: "failed", error: r.error });
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, state.length) }, worker));

      const failed = state.filter((r) => r.state === "failed").length;
      const summary = state.filter((r) => r.summary).map((r) => `${r.name}: ${r.summary}`).join("\n");
      await finishReview(reviewId, summary, failed);
      if (failed === state.length) {
        setError(state[0]?.error ?? "Every screen failed.");
        return;
      }
      router.push(`/projects/${projectId}/reviews/${reviewId}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the review.");
    }
  }

  if (!aiConfigured) {
    return (
      <Button disabled title="Add ANTHROPIC_API_KEY in Netlify to enable">
        <Sparkles className="size-3.5" />{label}
      </Button>
    );
  }

  if (!rows) {
    return (
      <div className="flex flex-col items-end gap-2">
        <Button onClick={run}>
          {retryScreens ? <RotateCcw className="size-3.5" /> : <Sparkles className="size-3.5" />}
          {label}
        </Button>
        {error && <Notice>{error}</Notice>}
      </div>
    );
  }

  const done = rows.filter((r) => r.state === "done" || r.state === "failed").length;
  return (
    <Card className="fixed bottom-6 right-6 z-40 w-[360px] shadow-xl">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold">{running ? "Reviewing screens…" : "Review finished"}</p>
          <span className="text-xs tabular-nums text-ink-2">{done}/{rows.length}</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-canvas">
          <div className="h-full bg-brand transition-all" style={{ width: `${(done / rows.length) * 100}%` }} />
        </div>
        {running && <p className="mt-2 text-xs text-ink-2">About 20–40 seconds per screen. Keep this tab open.</p>}
      </div>
      <ul className="max-h-64 divide-y divide-line overflow-y-auto">
        {rows.map((r) => (
          <li key={r.id} className="flex items-start gap-2 px-4 py-2 text-[13px]">
            <span className="mt-0.5">
              {r.state === "running" && <Loader2 className="size-3.5 animate-spin text-brand" />}
              {r.state === "queued" && <span className="block size-3.5 rounded-full border border-line" />}
              {r.state === "done" && <Check className="size-3.5 text-ok" />}
              {r.state === "failed" && <X className="size-3.5 text-critical" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={clsx("truncate", r.state === "queued" && "text-ink-3")}>{r.name}</p>
              {r.state === "done" && <p className="text-xs text-ink-2">{r.count} observation{r.count === 1 ? "" : "s"}</p>}
              {r.state === "failed" && <p className="text-xs text-critical">{r.error}</p>}
            </div>
          </li>
        ))}
      </ul>
      {error && <div className="border-t border-line p-3"><Notice>{error}</Notice></div>}
    </Card>
  );
}
