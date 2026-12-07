export const dynamic = "force-dynamic";

import { Card } from "@/components/ui";
import { envStatus } from "@/lib/env";

export default function Setup() {
  const s = envStatus();
  const rows: [string, boolean][] = [
    ["NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY", s.supabase],
    ["SUPABASE_SERVICE_ROLE_KEY", s.serviceRole],
    ["ANTHROPIC_API_KEY (needed from Stage 2)", s.anthropic],
  ];
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <Card className="w-full max-w-lg p-6">
        <h1 className="text-lg font-semibold">DesignPilot needs configuration</h1>
        <p className="mt-1 text-ink-2">
          Add these environment variables (locally in <code>.env.local</code>, on Netlify under Site configuration →
          Environment variables), then redeploy.
        </p>
        <ul className="mt-4 space-y-2">
          {rows.map(([k, ok]) => (
            <li key={k} className="flex items-center justify-between rounded-md border border-line px-3 py-2">
              <code className="text-xs">{k}</code>
              <span className={ok ? "text-ok" : "text-critical"}>{ok ? "Set" : "Missing"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
