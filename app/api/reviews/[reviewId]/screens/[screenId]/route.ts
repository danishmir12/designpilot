import { anthropic, MODEL } from "@/lib/ai/client";
import { prepareImage } from "@/lib/ai/image";
import { AUDIT_SYSTEM, auditPrompt, parseJsonAnswer, REVIEW_SCHEMA, type ReviewOutput } from "@/lib/ai/prompts";
import { loadReviewContext } from "@/lib/review-context";
import { createClient } from "@/lib/supabase/server";
import { SEVERITIES } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Reviews ONE screen. Streams a heartbeat while Claude works so the request stays alive on
 * Netlify, then writes observations to the database and ends with a JSON line:
 *   {"ok":true,"count":N,"summary":"..."}  or  {"ok":false,"error":"..."}
 */
export async function POST(_req: Request, { params }: { params: Promise<{ reviewId: string; screenId: string }> }) {
  const { reviewId, screenId } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return Response.json({ ok: false, error: "Not signed in." }, { status: 401 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const beat = setInterval(() => controller.enqueue(encoder.encode(" ")), 4000);
      const finish = (payload: object) => {
        clearInterval(beat);
        controller.enqueue(encoder.encode("\n" + JSON.stringify(payload)));
        controller.close();
      };
      try {
        const [{ data: review }, { data: screen }] = await Promise.all([
          supabase.from("reviews").select("id, project_id, iteration_id").eq("id", reviewId).single(),
          supabase.from("screens").select("id, name, storage_path, iteration_id").eq("id", screenId).single(),
        ]);
        if (!review || !screen || screen.iteration_id !== review.iteration_id) throw new Error("Review or screen not found.");

        // Re-running a screen replaces its earlier undecided AI observations in this review.
        await supabase.from("observations").delete()
          .eq("review_id", reviewId).eq("screen_id", screenId).eq("origin", "ai").eq("decision", "pending");

        const { data: file, error: dlErr } = await supabase.storage.from("designs").download(screen.storage_path);
        if (dlErr || !file) throw new Error(`Could not load the image: ${dlErr?.message ?? "missing file"}`);
        const images = await prepareImage(Buffer.from(await file.arrayBuffer()));
        const ctx = await loadReviewContext(supabase, review.project_id, review.iteration_id, screenId);

        const content: Array<
          | { type: "text"; text: string }
          | { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } }
        > = [];
        images.forEach((img) => {
          if (images.length > 1) content.push({ type: "text", text: img.label });
          content.push({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } });
        });
        content.push({ type: "text", text: auditPrompt(ctx) });

        const call = (withEffort: boolean) =>
          anthropic().messages.stream({
            model: MODEL,
            max_tokens: 8000,
            system: AUDIT_SYSTEM,
            output_config: {
              ...(withEffort ? { effort: "medium" as const } : {}),
              format: { type: "json_schema", schema: REVIEW_SCHEMA },
            },
            messages: [{ role: "user", content }],
          }).finalMessage();
        let message;
        try {
          message = await call(true);
        } catch (err) {
          // Some models don't take an effort setting; retry once without it.
          if (err instanceof Error && /effort/i.test(err.message)) message = await call(false);
          else throw err;
        }

        if (message.stop_reason === "max_tokens") throw new Error("The AI answer was cut off. Try re-running this screen.");
        const out = parseJsonAnswer<ReviewOutput>(message.content as Array<{ type: string; text?: string }>);
        const issues = (out.issues ?? []).filter((i) => i.title && i.description).slice(0, 10);

        if (issues.length) {
          const { error } = await supabase.from("observations").insert(
            issues.map((i) => ({
              review_id: reviewId,
              project_id: review.project_id,
              screen_id: screenId,
              title: i.title.slice(0, 200),
              category: i.category || "Other",
              severity: SEVERITIES.includes(i.severity) ? i.severity : "Medium",
              description: i.description,
              why_it_matters: i.why_it_matters || null,
              suggestion: i.suggestion || null,
              location: i.location || null,
              confidence: ["high", "medium", "low"].includes(i.confidence) ? i.confidence : null,
              origin: "ai",
            })),
          );
          if (error) throw new Error(error.message);
        }
        finish({ ok: true, count: issues.length, summary: out.summary, purpose: out.screen_purpose, screen: screen.name });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Review failed.";
        finish({ ok: false, error: msg.includes("credit balance") ? "Your Anthropic account has no credits. Add credits at platform.claude.com → Billing." : msg });
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
