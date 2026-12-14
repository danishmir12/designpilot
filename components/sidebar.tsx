"use client";
import clsx from "clsx";
import { ClipboardCheck, FolderKanban, LayoutDashboard, ListChecks, MessageSquareText, Settings } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/reviews", label: "Design Reviews", icon: ClipboardCheck },
  { href: "/feedback", label: "Feedback", icon: MessageSquareText },
  { href: "/checklists", label: "Review Checklists", icon: ListChecks },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Small spinner on the clicked nav item until the new page arrives. */
function PendingDot() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span aria-hidden className="ml-auto size-3 animate-spin rounded-full border-[1.5px] border-ink-3 border-t-transparent" />
  ) : null;
}

export function Sidebar({ email }: { email: string }) {
  const path = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 flex w-56 flex-col border-r border-line bg-white">
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="grid size-6 place-items-center rounded bg-ink text-[11px] font-bold text-white">DP</div>
        <span className="font-semibold tracking-tight">DesignPilot</span>
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-2">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                active ? "bg-canvas font-medium text-ink" : "text-ink-2 hover:bg-canvas hover:text-ink",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {label}
              <PendingDot />
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <p className="truncate text-xs text-ink-2">{email}</p>
        <form action="/auth/signout" method="post">
          <button className="mt-1 text-xs text-ink-3 hover:text-ink">Sign out</button>
        </form>
      </div>
    </aside>
  );
}
