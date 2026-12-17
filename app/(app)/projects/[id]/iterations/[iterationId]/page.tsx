import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { ScreenName } from "@/components/screen-name";
import { ReviewRunner } from "@/components/review-runner";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { envStatus } from "@/lib/env";
import { requireUser, signedUrls } from "@/lib/supabase/server";
import type { Iteration, Project, Screen } from "@/lib/types";
import { deleteIteration } from "../../../actions";

export default async function IterationPage({ params }: { params: Promise<{ id: string; iterationId: string }> }) {
  const { id, iterationId } = await params;
  const { supabase } = await requireUser();
  const [{ data: project }, { data: iteration }, { data: screens }, { data: reviews }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("id", id).single<Pick<Project, "id" | "name">>(),
    supabase.from("iterations").select("*").eq("id", iterationId).single<Iteration>(),
    supabase.from("screens").select("*").eq("iteration_id", iterationId).order("position").returns<Screen[]>(),
    supabase.from("reviews").select("id, status, created_at, observations(decision)").eq("iteration_id", iterationId).eq("kind", "audit").order("created_at", { ascending: false }),
  ]);
  if (!project || !iteration) notFound();
  const urls = await signedUrls(supabase, (screens ?? []).map((s) => s.storage_path));
  const env = envStatus();

  return (
    <>
      <div className="mb-2 text-xs text-ink-2">
        <Link href="/projects" className="hover:text-ink">Projects</Link> /{" "}
        <Link href={`/projects/${id}`} className="hover:text-ink">{project.name}</Link> / Iteration {iteration.number}
      </div>
      <PageHeader
        title={`#${iteration.number} · ${iteration.label}`}
        sub={iteration.notes ?? `${screens?.length ?? 0} screens · click a name to rename it`}
        actions={
          <>
            <ConfirmButton action={deleteIteration.bind(null, iterationId, id)} message="Delete this iteration and its screens?">
              Delete iteration
            </ConfirmButton>
            <ReviewRunner iterationId={iterationId} label={reviews?.length ? "Run new AI review" : "Run AI review"} aiConfigured={env.anthropic} />
          </>
        }
      />
      {!env.anthropic && (
        <div className="mb-6"><Notice>AI review needs ANTHROPIC_API_KEY. Add it in Netlify → Environment variables, then redeploy.</Notice></div>
      )}
      {!!reviews?.length && (
        <Card className="mb-6">
          <ul className="divide-y divide-line">
            {reviews.map((r) => {
              const o = (r.observations ?? []) as { decision: string }[];
              const pending = o.filter((x) => x.decision === "pending").length;
              const approved = o.filter((x) => x.decision === "approved").length;
              return (
                <li key={r.id}>
                  <Link href={`/projects/${id}/reviews/${r.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-canvas">
                    <span>
                      <span className="font-medium">AI review</span>
                      <span className="text-ink-2"> · {new Date(r.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · {o.length} observations, {approved} approved</span>
                    </span>
                    {r.status === "running" ? <Badge tone="brand">Running</Badge> : pending ? <Badge tone="warn">{pending} to triage</Badge> : <Badge tone="ok">Triaged</Badge>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <div className="grid grid-cols-3 gap-4">
        {(screens ?? []).map((s) => (
          <Card key={s.id} className="overflow-hidden">
            <a href={urls[s.storage_path]} target="_blank" rel="noreferrer" className="block aspect-[4/3] overflow-hidden border-b border-line bg-canvas">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls[s.storage_path]} alt={s.name} className="size-full object-cover object-top" />
            </a>
            <div className="px-2 py-2">
              <ScreenName id={s.id} projectId={id} name={s.name} />
              <p className="px-1 text-[11px] text-ink-3">
                {s.width}×{s.height}{s.source_page ? ` · ${s.source_file} p${s.source_page}` : ""}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
