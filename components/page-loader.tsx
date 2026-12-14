/** Shown by Next.js while a page in the app loads. Sidebar stays put; only the content area swaps. */
export function TopBar() {
  return (
    <div role="progressbar" aria-label="Loading page" className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-brand/10">
      <div className="dp-progress h-full w-full bg-brand" />
    </div>
  );
}

function Bone({ className }: { className: string }) {
  return <div className={`dp-skeleton ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <TopBar />
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-2">
          <Bone className="h-6 w-48" />
          <Bone className="h-4 w-80" />
        </div>
        <Bone className="h-8 w-28" />
      </div>
      <div className="mb-6 grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-line bg-white px-4 py-3">
            <Bone className="h-3 w-20" />
            <Bone className="mt-2 h-6 w-12" />
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3"><Bone className="h-4 w-36" /></div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-0">
            <Bone className="h-9 w-14" />
            <div className="flex-1 space-y-1.5">
              <Bone className="h-3.5 w-1/3" />
              <Bone className="h-3 w-1/5" />
            </div>
            <Bone className="h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
