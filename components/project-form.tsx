import { Button, Card, Input, Label, LinkButton, Textarea } from "@/components/ui";
import type { Project } from "@/lib/types";

export function ProjectForm({
  action,
  project,
  submitLabel,
  cancelHref,
}: {
  action: (form: FormData) => Promise<void>;
  project?: Project;
  submitLabel: string;
  cancelHref: string;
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
        <div>
          <Label htmlFor="designers" hint="Comma-separated">Assigned designers</Label>
          <Input id="designers" name="designers" placeholder="Aditi, Rahul" defaultValue={project?.designers.join(", ")} />
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="text-[13px] font-semibold">Review context</h2>
          <p className="mt-0.5 text-xs text-ink-2">The AI reads all of this before every review of this project.</p>
        </div>
        <div>
          <Label htmlFor="guidelines">Design guidelines</Label>
          <Textarea id="guidelines" name="guidelines" rows={4} placeholder="e.g. Primary buttons are always filled brand blue. Max 2 CTAs per screen." defaultValue={project?.guidelines ?? ""} />
        </div>
        <div>
          <Label htmlFor="design_system_refs">Design system references</Label>
          <Textarea id="design_system_refs" name="design_system_refs" rows={3} placeholder="Type scale, spacing scale, colour tokens, component rules, links" defaultValue={project?.design_system_refs ?? ""} />
        </div>
        <div>
          <Label htmlFor="ux_principles">UX principles</Label>
          <Textarea id="ux_principles" name="ux_principles" rows={3} placeholder="e.g. Progressive disclosure for advanced settings. Always confirm destructive actions." defaultValue={project?.ux_principles ?? ""} />
        </div>
        <div>
          <Label htmlFor="review_criteria">Review criteria</Label>
          <Textarea id="review_criteria" name="review_criteria" rows={3} placeholder="What matters most for this project (e.g. conversion on onboarding, WCAG AA)" defaultValue={project?.review_criteria ?? ""} />
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <LinkButton href={cancelHref} variant="secondary">Cancel</LinkButton>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
