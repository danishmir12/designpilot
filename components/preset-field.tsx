"use client";
import clsx from "clsx";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { Label, Textarea } from "@/components/ui";
import type { PresetGroup } from "@/lib/presets";

const toLine = (item: string) => `- ${item}`;

/** Textarea with a library of presets. Clicking a preset adds or removes it as a "- " line. */
export function PresetField({
  name,
  label,
  placeholder,
  defaultValue,
  presets,
  rows = 4,
}: {
  name: string;
  label: string;
  placeholder?: string;
  defaultValue?: string | null;
  presets: PresetGroup[];
  rows?: number;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const lines = value.split("\n").map((l) => l.trim());
  const has = (item: string) => lines.includes(toLine(item));
  const picked = presets.flatMap((g) => g.items).filter(has).length;

  function toggle(item: string) {
    const line = toLine(item);
    if (has(item)) {
      setValue(value.split("\n").filter((l) => l.trim() !== line).join("\n"));
    } else {
      setValue(value.trim() ? `${value.replace(/\s+$/, "")}\n${line}` : line);
    }
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={name}>{label}</Label>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="text-xs font-medium text-brand hover:underline"
          aria-expanded={open}
          aria-controls={`${name}-presets`}
        >
          {open ? "Hide suggestions" : `Pick from suggestions${picked ? ` (${picked} added)` : ""}`}
        </button>
      </div>

      {open && (
        <div id={`${name}-presets`} className="mb-2 space-y-3 rounded-md border border-line bg-canvas p-3">
          {presets.map((g) => (
            <div key={g.group}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-2">{g.group}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((item) => {
                  const on = has(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(item)}
                      className={clsx(
                        "inline-flex items-start gap-1 rounded-md border px-2 py-1 text-left text-xs transition-colors",
                        on ? "border-brand bg-brand-soft text-brand" : "border-line bg-white text-ink-2 hover:border-ink-3 hover:text-ink",
                      )}
                    >
                      {on ? <Check className="mt-px size-3 shrink-0" /> : <Plus className="mt-px size-3 shrink-0" />}
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Textarea id={name} name={name} rows={rows} placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
    </div>
  );
}
