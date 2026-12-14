import { ProjectForm } from "@/components/project-form";
import { PageHeader } from "@/components/ui";
import { knownDesigners } from "@/lib/designers";
import { requireUser } from "@/lib/supabase/server";
import { createProject } from "../actions";

export default async function NewProject() {
  const { supabase } = await requireUser();
  const designers = await knownDesigners(supabase);
  return (
    <div className="max-w-3xl">
      <PageHeader title="New project" sub="Set up the context the AI will review against." />
      <ProjectForm action={createProject} submitLabel="Create project" cancelHref="/projects" knownDesigners={designers} />
    </div>
  );
}
