"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { FEEDBACK_STATUSES, SEVERITIES, type FeedbackStatus, type Severity } from "@/lib/types";

export async function updateFeedback(id: string, patch: { status?: FeedbackStatus; severity?: Severity; title?: string; description?: string; suggestion?: string | null }) {
  const { supabase } = await requireUser();
  if (patch.status && !FEEDBACK_STATUSES.includes(patch.status)) throw new Error("Invalid status");
  if (patch.severity && !SEVERITIES.includes(patch.severity)) throw new Error("Invalid severity");
  const { data } = await supabase.from("feedback").update(patch).eq("id", id).select("project_id, ref").single();
  if (data && patch.status) {
    await supabase.from("activity").insert({ project_id: data.project_id, kind: "feedback", message: `${data.ref} marked ${patch.status}` });
  }
  revalidatePath("/feedback");
  revalidatePath("/");
}
