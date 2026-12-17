import clsx from "clsx";
import Link from "next/link";
import { FeedbackRow } from "@/components/feedback-row";
import { severityRank } from "@/components/severity";
import { Card, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { FEEDBACK_STATUSES, SEVERITIES, type Feedback } from "@/lib/types";

const OPEN = ["Open", "In Progress", "Partially Resolved", "Not Addressed"];

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ project?: string; status?: string; severity?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const [{ data: feedback }, { data: projects }, { data: iterations }] = await Promise.all([
    supabase.from("feedback").select("*").order("created_at", { ascending: false }).returns<Feedback[]>(),
    supabase.from("projects").select("id, name").order("name"),
    supabase.from("iterations").select("id, number"),
  ]);
  const names = Object.fromEntries((projects ?? []).map((p) => [p.id, p.name]));
  const itNum = Object.fromEntries((iterations ?? []).map((i) => [i.id, `#${i.number}`]));

  const status = sp.status ?? "open";
  const list = (feedback ?? [])
    .filter((f) => !sp.project || f.project_id === sp.project)
    .filter((f) => !sp.severity || f.severity === sp.severity)
    .filter((f) => status === "all" || (status === "open" ? OPEN.includes(f.status) : f.status === status))
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  const link = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { project: sp.project, status: sp.status, severity: sp.severity, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && q.set(k, v));
    return `/feedback?${q.toString()}`;
  };
  const chip = (active: boolean) =>
    clsx("rounded-md px-2.5 py-1 text-xs font-medium", active ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink");

  return (
    <>
      <PageHeader title="Feedback" sub="Every approved feedback item across projects. Change status as designers address it." />
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-1">
          <span className="mr-1 text-xs text-ink-3">Status</span>
          {["open", "all", ...FEEDBACK_STATUSES].map((s) => (
            <Link key={s} href={link({ status: s === "open" ? undefined : s })} className={chip(status === s)}>{s === "open" ? "Open items" : s === "all" ? "All" : s}</Link>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <span className="mr-1 text-xs text-ink-3">Severity</span>
          <Link href={link({ severity: undefined })} className={chip(!sp.severity)}>Any</Link>
          {SEVERITIES.map((s) => <Link key={s} href={link({ severity: s })} className={chip(sp.severity === s)}>{s}</Link>)}
        </div>
        {(projects?.length ?? 0) > 1 && (
          <div className="flex items-center gap-1">
            <span className="mr-1 text-xs text-ink-3">Project</span>
            <Link href={link({ project: undefined })} className={chip(!sp.project)}>All</Link>
            {projects!.map((p) => <Link key={p.id} href={link({ project: p.id })} className={chip(sp.project === p.id)}>{p.name}</Link>)}
          </div>
        )}
      </div>
      <Card>
        {list.length === 0 ? (
          <Empty title={feedback?.length ? "Nothing matches these filters" : "No feedback yet"} body={feedback?.length ? undefined : "Run an AI review on an iteration and approve observations, or add your own."} />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-2">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Feedback</th>
                <th className="px-4 py-2.5 font-medium">Severity</th>
                <th className="px-4 py-2.5 font-medium">From</th>
                <th className="px-4 py-2.5 font-medium">Created</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((f) => (
                <FeedbackRow key={f.id} f={f} project={names[f.project_id] ?? ""} iteration={f.original_iteration_id ? itNum[f.original_iteration_id] ?? "" : ""} />
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
