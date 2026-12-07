"use client";
import { FileUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createIteration, saveScreens, type NewScreen } from "@/app/(app)/projects/actions";
import { Button, Card, Input, Label, Notice, Textarea } from "@/components/ui";
import { prepareFiles } from "@/lib/prepare-files";
import { createClient } from "@/lib/supabase/client";

const ACCEPT = ".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf";

export function Uploader({ projectId, nextNumber, onDone }: { projectId: string; nextNumber: number; onDone?: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [label, setLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const busy = status !== null;

  function add(list: FileList | null) {
    if (!list) return;
    const ok = Array.from(list).filter((f) => /\.(png|jpe?g|pdf)$/i.test(f.name));
    setFiles((prev) => [...prev, ...ok]);
    if (ok.length < list.length) setError("Some files were skipped. Only PNG, JPG and PDF are supported.");
  }

  async function upload() {
    setError(null);
    try {
      setStatus("Preparing files…");
      const prepared = await prepareFiles(files, setStatus);
      if (prepared.length === 0) throw new Error("Nothing to upload.");

      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Your session expired. Sign in again.");

      const iteration = await createIteration(projectId, label.trim() || null, notes.trim() || null);
      const rows: NewScreen[] = [];
      for (let i = 0; i < prepared.length; i++) {
        const p = prepared[i];
        setStatus(`Uploading ${i + 1} of ${prepared.length}`);
        const path = `${auth.user.id}/${projectId}/${iteration.id}/${String(i).padStart(3, "0")}-${crypto.randomUUID().slice(0, 8)}.${p.ext}`;
        const { error: upErr } = await supabase.storage.from("designs").upload(path, p.blob, { contentType: p.mime });
        if (upErr) throw new Error(`Upload failed for ${p.name}: ${upErr.message}`);
        rows.push({
          name: p.name,
          storage_path: path,
          mime_type: p.mime,
          width: p.width,
          height: p.height,
          position: i,
          source_file: p.sourceFile,
          source_page: p.sourcePage,
        });
      }
      setStatus("Saving…");
      await saveScreens(projectId, iteration.id, rows);
      setFiles([]);
      setLabel("");
      setNotes("");
      setStatus(null);
      onDone?.();
      router.push(`/projects/${projectId}/iterations/${iteration.id}`);
    } catch (e) {
      setStatus(null);
      setError(e instanceof Error ? e.message : "Upload failed.");
    }
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[13px] font-semibold">Upload Iteration {nextNumber}</h2>
        <span className="text-xs text-ink-3">PNG, JPG or PDF · multiple files allowed</span>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={`flex w-full flex-col items-center justify-center rounded-md border border-dashed px-4 py-8 text-center transition-colors ${drag ? "border-brand bg-brand-soft" : "border-line hover:bg-canvas"}`}
      >
        <FileUp className="size-5 text-ink-3" strokeWidth={1.75} />
        <span className="mt-2 font-medium">Drop screens here or click to browse</span>
        <span className="mt-0.5 text-xs text-ink-2">Name files after the screen (e.g. “Checkout - Payment.png”). Names are used to match screens across iterations.</span>
      </button>
      <input ref={input} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />

      {files.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between px-3 py-1.5 text-[13px]">
              <span className="truncate">{f.name}</span>
              <span className="flex items-center gap-3 text-xs text-ink-3">
                {(f.size / 1024 / 1024).toFixed(1)} MB
                {!busy && (
                  <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                    <X className="size-3.5 hover:text-ink" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="label" hint="Optional">Label</Label>
          <Input id="label" placeholder={`Iteration ${nextNumber}`} value={label} onChange={(e) => setLabel(e.target.value)} disabled={busy} />
        </div>
        <div>
          <Label htmlFor="notes" hint="Optional">Notes from the designer</Label>
          <Textarea id="notes" rows={1} className="min-h-9" value={notes} onChange={(e) => setNotes(e.target.value)} disabled={busy} />
        </div>
      </div>

      {error && <div className="mt-3"><Notice>{error}</Notice></div>}

      <div className="mt-4 flex items-center justify-end gap-3">
        {status && <span className="text-xs text-ink-2">{status}</span>}
        <Button onClick={upload} disabled={busy || files.length === 0}>
          {busy ? "Uploading…" : `Upload ${files.length || ""} file${files.length === 1 ? "" : "s"}`}
        </Button>
      </div>
    </Card>
  );
}
