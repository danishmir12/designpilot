import { ProjectForm } from "@/components/project-form";
import { PageHeader } from "@/components/ui";
import { createProject } from "../actions";

export default function NewProject() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="New project" sub="Set up the context the AI will review against." />
      <ProjectForm action={createProject} submitLabel="Create project" cancelHref="/projects" />
    </div>
  );
}
