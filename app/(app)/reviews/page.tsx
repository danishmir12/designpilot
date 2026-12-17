import Link from "next/link";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";

export default async function Reviews() {
  const { supabase } = await requireUser();
  const [{ data: iterations }, { data: projects }] = await Promise.all([
    supabase.from("iterations").select("id, project_id, number, label, status, created_at").order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name"),
  ]);
  const names = Object.fromEntries((projects ?? []).map((p) => [p.id, p.name]));
  return (
    <>
      <PageHeader title="Design Reviews" sub="Every uploaded iteration across projects. Open one to run or continue an AI review." />
      <Card>
        {!iterations?.length ? (
          <Empty title="Nothing uploaded yet" />
        ) : (
          <ul className="divide-y divide-line">
            {iterations.map((i) => (
              <li key={i.id}>
                <Link href={`/projects/${i.project_id}/iterations/${i.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-canvas">
                  <span><span className="font-medium">{names[i.project_id]}</span><span className="text-ink-2"> · #{i.number} {i.label}</span></span>
                  <Badge tone={i.status === "uploaded" ? "warn" : "ok"}>{i.status === "uploaded" ? "Awaiting review" : i.status}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
