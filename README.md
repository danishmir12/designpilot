# DesignPilot

AI design review and feedback tracking. Next.js 16 · Supabase · Claude vision · Netlify.

## Status

| Stage | Scope | State |
|---|---|---|
| 1 | Schema, auth, projects, uploads (PNG/JPG/PDF), app shell, dashboard | ✅ Done |
| 2 | AI audit, approve / edit / reject / informational, manual feedback, feedback list | Next |
| 3 | Iteration comparison against approved feedback, report, overrides | |
| 4 | Checklist editor + per-project assignment, dashboard polish | |

## One-time setup

### 1. Supabase
1. Create a project at supabase.com.
2. **SQL Editor → New query** → paste all of `supabase/migrations/0001_init.sql` → **Run**.
   This creates every table (for all stages), row-level security, the private `designs` storage bucket and starter checklists.
3. **Project Settings → API**: copy the Project URL, the `anon` key and the `service_role` key.
4. Optional: **Authentication → Sign In / Providers → Email**, turn off "Confirm email" if you want to skip the confirmation mail for your own account.

### 2. Run locally
```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev                   # http://localhost:3000
```
Create your account on the login screen. (Sign up **after** running the SQL, so your starter checklists get created.)

### 3. Netlify
1. Push this repo to GitHub.
2. Netlify → **Add new site → Import an existing project → GitHub** → pick the repo. Build settings are read from `netlify.toml`.
3. **Add environment variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`.
4. Deploy. Then in Supabase **Authentication → URL Configuration**, set **Site URL** to your Netlify URL and add `https://YOUR-SITE.netlify.app/auth/callback` to Redirect URLs.

## Architecture notes
- **Uploads go browser → Supabase Storage directly** (`<user_id>/<project>/<iteration>/…`), so Netlify's request size limit never applies. Storage policies only allow you to touch your own folder.
- **PDFs are split into one image per page in the browser** (pdf.js), so a PDF page is a screen like any PNG.
- Images larger than 4.5 MB or 7900 px are re-encoded so they stay within Claude's vision limits.
- **Screens are matched across iterations by name.** Name files after the screen, or rename after upload (click the name).
- **AI calls run server-side only, one screen per request** (Stage 2+), to stay inside Netlify's function time limit. Keys never reach the browser.
- `iterations.source` is `'upload'` today. Figma import will add `'figma'` as another source writing the same `screens` rows.
