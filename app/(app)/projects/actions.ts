"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

function readProject(form: FormData) {
  const s = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v === "" ? null : v;
  };
  return {
    name: s("name") ?? "Untitled project",
    description: s("description"),
    client_name: s("client_name"),
    designers: String(form.get("designers") ?? "")
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean),
    guidelines: s("guidelines"),
    design_system_refs: s("design_system_refs"),
    ux_principles: s("ux_principles"),
    review_criteria: s("review_criteria"),
  };
}

export async function createProject(form: FormData) {
  const { supabase } = await requireUser();
  const values = readProject(form);
  const { data, error } = await supabase.from("projects").insert(values).select("id").single();
  if (error) throw new Error(error.message);

  // Attach the user's default checklists to the new project.
  const { data: defaults } = await supabase.from("checklists").select("id").eq("is_default", true);
  if (defaults?.length) {
    await supabase
      .from("project_checklists")
      .insert(defaults.map((c) => ({ project_id: data.id, checklist_id: c.id })));
  }
  await supabase.from("activity").insert({ project_id: data.id, kind: "project", message: `Created project ${values.name}` });
  revalidatePath("/projects");
  redirect(`/projects/${data.id}`);
}

export async function updateProject(id: string, form: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("projects").update(readProject(form)).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function archiveProject(id: string, archived: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("projects").update({ archived }).eq("id", id);
  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
}

export async function deleteProject(id: string) {
  const { supabase, user } = await requireUser();
  // Remove stored files first, then the rows (cascade).
  const { data: screens } = await supabase.from("screens").select("storage_path").eq("project_id", id);
  const paths = (screens ?? []).map((s) => s.storage_path).filter((p) => p.startsWith(`${user.id}/`));
  for (let i = 0; i < paths.length; i += 100) {
    await supabase.storage.from("designs").remove(paths.slice(i, i + 100));
  }
  await supabase.from("projects").delete().eq("id", id);
  revalidatePath("/projects");
  redirect("/projects");
}

/** Creates the next iteration row; the browser then uploads files straight to Storage. */
export async function createIteration(projectId: string, label: string | null, notes: string | null) {
  const { supabase } = await requireUser();
  const { data: last } = await supabase
    .from("iterations")
    .select("number")
    .eq("project_id", projectId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const number = (last?.number ?? 0) + 1;
  const { data, error } = await supabase
    .from("iterations")
    .insert({ project_id: projectId, number, label: label || `Iteration ${number}`, notes })
    .select("id, number")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export type NewScreen = {
  name: string;
  storage_path: string;
  mime_type: string;
  width: number;
  height: number;
  position: number;
  source_file: string;
  source_page: number | null;
};

export async function saveScreens(projectId: string, iterationId: string, screens: NewScreen[]) {
  const { supabase, user } = await requireUser();
  const safe = screens.filter((s) => s.storage_path.startsWith(`${user.id}/`));
  const { error } = await supabase
    .from("screens")
    .insert(safe.map((s) => ({ ...s, project_id: projectId, iteration_id: iterationId })));
  if (error) throw new Error(error.message);
  const { data: it } = await supabase.from("iterations").select("number").eq("id", iterationId).single();
  await supabase.from("activity").insert({
    project_id: projectId,
    kind: "upload",
    message: `Uploaded ${safe.length} screen${safe.length === 1 ? "" : "s"} as Iteration ${it?.number ?? ""}`,
  });
  revalidatePath(`/projects/${projectId}`);
}

export async function renameScreen(screenId: string, projectId: string, name: string) {
  const { supabase } = await requireUser();
  await supabase.from("screens").update({ name: name.trim() || "Untitled screen" }).eq("id", screenId);
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteIteration(iterationId: string, projectId: string) {
  const { supabase, user } = await requireUser();
  const { data: screens } = await supabase.from("screens").select("storage_path").eq("iteration_id", iterationId);
  const paths = (screens ?? []).map((s) => s.storage_path).filter((p) => p.startsWith(`${user.id}/`));
  if (paths.length) await supabase.storage.from("designs").remove(paths);
  await supabase.from("iterations").delete().eq("id", iterationId);
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}
