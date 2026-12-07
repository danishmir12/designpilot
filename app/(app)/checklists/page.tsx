import { Badge, Card, CardHeader, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";

export default async function Checklists() {
  const { supabase } = await requireUser();
  const { data: lists } = await supabase
    .from("checklists")
    .select("id, name, description, is_default, checklist_items(id, question, position)")
    .order("created_at");
  return (
    <>
      <PageHeader title="Review Checklists" sub="The AI uses these on every review. Editing and per-project assignment arrive in Stage 4." />
      {!lists?.length ? (
        <Card><Empty title="No checklists" /></Card>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {lists.map((l) => (
            <Card key={l.id}>
              <CardHeader title={l.name} sub={l.description} action={l.is_default ? <Badge tone="brand">Default</Badge> : null} />
              <ol className="list-decimal space-y-1.5 py-3 pl-9 pr-4 text-[13px] text-ink-2">
                {[...l.checklist_items].sort((a, b) => a.position - b.position).map((i) => <li key={i.id}>{i.question}</li>)}
              </ol>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
