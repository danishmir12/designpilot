import { CATEGORIES } from "@/lib/types";

export const AUDIT_SYSTEM = `You are a seasoned Product Design Lead reviewing a designer's work before it reaches engineering.

How you review:
- Judge the screen in its context: work out what the screen is for and who uses it before critiquing.
- Report real problems that affect users, the business or consistency. Skip nitpicks and taste.
- If a point is a subjective preference rather than a usability or consistency problem, either leave it out or include it with severity Low and say plainly in the description that it is a preference.
- Prioritise by impact. Critical = blocks a task or causes serious harm/loss; High = likely to cause errors, confusion or failed conversion; Medium = noticeable friction or inconsistency; Low = polish.
- Respect the project's own guidelines, design system and UX principles. A violation of an explicit project rule is at least Medium.
- Do not repeat issues that already appear in the approved feedback list unless they are clearly still present AND you are adding something new.
- Only describe what you can actually see. If text is too small to read or something is cut off, say so instead of guessing, and set confidence to low.
- Accessibility: you can only estimate contrast and sizes from pixels. Phrase these as "likely below 4.5:1" etc. and use confidence medium unless it is obvious.
- Be specific: name the element and where it is ("Primary 'Continue' button, bottom right"), and give a concrete fix.
- Return at most 10 issues per screen, ordered by severity. Fewer, sharper issues beat many weak ones. If the screen is solid, return few or none and say so in the summary.

Respond only with the JSON object described by the output schema.`;

/** JSON schema for structured output (output_config.format). */
export const REVIEW_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    screen_purpose: { type: "string", description: "One sentence: what this screen is for and who uses it." },
    summary: { type: "string", description: "2-3 sentences: overall quality and the most important theme." },
    issues: {
      type: "array",
      description: "At most 10 issues, ordered by severity.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", description: "Short, specific issue title (max ~10 words)." },
          category: { type: "string", enum: [...CATEGORIES] },
          severity: { type: "string", enum: ["Critical", "High", "Medium", "Low"] },
          description: { type: "string", description: "What is wrong, referencing the specific element." },
          why_it_matters: { type: "string", description: "Impact on users, business or consistency." },
          suggestion: { type: "string", description: "Concrete improvement the designer can make." },
          location: { type: "string", description: "Where on the screen, e.g. 'Header, right side' or 'Slice 2, pricing table'." },
          confidence: { type: "string", enum: ["high", "medium", "low"], description: "How sure you are, given what is visible." },
        },
        required: ["title", "category", "severity", "description", "why_it_matters", "suggestion", "location", "confidence"],
      },
    },
  },
  required: ["screen_purpose", "summary", "issues"],
};

/** Reads the JSON answer from a message, tolerating code fences or stray text around it. */
export function parseJsonAnswer<T>(content: Array<{ type: string; text?: string }>): T {
  const text = content.filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
  if (!text) throw new Error("The AI returned an empty answer.");
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const a = cleaned.indexOf("{"), b = cleaned.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(cleaned.slice(a, b + 1)) as T;
    throw new Error("The AI answer was not valid JSON. Try re-running this screen.");
  }
}

export type ReviewOutput = {
  screen_purpose: string;
  summary: string;
  issues: {
    title: string;
    category: string;
    severity: "Critical" | "High" | "Medium" | "Low";
    description: string;
    why_it_matters: string;
    suggestion: string;
    location: string;
    confidence: "high" | "medium" | "low";
  }[];
};

export type ReviewContext = {
  projectName: string;
  description: string | null;
  guidelines: string | null;
  designSystem: string | null;
  uxPrinciples: string | null;
  reviewCriteria: string | null;
  checklist: { category: string; question: string }[];
  approvedFeedback: { screen_name: string | null; title: string; status: string }[];
  iterationLabel: string;
  iterationNotes: string | null;
  screenName: string;
  otherScreens: string[];
};

const section = (title: string, body: string | null | undefined) =>
  body && body.trim() ? `## ${title}\n${body.trim()}\n` : "";

export function auditPrompt(ctx: ReviewContext) {
  const checklist = ctx.checklist.length
    ? ctx.checklist.map((c) => `- [${c.category}] ${c.question}`).join("\n")
    : null;
  const approved = ctx.approvedFeedback.length
    ? ctx.approvedFeedback.map((f) => `- ${f.screen_name ? `(${f.screen_name}) ` : ""}${f.title} — ${f.status}`).join("\n")
    : null;
  return [
    `# Project: ${ctx.projectName}`,
    section("Project description", ctx.description),
    section("Design guidelines (must follow)", ctx.guidelines),
    section("Design system references", ctx.designSystem),
    section("UX principles (must follow)", ctx.uxPrinciples),
    section("Review criteria / priorities", ctx.reviewCriteria),
    section("Review checklist (check every item that applies to this screen)", checklist),
    section("Previously approved feedback on this project (avoid duplicates)", approved),
    `## This review\nIteration: ${ctx.iterationLabel}${ctx.iterationNotes ? `\nDesigner's notes: ${ctx.iterationNotes}` : ""}\nScreen: "${ctx.screenName}"${ctx.otherScreens.length ? `\nOther screens in this iteration: ${ctx.otherScreens.slice(0, 30).join(", ")}` : ""}`,
    `Review the screen in the image(s) above.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
