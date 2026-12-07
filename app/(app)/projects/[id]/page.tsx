import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, Card, CardHeader, Empty, LinkButton, PageHeader } from "@/components/ui";
import { Uploader } from "@/components/uploader";
import { requireUser, signedUrls } from "@/lib/supabase/server";
import type { Iteration, Project, Screen } from "@/lib/types";
import { archiveProject, deleteProject } from "../actions";

const statusBadge: Record<Iteration["status"], { tone: "warn" | "brand" | "ok" | "neutral"; label: string }> = {
  uploaded: { tone: "warn", label: "Awaiting review" },
  reviewing: { tone: "brand", label: "Reviewing" },
  reviewed: { tone: "ok", label: "Reviewed" },
  compared: { tone: "ok", label: "Compared" },
};

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: project } = await supabase.from("projects").select("*").eq("id", id).single<Project>();
  if (!project) notFound();

  const [{ data: iterations }, { data: screens }, { data: feedback }, { data: checklists }] = await Promise.all([
    supabase.from("iterations").select("*").eq("project_id", id).order("number", { ascending: false }).returns<Iteration[]>(),
    supabase.from("screens").select("*").eq("project_id", id).order("position").returns<Screen[]>(),
    supabase.from("feedback").select("status").eq("project_id", id),
    supabase.from("project_checklists").select("checklists(name)").eq("project_id", id),
  ]);

  const thumbsFor = (itId: string) => (screens ?? []).filter((s) => s.iteration_id === itId);
  const previewPaths = (iterations ?? []).flatMap((it) => thumbsFor(it.id).slice(0, 4).map((s) => s.storage_path));
  const urls = await signedUrls(supabase, previewPaths);
  const nextNumber = (iterations?.[0]?.number ?? 0) + 1;
  const open = (feedback ?? []).filter((f) => !["Resolved", "Won't Fix"].includes(f.status)).length;
  const checklistNames = (checklists ?? [])
    .map((c) => (c.checklists as unknown as { name: string } | null)?.name)
    .filter(Boolean);

  const context: [string, string | null][] = [
    ["Design guidelines", project.guidelines],
    ["Design system", project.design_system_refs],
    ["UX principles", project.ux_principles],
    ["Review criteria", project.review_criteria],
  ];

  return (
    <>
      <div className="mb-2 text-xs text-ink-2">
        <Link href="/projects" className="hover:text-ink">Projects</Link> / {project.name}
      </div>
      <PageHeader
        title={<span className="flex items-center gap-2">{project.name}{project.archived && <Badge>Archived</Badge>}</span>}
        sub={[project.client_name, project.designers.join(", ")].filter(Boolean).join(" · ") || project.description}
        actions={
          <>
            <LinkButton variant="secondary" href={`/projects/${id}/edit`}><Pencil className="size-3.5" />Edit</LinkButton>
            <ConfirmButton
              variant="secondary"
              action={archiveProject.bind(null, id, !project.archived)}
              message={project.archived ? "Restore this project?" : "Archive this project? It stays available but leaves the active list."}
            >
              {project.archived ? "Restore" : "Archive"}
            </ConfirmButton>
            <ConfirmButton action={deleteProject.bind(null, id)} message={`Delete “${project.name}” and every upload, review and feedback item in it? This can't be undone.`}>
              Delete
            </ConfirmButton>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-4 gap-3">
        {[
          ["Iterations", iterations?.length ?? 0],
          ["Screens", screens?.length ?? 0],
          ["Open feedback", open],
          ["Feedback total", feedback?.length ?? 0],
        ].map(([k, v]) => (
          <Card key={k} className="px-4 py-3">
            <p className="text-xs text-ink-2">{k}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_300px] gap-6">
        <div className="space-y-6">
          <Uploader projectId={id} nextNumber={nextNumber} />

          <Card>
            <CardHeader title="Iteration history" sub="Newest first. Each upload batch is one iteration." />
            {!iterations?.length ? (
              <Empty title="No iterations yet" body="Upload the first set of screens above." />
            ) : (
              <ul className="divide-y divide-line">
                {iterations.map((it) => {
                  const itScreens = thumbsFor(it.id);
                  const b = statusBadge[it.status];
                  return (
                    <li key={it.id}>
                      <Link href={`/projects/${id}/iterations/${it.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-canvas">
                        <div className="flex -space-x-3">
                          {itScreens.slice(0, 4).map((s) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={s.id} src={urls[s.storage_path]} alt="" className="h-12 w-16 rounded border border-line bg-white object-cover object-top" />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">#{it.number} · {it.label}</p>
                          <p className="text-xs text-ink-2">
                            {itScreens.length} screen{itScreens.length === 1 ? "" : "s"} · {new Date(it.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>
                        <Badge tone={b.tone}>{b.label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Review context" action={<Link href={`/projects/${id}/edit`} className="text-xs text-ink-2 hover:text-ink">Edit</Link>} />
            <dl className="space-y-3 p-4">
              {context.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-medium text-ink-2">{k}</dt>
                  <dd className={`mt-0.5 line-clamp-4 whitespace-pre-line text-[13px] ${v ? "" : "text-ink-3"}`}>{v ?? "Not set"}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Checklists" action={<Link href="/checklists" className="text-xs text-ink-2 hover:text-ink">Manage</Link>} />
            <div className="flex flex-wrap gap-1.5 p-4">
              {checklistNames.length ? checklistNames.map((n) => <Badge key={n}>{n}</Badge>) : <span className="text-ink-3">None assigned</span>}
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
