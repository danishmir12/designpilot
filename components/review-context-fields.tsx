"use client";
import clsx from "clsx";
import { Check, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Label, Textarea } from "@/components/ui";
import { DESIGN_GUIDELINES, UX_PRINCIPLES, type PresetGroup } from "@/lib/presets";
import type { Project } from "@/lib/types";

type PresetKey = "guidelines" | "ux_principles";
const PRESETS: Record<PresetKey, { title: string; groups: PresetGroup[] }> = {
  guidelines: { title: "Design guidelines", groups: DESIGN_GUIDELINES },
  ux_principles: { title: "UX principles", groups: UX_PRINCIPLES },
};
const toLine = (item: string) => `- ${item}`;

/**
 * Review context fields. "Pick from suggestions" next to a field opens a drawer on the
 * right edge of the screen; the form itself never moves. Picks add/remove "- " lines.
 */
export function ReviewContextFields({ project }: { project?: Project }) {
  const [values, setValues] = useState<Record<PresetKey, string>>({
    guidelines: project?.guidelines ?? "",
    ux_principles: project?.ux_principles ?? "",
  });
  const [open, setOpen] = useState<PresetKey | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const has = (key: PresetKey, item: string) => values[key].split("\n").some((l) => l.trim() === toLine(item));
  const count = (key: PresetKey) => PRESETS[key].groups.flatMap((g) => g.items).filter((i) => has(key, i)).length;

  function toggle(key: PresetKey, item: string) {
    const line = toLine(item);
    const v = values[key];
    const next = has(key, item)
      ? v.split("\n").filter((l) => l.trim() !== line).join("\n")
      : v.trim() ? `${v.replace(/\s+$/, "")}\n${line}` : line;
    setValues({ ...values, [key]: next });
  }

  function close() {
    setOpen(null);
    opener.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const presetField = (key: PresetKey, placeholder: string) => (
    <div>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={key}>{PRESETS[key].title}</Label>
        <button
          type="button"
          onClick={(e) => { opener.current = e.currentTarget; setOpen(key); }}
          aria-expanded={open === key}
          aria-controls="suggestions-drawer"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
        >
          <Sparkles className="size-3" />
          Pick from suggestions{count(key) ? ` (${count(key)} added)` : ""}
        </button>
      </div>
      <Textarea
        id={key}
        name={key}
        rows={5}
        placeholder={placeholder}
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
        className={clsx(open === key && "border-brand ring-2 ring-brand/15")}
      />
    </div>
  );

  return (
    <>
      <div className="space-y-4">
        {presetField("guidelines", "Write your own or pick from suggestions, e.g. Primary buttons are always filled brand blue.")}
        <div>
          <Label htmlFor="design_system_refs">Design system references</Label>
          <Textarea id="design_system_refs" name="design_system_refs" rows={3} placeholder="Type scale, spacing scale, colour tokens, component rules, links" defaultValue={project?.design_system_refs ?? ""} />
        </div>
        {presetField("ux_principles", "Write your own or pick from suggestions, e.g. Always confirm destructive actions.")}
        <div>
          <Label htmlFor="review_criteria">Review criteria</Label>
          <Textarea id="review_criteria" name="review_criteria" rows={3} placeholder="What matters most for this project (e.g. conversion on onboarding, WCAG AA)" defaultValue={project?.review_criteria ?? ""} />
        </div>
      </div>

      {/* Drawer: non-modal so you can watch the field update while picking. */}
      <aside
        id="suggestions-drawer"
        role="dialog"
        aria-label={open ? `${PRESETS[open].title} suggestions` : undefined}
        aria-hidden={!open}
        inert={!open}
        className={clsx(
          "fixed inset-y-0 right-0 z-40 flex w-[360px] flex-col border-l border-line bg-white shadow-xl transition-transform duration-200 ease-out motion-reduce:transition-none",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {open && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <h2 className="text-[13px] font-semibold">{PRESETS[open].title}</h2>
                <p className="mt-0.5 text-xs text-ink-2">
                  Click to add, click again to remove. {count(open) > 0 && <span className="font-medium text-brand">{count(open)} added</span>}
                </p>
              </div>
              <button ref={closeBtn} type="button" onClick={close} aria-label="Close suggestions" className="rounded p-1 text-ink-2 hover:bg-canvas hover:text-ink">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
              {PRESETS[open].groups.map((g) => (
                <div key={g.group}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-2">{g.group}</p>
                  <div className="space-y-1">
                    {g.items.map((item) => {
                      const on = has(open, item);
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(open, item)}
                          className={clsx(
                            "flex w-full items-start gap-1.5 rounded-md border px-2.5 py-1.5 text-left text-xs leading-snug transition-colors",
                            on ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-ink-2 hover:border-ink-3 hover:text-ink",
                          )}
                        >
                          {on ? <Check className="mt-0.5 size-3 shrink-0" /> : <Plus className="mt-0.5 size-3 shrink-0" />}
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-3">
              <button type="button" onClick={close} className="h-8 w-full rounded-md bg-ink text-[13px] font-medium text-white hover:bg-ink/90">
                Done
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
