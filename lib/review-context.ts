import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { ReviewContext } from "@/lib/ai/prompts";

type DB = Awaited<ReturnType<typeof createClient>>;

/** Everything the AI needs to know about a project before reviewing one of its screens. */
export async function loadReviewContext(supabase: DB, projectId: string, iterationId: string, screenId: string): Promise<ReviewContext> {
  const [{ data: project }, { data: iteration }, { data: screens }, { data: pcs }, { data: feedback }] = await Promise.all([
    supabase.from("projects").select("*").eq("id", projectId).single(),
    supabase.from("iterations").select("number, label, notes").eq("id", iterationId).single(),
    supabase.from("screens").select("id, name").eq("iteration_id", iterationId).order("position"),
    supabase.from("project_checklists").select("checklist_id").eq("project_id", projectId),
    supabase.from("feedback").select("screen_name, title, status").eq("project_id", projectId).order("created_at", { ascending: false }).limit(40),
  ]);
  if (!project || !iteration) throw new Error("Project or iteration not found.");

  const ids = (pcs ?? []).map((p) => p.checklist_id);
  const { data: items } = ids.length
    ? await supabase.from("checklist_items").select("category, question, position").in("checklist_id", ids).order("position")
    : { data: [] as { category: string; question: string }[] };

  const screen = (screens ?? []).find((s) => s.id === screenId);
  return {
    projectName: project.name,
    description: project.description,
    guidelines: project.guidelines,
    designSystem: project.design_system_refs,
    uxPrinciples: project.ux_principles,
    reviewCriteria: project.review_criteria,
    checklist: (items ?? []).map((i) => ({ category: i.category, question: i.question })),
    approvedFeedback: feedback ?? [],
    iterationLabel: `#${iteration.number} ${iteration.label ?? ""}`.trim(),
    iterationNotes: iteration.notes,
    screenName: screen?.name ?? "Untitled screen",
    otherScreens: (screens ?? []).filter((s) => s.id !== screenId).map((s) => s.name),
  };
}
