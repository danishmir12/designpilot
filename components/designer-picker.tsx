"use client";
import clsx from "clsx";
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Input, Label } from "@/components/ui";

/** Pick designers from earlier projects or add new names. Submits as a comma-separated "designers" field. */
export function DesignerPicker({ known, defaultValue = [] }: { known: string[]; defaultValue?: string[] }) {
  const [selected, setSelected] = useState<string[]>(defaultValue);
  const [draft, setDraft] = useState("");
  const isOn = (n: string) => selected.some((s) => s.toLowerCase() === n.toLowerCase());
  const toggle = (n: string) =>
    setSelected(isOn(n) ? selected.filter((s) => s.toLowerCase() !== n.toLowerCase()) : [...selected, n]);

  function addDraft() {
    const names = draft.split(",").map((d) => d.trim()).filter(Boolean);
    const next = [...selected];
    names.forEach((n) => { if (!next.some((s) => s.toLowerCase() === n.toLowerCase())) next.push(n); });
    setSelected(next);
    setDraft("");
  }

  const suggestions = known.filter((k) => !isOn(k));

  return (
    <div>
      <Label htmlFor="designer-input">Assigned designers</Label>
      <input type="hidden" name="designers" value={selected.join(", ")} />

      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        {selected.map((n) => (
          <span key={n} className="inline-flex items-center gap-1 rounded bg-brand-soft py-0.5 pl-2 pr-1 text-xs font-medium text-brand">
            {n}
            <button type="button" aria-label={`Remove ${n}`} onClick={() => toggle(n)} className="rounded p-0.5 hover:bg-brand/10">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <Input
          id="designer-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addDraft(); }
            if (e.key === "Backspace" && !draft && selected.length) setSelected(selected.slice(0, -1));
          }}
          onBlur={addDraft}
          placeholder={selected.length ? "Add another…" : "Type a name and press Enter"}
          className="h-7 min-w-40 flex-1 border-0 px-1 focus:ring-0"
        />
      </div>

      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-ink-3">Previous designers:</span>
          {suggestions.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => toggle(n)}
              className={clsx("inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-0.5 text-xs text-ink-2 hover:border-ink-3 hover:text-ink")}
            >
              {isOn(n) ? <Check className="size-3" /> : <Plus className="size-3" />}
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
