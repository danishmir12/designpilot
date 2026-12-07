import Link from "next/link";
import { Badge, Card, CardHeader, Empty, LinkButton, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";

export default async function Dashboard() {
  const { supabase } = await requireUser();
  const [{ data: projects }, { data: iterations }, { data: feedback }, { data: activity }] = await Promise.all([
    supabase.from("projects").select("id, name, archived"),
    supabase.from("iterations").select("id, project_id, number, label, status, created_at").order("created_at", { ascending: false }),
    supabase.from("feedback").select("status, updated_at"),
    supabase.from("activity").select("id, project_id, message, created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  const active = (projects ?? []).filter((p) => !p.archived);
  const names = Object.fromEntries((projects ?? []).map((p) => [p.id, p.name]));
  const awaiting = (iterations ?? []).filter((i) => i.status === "uploaded");
  const reviewed = (iterations ?? []).filter((i) => i.status === "reviewed" || i.status === "compared");
  const pending = (feedback ?? []).filter((f) => ["Open", "In Progress", "Not Addressed", "Partially Resolved"].includes(f.status));
  const resolved = (feedback ?? []).filter((f) => f.status === "Resolved");
  const projectsPending = new Set(awaiting.map((i) => i.project_id));

  const stats = [
    ["Active projects", active.length],
    ["Awaiting review", awaiting.length],
    ["Reviews completed", reviewed.length],
    ["Pending feedback", pending.length],
    ["Feedback resolved", resolved.length],
  ] as const;

  return (
    <>
      <PageHeader title="Dashboard" sub="Everything that needs your attention." actions={<LinkButton href="/projects/new">New project</LinkButton>} />
      <div className="mb-6 grid grid-cols-5 gap-3">
        {stats.map(([k, v]) => (
          <Card key={k} className="px-4 py-3">
            <p className="text-xs text-ink-2">{k}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Designs awaiting review" sub={`${projectsPending.size} project${projectsPending.size === 1 ? "" : "s"} with pending reviews`} />
          {awaiting.length === 0 ? (
            <Empty title="You're all caught up" />
          ) : (
            <ul className="divide-y divide-line">
              {awaiting.slice(0, 8).map((i) => (
                <li key={i.id}>
                  <Link href={`/projects/${i.project_id}/iterations/${i.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-canvas">
                    <span>
                      <span className="font-medium">{names[i.project_id]}</span>
                      <span className="text-ink-2"> · #{i.number} {i.label}</span>
                    </span>
                    <Badge tone="warn">Review</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          {!activity?.length ? (
            <Empty title="No activity yet" body="Create a project and upload screens to get started." />
          ) : (
            <ul className="divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-4 px-4 py-2.5">
                  <span>
                    {a.project_id && <span className="font-medium">{names[a.project_id]} · </span>}
                    <span className="text-ink-2">{a.message}</span>
                  </span>
                  <time className="shrink-0 text-xs text-ink-3">
                    {new Date(a.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
