# One Google Sheet per dashboard — setup guide

Why: a small sheet per program loads and saves much faster than one big sheet. No data is lost: master data
(Employees, Programs, Dashboards, lists, Settings, question banks) stays in your **main workbook**; every
dashboard's **candidates, tests, follow-ups, payments, documents, logs…** go into **that dashboard's own sheet**.
"ALL dashboards" combines them automatically. A dashboard with no sheet configured keeps using the main workbook.

## 1. Deploy the new script (once)
1. Open your main Google Sheet → **Extensions → Apps Script**.
2. Replace the code with the full contents of `google-apps-script/AllInOne_BoundWorkbook.gs` → **Save**.
3. Select **`setupEnvironment`** → **Run** (adds the new `SLOT_TIMES` setting and updates tabs; safe to repeat).
4. **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy** (the Web App URL stays the same).

## 2. Create the dashboard sheets — choose ONE way
**A. Automatic (recommended).** In the Google Sheet reload the page; menu **HTD ERP → 3. Set up dashboard sheets**
(or run `setupDashboardBooks` in the editor). It creates a sheet **"HTD ERP - <dashboard name>"** for every dashboard
(7 sheets), adds all tabs/headers and saves each ID in the **Settings** tab as `SHEET_ID_<code>`.

**B. Manual (your own sheets).**
1. Create one empty Google Sheet per dashboard (same Google account that owns the script).
2. Copy its ID (the long text between `/d/` and `/edit` in the URL; the full URL also works).
3. Main workbook → **Settings** tab → add a row per dashboard: Key `SHEET_ID_BFSI-01`, Value = the ID. Codes:
   `BFSI-01` Banking & Finance Jobs · `APTM-02` Internship & Placements · `ITTM-03` IT Training ·
   `AFTT-04` Accounts and Taxation Training · `OEPS-05` Overseas and Online Education ·
   `CEA-06` Competitive Exam Coaching · `EES-07` Employability and English Skill.
4. Run **HTD ERP → 3. Set up dashboard sheets** — it adds the tabs/headers to the sheets you named.

Map **all** dashboards (do not leave some unmapped) so "ALL dashboards" does not show a record twice.

## 3. Move the data you already have (Banking & Finance testing data)
Run **HTD ERP → 4. Copy existing data into dashboard sheets**. It *copies* rows from the main workbook into each
dashboard's sheet (candidates by their dashboard; tests, payments, documents… by their candidate). Nothing is deleted
and running it twice does not duplicate. Check the numbers, then the ERP reads from the new sheets.

## 4. Check
Open the ERP → pick **Banking and Finance Jobs** in the dashboard selector → only its candidates show. Register a
test student for another program → the row appears in **that** program's sheet only.

## Other changes in this release
* **Dashboard names** now: Accounts and Taxation Training · Competitive Exam Coaching · Employability and English Skill ·
  Overseas and Online Education (the Dashboards tab is renamed automatically on first load).
* **Counselling slots** (Settings → `SLOT_TIMES`, 24h `start-end`, comma separated): 10–11, 11–12, 12–1, *1–2 lunch
  break (shown, not bookable)*, 2–3, 3–4, 4–5, 6–7, 7–8. Sundays closed.
* **E-mails** carry the Disciples logo, the program counsellor's name / mobile / e-mail and the school address
  (Settings `MAIL_LOGO_URL`, `MAIL_ADDRESS` can override). Counsellor mobile = the **Phone** in Employees.
* **Speed:** saves no longer re-scan whole sheets (ID counters, single-record lookups, per-request caching).

## Domain `enquiry.disciplesindia.com`
1. DNS (done): `CNAME  enquiry  →  discipleindia.github.io`, TTL 300.
2. Publish: `powershell -ExecutionPolicy Bypass -File scripts/publish-gh-pages.ps1` (default domain is now `enquiry.disciplesindia.com`).
3. GitHub repo → **Settings → Pages** → Source *Deploy from a branch* → `gh-pages` / root → **Custom domain** = `enquiry.disciplesindia.com` → Save → wait for the certificate → tick **Enforce HTTPS**.
4. Main workbook **Settings** tab: set `ERP_URL` to `https://enquiry.disciplesindia.com/#/login`.
