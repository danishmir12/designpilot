import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, Empty, LinkButton, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import type { Project } from "@/lib/types";

export default async function Projects() {
  const { supabase } = await requireUser();
  const [{ data: projects }, { data: iterations }, { data: feedback }] = await Promise.all([
    supabase.from("projects").select("*").order("updated_at", { ascending: false }).returns<Project[]>(),
    supabase.from("iterations").select("project_id, number, status"),
    supabase.from("feedback").select("project_id, status"),
  ]);

  const stats = (id: string) => {
    const its = (iterations ?? []).filter((i) => i.project_id === id);
    const fb = (feedback ?? []).filter((f) => f.project_id === id);
    return {
      iterations: its.length,
      latest: Math.max(0, ...its.map((i) => i.number)),
      awaiting: its.filter((i) => i.status === "uploaded").length,
      open: fb.filter((f) => !["Resolved", "Won't Fix"].includes(f.status)).length,
    };
  };

  const active = (projects ?? []).filter((p) => !p.archived);
  const archived = (projects ?? []).filter((p) => p.archived);

  return (
    <>
      <PageHeader
        title="Projects"
        sub="Each project keeps its own guidelines, uploads, reviews and feedback history."
        actions={<LinkButton href="/projects/new"><Plus className="size-4" />New project</LinkButton>}
      />
      <Card>
        {active.length === 0 ? (
          <Empty
            title="No projects yet"
            body="Create a project, add its guidelines, then upload the first iteration."
            action={<LinkButton href="/projects/new">Create project</LinkButton>}
          />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-2">
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Client</th>
                <th className="px-4 py-2.5 font-medium">Designers</th>
                <th className="px-4 py-2.5 font-medium">Iteration</th>
                <th className="px-4 py-2.5 font-medium">Open feedback</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {active.map((p) => {
                const s = stats(p.id);
                return (
                  <tr key={p.id} className="border-b border-line last:border-0 hover:bg-canvas">
                    <td className="px-4 py-3">
                      <Link href={`/projects/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                      {p.description && <p className="mt-0.5 line-clamp-1 text-xs text-ink-2">{p.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-ink-2">{p.client_name ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-2">{p.designers.join(", ") || "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{s.latest ? `#${s.latest}` : "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{s.open}</td>
                    <td className="px-4 py-3">
                      {s.awaiting > 0 ? <Badge tone="warn">Awaiting review</Badge> : s.iterations ? <Badge tone="ok">Up to date</Badge> : <Badge>No uploads</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      {archived.length > 0 && (
        <p className="mt-4 text-xs text-ink-2">
          Archived: {archived.map((p, i) => (
            <span key={p.id}>{i > 0 && ", "}<Link className="underline" href={`/projects/${p.id}`}>{p.name}</Link></span>
          ))}
        </p>
      )}
    </>
  );
}
