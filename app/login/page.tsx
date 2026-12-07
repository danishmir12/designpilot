"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Label, Notice } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ tone: "warn" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ tone: "warn", text: error.message });
      else router.replace("/");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${location.origin}/auth/callback` },
      });
      if (error) setMsg({ tone: "warn", text: error.message });
      else if (data.session) router.replace("/");
      else setMsg({ tone: "info", text: "Check your inbox to confirm your email, then sign in." });
    }
    setBusy(false);
  }

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded bg-ink text-xs font-bold text-white">DP</div>
          <span className="text-base font-semibold tracking-tight">DesignPilot</span>
        </div>
        <Card className="p-6">
          <h1 className="text-base font-semibold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
          <form onSubmit={submit} className="mt-4 space-y-3">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
            <Button className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>
          <button
            className="mt-4 text-xs text-ink-2 hover:text-ink"
            onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}
          >
            {mode === "signin" ? "First time here? Create an account" : "Already have an account? Sign in"}
          </button>
        </Card>
      </div>
    </div>
  );
}
