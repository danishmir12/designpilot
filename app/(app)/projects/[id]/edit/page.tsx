import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { PageHeader } from "@/components/ui";
import { knownDesigners } from "@/lib/designers";
import { requireUser } from "@/lib/supabase/server";
import type { Project } from "@/lib/types";
import { updateProject } from "../../actions";

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("projects").select("*").eq("id", id).single<Project>();
  if (!data) notFound();
  const designers = await knownDesigners(supabase);
  return (
    <div className="max-w-5xl">
      <PageHeader title={`Edit ${data.name}`} />
      <ProjectForm action={updateProject.bind(null, id)} project={data} submitLabel="Save changes" cancelHref={`/projects/${id}`} knownDesigners={designers} />
    </div>
  );
}
