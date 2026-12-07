# Disciples HTD ERP — Setup from scratch, security & load testing

One Google Sheet · one Drive folder · one Apps Script · GitHub Pages (**Deploy from a branch**).

> Use **only** `google-apps-script/AllInOne_BoundWorkbook.gs` (+ `appsscript.json`). The split files (`Code.gs`, `Candidates.gs`, …) are the old layout — do **not** paste them.

---

## 1. Create the Google Sheet and paste the script (10 min)

1. Sign in to the Google account that will **own** the system (use a dedicated account, e.g. `erp.disciples@gmail.com`, with 2‑Step Verification ON). This account becomes the first **Super Admin** login.
2. Go to <https://sheets.google.com> → **Blank spreadsheet** → name it **`HTD ERP`**. This is the only spreadsheet you will ever need — all tabs are created automatically.
3. In the sheet: **Extensions → Apps Script**. Delete the sample `myFunction`.
4. Open `google-apps-script/AllInOne_BoundWorkbook.gs` from the project, copy **everything**, paste into `Code.gs`, press **Ctrl+S**.
5. Left bar → **Project Settings (gear)** → tick **Show “appsscript.json” manifest file in editor**. Go back to **Editor**, open `appsscript.json`, replace its whole content with the project's `google-apps-script/appsscript.json`, **Save**. (It adds the e‑mail permission.)
6. **Set the first Super Admin password (do this BEFORE step 7):** Project Settings → **Script Properties → Add script property**
   - `INITIAL_ADMIN_PASSWORD` = a strong password (8+ chars, letters **and** numbers)
   - *(optional)* `INITIAL_ADMIN_EMAIL` = the login e‑mail (defaults to the Google account that owns the script)
7. Editor toolbar: choose function **`setupEnvironment`** → **Run**. Click **Review permissions → your account → Advanced → Go to … (unsafe) → Allow** (it is your own script).
   It creates every tab, 7 dashboards + their courses, college/stream/domain lists, the form definition, the Drive folder, and **one** Super Admin (EMP‑001). **No demo data, no placeholder staff.** The password property is deleted after use. Safe to re‑run any time.
8. Run **`authorizeMail`** once (allows sending e‑mail; a test mail arrives in your inbox).
9. Open the **Settings** tab in the sheet and fill:

| Key | Value |
|---|---|
| `ERP_URL` | your final site URL, e.g. `https://erp.yourdomain.com/#/login` |
| `DEFAULT_COUNSELLOR_EMAIL` | fallback inbox if a course has no counsellor |
| `MAIL_SENDER_NAME` / `MAIL_REPLY_TO` | sender name / reply address |
| `SLOT_START`, `SLOT_END`, `SLOT_LUNCH_START`, `SLOT_LUNCH_END`, `SLOT_MINUTES`, `SLOT_CAPACITY`, `SLOT_DAYS` | counselling slots (default 10:00–16:00, lunch 13:00–14:00, 30 min, 2 students/slot, 7 days) |
| `PUBLIC_REG_PER_MIN` | max anonymous student registrations per minute (default 60) |

## 2. Google Drive folder

Created automatically by `setupEnvironment` as **`HTD_ERP`** in the owner's Drive (sub‑folders per candidate are created on first upload). Photos are stored there and the **link is written to the Candidates sheet** (`PhotoURL`).
- Find it: Drive → *HTD_ERP*. Keep it **private** (files are created with no public sharing). Only share it with the owner/Super Admin account.
- To use your own folder instead: create it, copy the ID from its URL (`…/folders/<ID>`), add Script Property `GOOGLE_DRIVE_FOLDER_ID = <ID>`, re‑run `setupEnvironment`.

## 3. Deploy the script as a Web App

1. Apps Script → **Deploy → New deployment → ⚙ Select type → Web app**
2. Description `v1` · **Execute as: Me** · **Who has access: Anyone** (the app itself enforces login + roles; Google just can't ask students to sign in).
3. **Deploy** → authorise again if asked → copy the **Web app URL** (ends with `/exec`).
4. **After every script change (including this update):** *Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy* (the URL stays the same).

Quick check: open the URL in a browser — you should see `{"success":true,"data":{"status":"healthy",…}}` (GET only returns this health check).

## 4. Connect the website

1. Edit `src/config/appConfig.js` → set only **`APPS_SCRIPT_URL: 'https://script.google.com/macros/s/…/exec'`**. Leave `GOOGLE_SHEET_ID` / `GOOGLE_DRIVE_FOLDER_ID` as the placeholders (the website never needs them — don't publish them).
2. Test locally: `npm install` → `npm run dev`. Once the URL is set the **demo mode is disabled**; the login page says *Connected to Google Sheets*.
3. Log in with the Super Admin e‑mail and the password from step 1.6. Use the **key icon (Password)** in the top bar to change your own password at any time; the Super Admin can also reset anyone's password in *Employees*. Every change sends a security e‑mail to that person (the password itself is never e‑mailed).

## 5. Publish on GitHub Pages — Deploy from a branch

1. Create an empty GitHub repository (private or public). In the project folder:
   ```powershell
   git init
   git add .
   git commit -m "Disciples ERP"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
2. Publish the built site to the `gh-pages` branch (repeat for every update):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/publish-gh-pages.ps1 -Domain erp.yourdomain.com
   ```
   (leave out `-Domain` if you only use `https://<you>.github.io/<repo>/`)
3. GitHub → repo **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch `gh-pages` / `/ (root)` → Save**.
4. Custom domain: *Settings → Pages → Custom domain* = `erp.yourdomain.com` → Save. At your DNS provider add `CNAME  erp  →  <you>.github.io` (apex domain: four `A` records `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`). When the certificate is ready tick **Enforce HTTPS**.
5. Put the final URL into the `ERP_URL` setting (step 1.9).

## 6. Set up your team (real people)

1. Each counsellor/trainee opens the site → **Staff Portal → First‑Time Registration**, chooses the dashboard(s), sets a password (8+ chars, letters + numbers). Status = *Pending*.
2. Super Admin → **Employees** → *Approve Login* (choose tabs or *Role Default*). Create the **second Super Admin** here too (role *Super Admin*).
3. Super Admin → **Programs & Dashboards → “Assign counsellor to a whole dashboard”**: pick dashboard + employee → *Assign to all courses*. Fine‑tune single courses with *Edit*. Students then see that real person's name, phone and e‑mail on the form.
4. **L1 & L2 tab**: pick the candidate, the **interviewer** (any counsellor/trainee or admin), the result, remarks and upload the *L1 / L2 confirmation e‑mail screenshot*.
5. **Reports**: funnel counts (candidates, L1 completed, L2 completed, offer letters, payments done) per dashboard, plus CSV downloads for Candidates, L1, L2, Offer letters, Payments and Overall. Aadhaar, PAN and document links are never exported, and each download is written to *Activity Logs*.
6. **Form Builder**: edit labels/fields, import your full college list (CSV), maintain streams and domains.

## 7. Security — what is built in, and what you must do

Built in (verified by 80+ automated checks on the script):
- Passwords are **salted + iterated SHA‑256 hashes**, never stored/returned in clear text; old plain‑text passwords are upgraded on first login.
- **Account lock**: 5 wrong passwords → locked 15 min. Unknown e‑mail and wrong password give the **same** message (no user enumeration).
- Sessions: random 256‑bit token, 6 h sliding expiry, identity & role are re‑read from the sheet on **every** request (a forged role in the request is ignored); “Super Admin only” actions can't be unlocked by tab grants.
- Public sign‑up can **never** create a Super Admin; programs / counsellor assignment / form / settings are admin‑only.
- GET requests cannot run actions (tokens never travel in URLs). Only a health check answers GET.
- Student endpoints: 24 h window, one test attempt, upload size/type limits (checked before decoding), text length clamps, formula‑injection neutralised, duplicate registrations never reveal another person's data, per‑minute registration throttle.
- Files are created private in Drive; the sheet only stores the link.

You must:
- Use a dedicated Google account with **2‑Step Verification**; keep the Sheet/Drive shared with nobody except Super Admins.
- Never share the Apps Script editor access. Don't commit passwords to GitHub.
- Run **`resetForGoLive`** only if you want to wipe test data (see §9).
- Review **Apps Script → Executions** weekly for errors and the *Activity Logs* tab.

## 8. Test plan before the team goes live

**A. Functional (15 min, 2 people)**
1. Student opens the site on a phone: choose Program → Course (Course ID + counsellor auto‑fill, counsellor phone/e‑mail shown) → fill form, take a photo → pick a slot → Submit → take the 30‑question test → score + slot confirmation.
2. Sheet check: new row in *Candidates* (photo link, slot, score), *EmployabilityTests*, Drive photo exists, counsellor e‑mail + student e‑mail received (check Spam once).
3. Counsellor logs in → sees only their candidates; Dashboard card *Today's Counselling Visits* counts them. Super Admin sees all.
4. Second student picks the **same slot** until capacity is reached → the slot greys out for the next one.

**B. Security spot checks**
- Wrong password 5× → “locked” message. Open `…/exec?action=getCandidates` in a browser → only the health message.
- Log in as a counsellor and try to open `#/programs`, `#/form-builder`, `#/employees` → not available.
- Log out, press Back → no data visible.

**C. Many users at once (load test)** — run from any PC with Node 18+:
```powershell
node scripts/load-test.mjs "https://script.google.com/macros/s/XXXX/exec" 30
```
Read‑only by default (safe on live data). Expect `PASS - no failures` and a median latency of a few seconds. For a registration burst use `--register` (creates fake `LOADTEST` students — delete them after, or use `resetForGoLive`).

How it stays up under load: public lists are cached 60 s; writes run one‑at‑a‑time under a lock (30 s wait, then a polite “busy – retry” which the website retries automatically with back‑off); file uploads do **not** hold the lock; registrations are throttled per minute; lookups read one row/column instead of the whole sheet.

**Google limits to remember:** ~30 simultaneous script executions · 6 min per execution · consumer Gmail ≈ **100 e‑mails/day** (Workspace ≈ 1,500) — each completed student sends 2 e‑mails, so ~50 students/day on a free Gmail; use a Workspace account or switch `SEND_STUDENT_EMAIL` to `false` to double that · Sheet 10 M cells (≈ 100k candidates is far beyond the target).

## 9. Clean the test data before the real launch

Start fresh (recommended): create a new Sheet and repeat §1. Or clean the current one:
1. Apps Script → Project Settings → add Script Property `CONFIRM_RESET` = `YES`.
2. Run **`resetForGoLive`**. It deletes all candidates, tests, payments, logs, bank rows and **every employee except EMP‑001**, and clears course counsellors. Dashboards, courses, lists and form design stay.
3. Need a new Super Admin password? Set `INITIAL_ADMIN_PASSWORD` (and optionally `INITIAL_ADMIN_EMAIL`), run **`resetSuperAdminAccess`**.
4. Upgrading an old sheet: paste the new script, run `setupEnvironment`, then *Deploy → Manage deployments → New version*.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| Login says “Session expired” | normal after 6 h – sign in again |
| “Account is locked” | wait 15 minutes — the lock expires by itself |
| Form shows no courses | open the Web App URL; if no health JSON → redeploy as *Anyone* and update `APPS_SCRIPT_URL` |
| Counsellor shows “Will be assigned by admin” | assign one in Programs & Dashboards (§6.3) |
| No e‑mails | run `authorizeMail`; check `SEND_*_EMAIL`; daily quota; Spam folder |
| Changes to the script have no effect | *Manage deployments → Edit → New version* |
| “The system is busy” | many writes at once; the site retries by itself. If it keeps happening, spread registrations over time or check *Apps Script → Executions* for slow runs |

Version 2 (Node backend + RAG): the front‑end talks to one `callApi(action, payload)` layer, so only that file needs re‑pointing.
