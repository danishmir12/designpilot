import { Button, Card, Input, Label, LinkButton, Textarea } from "@/components/ui";
import { DesignerPicker } from "@/components/designer-picker";
import { ReviewContextFields } from "@/components/review-context-fields";
import type { Project } from "@/lib/types";

export function ProjectForm({
  action,
  project,
  submitLabel,
  cancelHref,
  knownDesigners = [],
}: {
  action: (form: FormData) => Promise<void>;
  project?: Project;
  submitLabel: string;
  cancelHref: string;
  knownDesigners?: string[];
}) {
  return (
    <form action={action} className="space-y-6">
      <Card className="space-y-4 p-5">
        <h2 className="text-[13px] font-semibold">Basics</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Project name</Label>
            <Input id="name" name="name" required defaultValue={project?.name} />
          </div>
          <div>
            <Label htmlFor="client_name">Client</Label>
            <Input id="client_name" name="client_name" defaultValue={project?.client_name ?? ""} />
          </div>
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" rows={2} defaultValue={project?.description ?? ""} />
        </div>
        <DesignerPicker known={knownDesigners} defaultValue={project?.designers ?? []} />
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="text-[13px] font-semibold">Review context</h2>
          <p className="mt-0.5 text-xs text-ink-2">The AI reads all of this before every review of this project.</p>
        </div>
        <ReviewContextFields project={project} />
      </Card>

      <div className="flex justify-end gap-2">
        <LinkButton href={cancelHref} variant="secondary">Cancel</LinkButton>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
