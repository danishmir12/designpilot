"use client";
import { useState, useTransition } from "react";
import { renameScreen } from "@/app/(app)/projects/actions";

export function ScreenName({ id, projectId, name }: { id: string; projectId: string; name: string }) {
  const [value, setValue] = useState(name);
  const [, start] = useTransition();
  return (
    <input
      aria-label="Screen name"
      className="w-full truncate rounded px-1 py-0.5 text-[13px] font-medium hover:bg-canvas focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => value !== name && start(() => renameScreen(id, projectId, value))}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    />
  );
}
