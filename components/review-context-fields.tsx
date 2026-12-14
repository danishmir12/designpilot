"use client";
import clsx from "clsx";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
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
 * Review context fields on the left, suggestion library in a fixed right panel.
 * The panel follows the focused field; picking a suggestion adds/removes a "- " line.
 */
export function ReviewContextFields({ project }: { project?: Project }) {
  const [values, setValues] = useState<Record<PresetKey, string>>({
    guidelines: project?.guidelines ?? "",
    ux_principles: project?.ux_principles ?? "",
  });
  const [active, setActive] = useState<PresetKey>("guidelines");

  const has = (key: PresetKey, item: string) =>
    values[key].split("\n").some((l) => l.trim() === toLine(item));
  const count = (key: PresetKey) =>
    PRESETS[key].groups.flatMap((g) => g.items).filter((i) => has(key, i)).length;

  function toggle(key: PresetKey, item: string) {
    const line = toLine(item);
    const v = values[key];
    const next = has(key, item)
      ? v.split("\n").filter((l) => l.trim() !== line).join("\n")
      : v.trim() ? `${v.replace(/\s+$/, "")}\n${line}` : line;
    setValues({ ...values, [key]: next });
  }

  const presetField = (key: PresetKey, placeholder: string) => (
    <div>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={key}>{PRESETS[key].title}</Label>
        <span className={clsx("text-xs", active === key ? "font-medium text-brand" : "text-ink-3")}>
          {count(key) ? `${count(key)} from suggestions` : active === key ? "Suggestions on the right →" : ""}
        </span>
      </div>
      <Textarea
        id={key}
        name={key}
        rows={6}
        placeholder={placeholder}
        value={values[key]}
        onFocus={() => setActive(key)}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
        className={clsx(active === key && "border-brand/40")}
      />
    </div>
  );

  const current = PRESETS[active];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-5">
      <div className="space-y-4">
        {presetField("guidelines", "Pick from the suggestions or write your own, e.g. Primary buttons are always filled brand blue.")}
        <div>
          <Label htmlFor="design_system_refs">Design system references</Label>
          <Textarea id="design_system_refs" name="design_system_refs" rows={3} placeholder="Type scale, spacing scale, colour tokens, component rules, links" defaultValue={project?.design_system_refs ?? ""} />
        </div>
        {presetField("ux_principles", "Pick from the suggestions or write your own, e.g. Always confirm destructive actions.")}
        <div>
          <Label htmlFor="review_criteria">Review criteria</Label>
          <Textarea id="review_criteria" name="review_criteria" rows={3} placeholder="What matters most for this project (e.g. conversion on onboarding, WCAG AA)" defaultValue={project?.review_criteria ?? ""} />
        </div>
      </div>

      <aside className="self-start lg:sticky lg:top-6">
        <div className="rounded-md border border-line bg-canvas">
          <div role="tablist" aria-label="Suggestions for" className="flex gap-1 border-b border-line p-1">
            {(Object.keys(PRESETS) as PresetKey[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active === k}
                onClick={() => setActive(k)}
                className={clsx(
                  "flex-1 rounded px-2 py-1.5 text-xs font-medium transition-colors",
                  active === k ? "bg-white text-ink shadow-sm" : "text-ink-2 hover:text-ink",
                )}
              >
                {PRESETS[k].title}
                {count(k) > 0 && <span className="ml-1 text-brand">{count(k)}</span>}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="max-h-[calc(100vh-10rem)] space-y-4 overflow-y-auto p-3">
            <p className="text-xs text-ink-2">Click to add to {current.title.toLowerCase()}. Click again to remove.</p>
            {current.groups.map((g) => (
              <div key={g.group}>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-2">{g.group}</p>
                <div className="space-y-1">
                  {g.items.map((item) => {
                    const on = has(active, item);
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(active, item)}
                        className={clsx(
                          "flex w-full items-start gap-1.5 rounded-md border px-2 py-1.5 text-left text-xs leading-snug transition-colors",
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
        </div>
      </aside>
    </div>
  );
}
