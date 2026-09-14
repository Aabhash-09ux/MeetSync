# TURN setup (Metered.ca) + pushing updates live

Two separate walkthroughs. Do the TURN one once; do the "push and redeploy"
one every time you want to update the live site with new code.

---

## Part 1 — Set up a free TURN server (fixes one-way/broken calls)

1. Go to **https://www.metered.ca/tools/openrelay/** and sign up for a free
   account (no credit card needed).
2. Once logged in, go to your Metered dashboard and create a new app/project
   if it asks — it'll generate TURN credentials for you.
3. Find your **API Key** page, or the **"Get Credentials"** section. You're
   looking for three pieces of info:
   - A TURN **URL**, looks like `turn:relay.metered.ca:80` (sometimes several
     — a `turns:` one too, for TLS)
   - A **username**
   - A **credential** (password)

   Metered usually gives you a small JSON snippet or an API endpoint that
   returns these — if you only see an API key, there may be a "Generate
   Turn Credentials" button that turns it into an actual username/password
   pair. Grab those three values.

4. Go to your **Vercel** project → **Settings → Environment Variables** and
   add:
   ```
   VITE_TURN_URL=turn:relay.metered.ca:80
   VITE_TURN_USERNAME=<the username Metered gave you>
   VITE_TURN_CREDENTIAL=<the credential Metered gave you>
   ```
   (Use whatever exact URL Metered shows you — the port/protocol can vary.)

5. Redeploy (see Part 2 below — changing an env var alone doesn't update the
   already-built site, Vercel needs to rebuild).

6. Test a call between two different networks again. Open the browser
   console (`F12`) during the call — you should see `[webrtc] ... ICE
   state: connected` on both ends instead of getting stuck on `checking` or
   going to `failed`.

That's it — no code changes needed, the app already reads these three env
vars and adds the TURN server automatically when they're present.

---

## Part 2 — Push code changes and redeploy

This is the same for every future update, not just this one.

### If you haven't set up git for this project yet

```powershell
cd path\to\your\project\meetsync
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/your-username/your-repo.git
git push -u origin main
```
(Create the empty repo on GitHub first at github.com/new, then use the URL
it gives you in the `git remote add` line above.)

### If you already have it pushed once (this is the normal case going forward)

1. Copy any new/changed files into your local project folder (e.g. from a
   zip I've given you — but never overwrite your real `.env` files).
2. In a terminal, from your project's root folder:
   ```powershell
   git add .
   git commit -m "Describe what changed, e.g. Add admin plan control"
   git push
   ```
3. That's the whole "push" step. Everything after this is automatic:

   - **Vercel** (frontend): go to your project → **Deployments** tab. A new
     deployment starts within seconds of the push. Click into it to watch
     the build logs if you want to confirm it succeeded.
   - **Render** (backend): go to your service → **Deploys** tab, same
     thing — it picks up the push and redeploys automatically.

   Both platforms watch your GitHub repo's default branch (usually `main`)
   and redeploy on every push to it, as long as auto-deploy hasn't been
   turned off in their settings.

4. Give it a minute or two, then reload your live site and confirm the
   change is there (hard-refresh with `Ctrl+Shift+R` if you don't see it —
   browsers cache aggressively).

### If you changed an environment variable instead of code

Same idea, but you don't need `git push` at all — just save the variable in
Vercel's or Render's dashboard, and:
- **Vercel**: env var changes don't auto-redeploy by default. Go to
  **Deployments**, find the latest one, click the **⋯** menu →
  **Redeploy**.
- **Render**: env var changes DO trigger an automatic redeploy on save.

### Quick troubleshooting

- **Vercel deploy succeeded but the site looks unchanged** → hard refresh,
  or check you're looking at the Production deployment, not a preview one.
- **Render deploy failed** → click into the failed deploy and read the
  build logs; usually a missing env var or a typo in `package.json`.
- **Still not sure it deployed** → check the "Updated"/"Last deploy" time in
  each dashboard against when you pushed.
