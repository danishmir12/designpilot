"use server";
import { revalidatePath } from "next/cache";
import { MODEL } from "@/lib/ai/client";
import { requireUser } from "@/lib/supabase/server";
import type { Observation, Severity } from "@/lib/types";

export async function startReview(iterationId: string) {
  const { supabase } = await requireUser();
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set on the server.");
  const { data: it } = await supabase.from("iterations").select("id, project_id").eq("id", iterationId).single();
  if (!it) throw new Error("Iteration not found.");
  const { data: screens } = await supabase.from("screens").select("id, name").eq("iteration_id", iterationId).order("position");
  if (!screens?.length) throw new Error("This iteration has no screens.");
  const { data: review, error } = await supabase
    .from("reviews")
    .insert({ project_id: it.project_id, iteration_id: iterationId, kind: "audit", status: "running", model: MODEL })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await supabase.from("iterations").update({ status: "reviewing" }).eq("id", iterationId);
  return { reviewId: review.id, projectId: it.project_id, screens };
}

export async function finishReview(reviewId: string, summary: string, failed: number) {
  const { supabase } = await requireUser();
  const { data: review } = await supabase.from("reviews").select("project_id, iteration_id").eq("id", reviewId).single();
  if (!review) return;
  const { count } = await supabase.from("observations").select("id", { count: "exact", head: true }).eq("review_id", reviewId);
  await supabase.from("reviews").update({
    status: "completed",
    summary,
    error: failed ? `${failed} screen(s) failed. Open the review to retry them.` : null,
    completed_at: new Date().toISOString(),
  }).eq("id", reviewId);
  await supabase.from("iterations").update({ status: "reviewed" }).eq("id", review.iteration_id);
  await supabase.from("activity").insert({ project_id: review.project_id, kind: "review", message: `AI review finished: ${count ?? 0} observations to triage` });
  revalidatePath(`/projects/${review.project_id}`);
}

type Edits = Partial<Pick<Observation, "title" | "description" | "category" | "severity" | "suggestion" | "why_it_matters" | "location">>;

async function revalidateReview(projectId: string, reviewId: string) {
  revalidatePath(`/projects/${projectId}/reviews/${reviewId}`);
  revalidatePath("/feedback");
  revalidatePath("/");
}

/** Approve (optionally with edits) — the ONLY path by which an AI observation becomes feedback. */
export async function approveObservation(observationId: string, edits: Edits = {}) {
  const { supabase } = await requireUser();
  const { data: o } = await supabase
    .from("observations")
    .select("*, reviews(iteration_id), screens(name)")
    .eq("id", observationId)
    .single();
  if (!o) throw new Error("Observation not found.");
  const merged = { ...o, ...edits };
  if (o.feedback_id) {
    await supabase.from("feedback").update({
      title: merged.title, description: merged.description, category: merged.category,
      severity: merged.severity, suggestion: merged.suggestion,
    }).eq("id", o.feedback_id);
    await supabase.from("observations").update({ ...edits, decision: "approved" }).eq("id", observationId);
  } else {
    const { data: fb, error } = await supabase.from("feedback").insert({
      project_id: o.project_id,
      screen_id: o.screen_id,
      screen_name: (o.screens as { name: string } | null)?.name ?? null,
      title: merged.title,
      description: merged.description,
      category: merged.category,
      severity: merged.severity as Severity,
      suggestion: merged.suggestion,
      original_iteration_id: (o.reviews as { iteration_id: string } | null)?.iteration_id ?? null,
    }).select("id").single();
    if (error) throw new Error(error.message);
    await supabase.from("observations").update({ ...edits, decision: "approved", feedback_id: fb.id }).eq("id", observationId);
  }
  await revalidateReview(o.project_id, o.review_id);
}

export async function saveObservation(observationId: string, edits: Edits) {
  const { supabase } = await requireUser();
  const { data: o } = await supabase.from("observations").select("project_id, review_id, decision").eq("id", observationId).single();
  if (!o) return;
  if (o.decision === "approved") return approveObservation(observationId, edits);
  await supabase.from("observations").update(edits).eq("id", observationId);
  await revalidateReview(o.project_id, o.review_id);
}

export async function setDecision(observationId: string, decision: "pending" | "rejected" | "informational") {
  const { supabase } = await requireUser();
  const { data: o } = await supabase.from("observations").select("project_id, review_id, feedback_id").eq("id", observationId).single();
  if (!o) return;
  // Un-approving removes the feedback item it created.
  if (o.feedback_id) await supabase.from("feedback").delete().eq("id", o.feedback_id);
  await supabase.from("observations").update({ decision, feedback_id: null }).eq("id", observationId);
  await revalidateReview(o.project_id, o.review_id);
}

/** Your own feedback, added during a review. Goes straight to approved. */
export async function addManualFeedback(reviewId: string, screenId: string | null, form: FormData) {
  const { supabase } = await requireUser();
  const { data: review } = await supabase.from("reviews").select("project_id").eq("id", reviewId).single();
  if (!review) throw new Error("Review not found.");
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const { data: o, error } = await supabase.from("observations").insert({
    review_id: reviewId,
    project_id: review.project_id,
    screen_id: screenId,
    title: get("title") || "Untitled feedback",
    category: get("category") || "Other",
    severity: (get("severity") || "Medium") as Severity,
    description: get("description") || get("title"),
    suggestion: get("suggestion") || null,
    origin: "manual",
  }).select("id").single();
  if (error) throw new Error(error.message);
  await approveObservation(o.id);
}
