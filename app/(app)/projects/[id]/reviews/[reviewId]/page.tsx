import clsx from "clsx";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ManualFeedback } from "@/components/manual-feedback";
import { ObservationCard } from "@/components/observation-card";
import { ReviewRunner } from "@/components/review-runner";
import { severityRank } from "@/components/severity";
import { Card, Notice, PageHeader } from "@/components/ui";
import { envStatus } from "@/lib/env";
import { requireUser, signedUrls } from "@/lib/supabase/server";
import type { Observation, Review, Screen } from "@/lib/types";

const FILTERS = [
  { key: "pending", label: "To triage" },
  { key: "approved", label: "Approved" },
  { key: "informational", label: "Informational" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
] as const;

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; reviewId: string }>;
  searchParams: Promise<{ show?: string }>;
}) {
  const { id, reviewId } = await params;
  const { show } = await searchParams;
  const { supabase } = await requireUser();

  const { data: review } = await supabase.from("reviews").select("*").eq("id", reviewId).single<Review>();
  if (!review) notFound();
  const [{ data: project }, { data: iteration }, { data: screens }, { data: observations }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("id", id).single(),
    supabase.from("iterations").select("id, number, label").eq("id", review.iteration_id).single(),
    supabase.from("screens").select("*").eq("iteration_id", review.iteration_id).order("position").returns<Screen[]>(),
    supabase.from("observations").select("*").eq("review_id", reviewId).returns<Observation[]>(),
  ]);
  if (!project || !iteration) notFound();

  const obs = observations ?? [];
  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, f.key === "all" ? obs.length : obs.filter((o) => o.decision === f.key).length]));
  const filter = (FILTERS.find((f) => f.key === show)?.key ?? (counts.pending ? "pending" : "all")) as (typeof FILTERS)[number]["key"];
  const visible = obs
    .filter((o) => filter === "all" || o.decision === filter)
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
  const urls = await signedUrls(supabase, (screens ?? []).map((s) => s.storage_path));
  const ai = envStatus().anthropic;

  return (
    <>
      <div className="mb-2 text-xs text-ink-2">
        <Link href="/projects" className="hover:text-ink">Projects</Link> /{" "}
        <Link href={`/projects/${id}`} className="hover:text-ink">{project.name}</Link> /{" "}
        <Link href={`/projects/${id}/iterations/${iteration.id}`} className="hover:text-ink">Iteration {iteration.number}</Link> / AI review
      </div>
      <PageHeader
        title={`AI review · #${iteration.number} ${iteration.label ?? ""}`}
        sub={`${new Date(review.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · ${review.model ?? ""} · Nothing becomes feedback until you approve it.`}
      />

      {review.status === "running" && <div className="mb-4"><Notice tone="info">This review is still running or was interrupted. Re-run any screen below if its results are missing.</Notice></div>}
      {review.error && <div className="mb-4"><Notice>{review.error}</Notice></div>}

      <div className="sticky top-0 z-10 -mx-8 mb-6 border-b border-line bg-canvas/95 px-8 py-3 backdrop-blur">
        <nav className="flex gap-1" aria-label="Filter observations">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={`?show=${f.key}`}
              scroll={false}
              aria-current={filter === f.key ? "page" : undefined}
              className={clsx(
                "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                filter === f.key ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink",
              )}
            >
              {f.label} <span className="ml-1 tabular-nums text-ink-3">{counts[f.key]}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="space-y-10">
        {(screens ?? []).map((s) => {
          const list = visible.filter((o) => o.screen_id === s.id);
          const total = obs.filter((o) => o.screen_id === s.id).length;
          return (
            <section key={s.id} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6" aria-labelledby={`h-${s.id}`}>
              <div>
                <div className="sticky top-16">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 id={`h-${s.id}`} className="truncate font-semibold">{s.name}</h2>
                    <ReviewRunner reviewId={reviewId} projectId={id} screens={[{ id: s.id, name: s.name }]} label="Re-run" aiConfigured={ai} />
                  </div>
                  <a href={urls[s.storage_path]} target="_blank" rel="noreferrer" className="block max-h-[70vh] overflow-y-auto rounded-lg border border-line bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urls[s.storage_path]} alt={s.name} className="w-full" />
                  </a>
                </div>
              </div>
              <div className="space-y-3">
                {list.length === 0 && (
                  <Card className="px-4 py-6 text-center text-[13px] text-ink-2">
                    {total === 0 ? "No issues found on this screen, or its review failed. Use Re-run to try again." : "Nothing in this filter."}
                  </Card>
                )}
                {list.map((o, i) => <ObservationCard key={o.id} o={o} index={i + 1} />)}
                <ManualFeedback reviewId={reviewId} screenId={s.id} />
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
