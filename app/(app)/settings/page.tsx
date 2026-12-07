import { Card, CardHeader, PageHeader } from "@/components/ui";
import { envStatus } from "@/lib/env";

export default function Settings() {
  const s = envStatus();
  const rows: [string, boolean, string][] = [
    ["Supabase", s.supabase, "Database, auth and file storage"],
    ["Supabase service role", s.serviceRole, "Server-side jobs"],
    ["Anthropic API", s.anthropic, `AI analysis · model ${s.model}`],
    ["Figma", false, "Planned. Uploads go through a source adapter so Figma can plug in later."],
  ];
  return (
    <>
      <PageHeader title="Settings" />
      <Card className="max-w-2xl">
        <CardHeader title="Integrations" sub="Keys live in environment variables on the server and are never sent to the browser." />
        <ul className="divide-y divide-line">
          {rows.map(([k, ok, d]) => (
            <li key={k} className="flex items-center justify-between px-4 py-3">
              <div><p className="font-medium">{k}</p><p className="text-xs text-ink-2">{d}</p></div>
              <span className={`text-xs font-medium ${ok ? "text-ok" : "text-ink-3"}`}>{ok ? "Connected" : "Not configured"}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
