import "server-only";
import type { createClient } from "@/lib/supabase/server";

/** Every designer name used on earlier projects, most used first. */
export async function knownDesigners(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.from("projects").select("designers, updated_at").order("updated_at", { ascending: false });
  const counts = new Map<string, { name: string; n: number; order: number }>();
  (data ?? []).forEach((p, i) =>
    (p.designers as string[]).forEach((raw) => {
      const name = raw.trim();
      if (!name) return;
      const key = name.toLowerCase();
      const hit = counts.get(key);
      if (hit) hit.n++;
      else counts.set(key, { name, n: 1, order: i });
    }),
  );
  return [...counts.values()].sort((a, b) => b.n - a.n || a.order - b.order).map((c) => c.name);
}
