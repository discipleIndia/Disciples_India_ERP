# Hosting on GitHub Pages (with a Custom Domain)

This app is a static React + Vite site, so GitHub Pages can host it for free.
Everything needed is already in the project:

| File | Purpose |
|------|---------|
| `.github/workflows/deploy-gh-pages.yml` | Builds the site and publishes it automatically on every push to `main` |
| `vite.config.js` → `base: './'` | Relative asset paths – works on a custom domain **and** on `https://<user>.github.io/<repo>/` |
| `HashRouter` (in `src/App.jsx`) | URLs look like `/#/dashboard`, so page refreshes never give a 404 on GitHub Pages |
| `public/.nojekyll` | Stops GitHub from running Jekyll on the build output |
| `.gitignore` | Keeps `node_modules/` and `dist/` out of the repository |

---

## Step 0 — Go live with real data first (important)

While `APPS_SCRIPT_URL` in `src/config/appConfig.js` is still `CONFIGURE_YOUR_APPS_SCRIPT_URL`,
the site runs in **Demo / Preview Mode**: every registration is kept in the browser's memory
and is **lost when the page is refreshed**. A yellow "Demo Mode" notice is shown on the student portal.

1. Follow `docs/GOOGLE_DRIVE_AND_APPS_SCRIPT_GUIDE.md` (or README §3) to create the Google Sheet and Apps Script.
2. Paste the **updated** `google-apps-script/AllInOne_BoundWorkbook.gs` (it now contains session-token security – see below).
3. **Deploy → New deployment → Web app**
   - *Execute as:* **Me**
   - *Who has access:* **Anyone** ← required, because students register from the public website without a Google login.
     Staff data is still protected: every staff request needs a server-issued login token.
4. Copy the Web App URL (ends in `/exec`) into `APPS_SCRIPT_URL` in `src/config/appConfig.js`
   (also fill `GOOGLE_SHEET_ID` and `GOOGLE_DRIVE_FOLDER_ID`).
5. Change the default Super Admin password (`Admin@123`) in the **Employees** tab of the sheet.

> Whenever you change the Apps Script code later, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**
> so the same `/exec` URL keeps working.

---

## Step 1 — Put the project on GitHub

```powershell
cd "D:\Diciples ERP System"
git init
git add .
git commit -m "HTD ERP initial commit"
git branch -M main
git remote add origin https://github.com/<your-account>/<your-repo>.git
git push -u origin main
```

(Or create the repository in GitHub Desktop and publish the folder.)

## Step 2 — Turn on GitHub Pages (one time)

1. GitHub repository → **Settings → Pages**.
2. **Build and deployment → Source: GitHub Actions**.
3. Open the **Actions** tab – the "Deploy to GitHub Pages" workflow runs (≈1–2 min).
   When it turns green, the site is live at `https://<your-account>.github.io/<your-repo>/`.

From now on, every `git push` to `main` re-deploys automatically.
You can also re-run it manually: **Actions → Deploy to GitHub Pages → Run workflow**.

## Step 3 — Custom domain (your manual step)

1. **Settings → Pages → Custom domain** → enter your domain (e.g. `erp.yourdomain.com` or `yourdomain.com`) → **Save**.
2. At your domain registrar / DNS provider add:

   **Sub-domain** (e.g. `erp.yourdomain.com`) – recommended:

   | Type | Name | Value |
   |------|------|-------|
   | CNAME | `erp` | `<your-account>.github.io` |

   **Root / apex domain** (e.g. `yourdomain.com`):

   | Type | Name | Value |
   |------|------|-------|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | AAAA (optional) | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | CNAME | `www` | `<your-account>.github.io` |

3. Wait for DNS to propagate (minutes to a few hours), then tick **Enforce HTTPS** on the Pages settings screen.

No code change is needed for the custom domain — the relative `base: './'` handles both URLs.
(With the GitHub Actions method the domain is stored in the Pages settings, so a `CNAME` file is not required.)

## Step 4 — Check the live site

- `https://your-domain/` → Student Registration & Assessment portal (no "Demo Mode" banner once Apps Script is configured).
- `https://your-domain/#/login` → Staff / Admin login.
- Register a test student, then sign in as Super Admin and confirm the record appears in **Candidates** and in the Google Sheet.

## Updating the site

Edit files → `git add . && git commit -m "..." && git push` → the Action redeploys in ~2 minutes.
To test locally first: `npm run build` then `npm run preview` (opens the production build on http://localhost:4173).

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Blank page / 404 for JS files | Make sure Pages **Source = GitHub Actions** (not "Deploy from a branch"). |
| "Demo Mode" banner still shows | `APPS_SCRIPT_URL` not set, or the change was not pushed. |
| "Unable to reach the server" | Apps Script Web App access must be **Anyone**; URL must end with `/exec`. |
| "Your session has expired" right after login | The sheet still runs the old script – paste the updated `AllInOne_BoundWorkbook.gs` and deploy a **New version**. |
| Custom domain shows GitHub 404 | DNS not propagated yet, or the domain was removed from Settings → Pages. |
