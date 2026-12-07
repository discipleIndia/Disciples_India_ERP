# HTD Candidate Management ERP & CRM — Version 1

**Platform:** React + Vite + Tailwind CSS + Google Sheets + Google Drive + Google Apps Script  
**Organization Config:** `src/config/appConfig.js`

## 1. Architecture & Project Structure
- `src/config/appConfig.js`: Single configuration file for organization branding, locale, Sheet ID, Drive Folder ID, and Apps Script Web App URL (`NFR-09`).
- `src/services/`: API client (`apiClient.js`), domain services (`candidateService.js`, `assessmentService.js`, `counsellingService.js`, `followUpService.js`, `paymentService.js`, `trainingService.js`, `driveService.js`, `masterService.js`), and in-memory Preview Mode (`previewEngine.js`).
- `src/pages/`: Dashboard, Candidates, CandidateProfile, Enquiries, Assessments, Counselling, FollowUps, Interviews, Offers, Payments, Joining, Training, MasterPages (Banks, Programs, Employees), Reports, Settings, Login.
- `google-apps-script/`: 10 `.gs` files (`Config.gs`, `Code.gs`, `Candidates.gs`, `Assessments.gs`, `Counselling.gs`, `FollowUps.gs`, `Payments.gs`, `Training.gs`, `Drive.gs`, `Reports.gs`) implementing server-side RBAC, formula-injection sanitization (`SEC-07`), script locking, idempotency deduplication, private Drive uploads, and 20-tab Sheets persistence.

## 2. Local Development
```bash
npm install
npm run dev
```
By default, when `APPS_SCRIPT_URL` in `src/config/appConfig.js` is set to `'CONFIGURE_YOUR_APPS_SCRIPT_URL'`, the Login screen defaults to **Preview Mode (Demo Data)** so all 12 lifecycle stages can be tested immediately without touching `localStorage` for candidate records (`SRS 2.5`).

Production build:
```bash
npm run build
```

## 3. Google Sheets, Drive & Apps Script Setup (Single Workbook + Single Script)
All 20 record tables (`Candidates`, `Programs`, `Employees`, `BankPartners`, `Assessments`, `Questions`, `AssessmentAttempts`, `AssessmentAnswers`, `Counselling`, `FollowUps`, `L1Results`, `L2Results`, `Offers`, `Payments`, `Joining`, `Training`, `TrainingMonthlyProgress`, `Documents`, `ActivityLogs`, `Settings`) live inside **one single Google Workbook** (one tab per record type).

1. **Create One Google Workbook:** Create a single Google Sheet (e.g. `HTD ERP Database`).
2. **Attach the Combined Apps Script (1 Copy-Paste):**
   - Inside that Google Sheet, open **Extensions -> Apps Script**.
   - Replace the default `Code.gs` contents with **`google-apps-script/AllInOne_BoundWorkbook.gs`** (which combines all 10 `.gs` files into one script; alternatively you can still add the 10 individual `.gs` files separately).
   - Click **Run -> `setupEnvironment`** (or reload the sheet and click the **HTD ERP -> 1. Initialize All 20 Tabs & Drive Folder** menu). This automatically:
     - Uses the bound Google Workbook (`SpreadsheetApp.getActiveSpreadsheet()`) and creates all **20 tabs** with headers,
     - Creates the private `HTD_ERP` Google Drive folder and subfolders automatically,
     - Seeds default `Settings` and initial Super Admin (`superadmin@disciples.edu` / `Admin@123`).
3. **Deploy Apps Script Web App:**
   - Click **Deploy -> New deployment -> Web app**.
   - Execute as: **Me** (owning account).
   - Who has access: **Only myself** or **Anyone within your Google Workspace organization** (per `SEC-09` / `SEC-10`; or `Anyone` if using public static hosting with app-level auth).
   - Copy the deployed Web App URL (and use **HTD ERP -> 2. Show Workbook & Drive IDs** in the sheet to copy the Sheet & Folder IDs).
4. **Configure Frontend & Publish:**
   - Update `GOOGLE_SHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID`, and `APPS_SCRIPT_URL` in `src/config/appConfig.js`.
   - Run `npm run build` and deploy `dist/` to GitHub Pages (with `HashRouter` + `base: './'` already configured).

## 4. Security & Privacy Notes (`SEC-01` to `SEC-10`)
- No Google OAuth client secrets or service-account keys are stored in frontend code.
- `localStorage` stores only non-sensitive session identity (`employeeId`, `name`, `email`, `role`) and `previewMode` flag—never candidate data.
- Client-side role checks (`AUTH-04`) are UX-only; Apps Script `Code.gs` (`authenticateAndAuthorize_`) validates the caller against the `Employees` sheet and enforces the Section 5 Role & Permission Matrix on every request.
- All Drive uploads (`Drive.gs`) are private (`DriveApp.Access.PRIVATE`) and served back only through authenticated `getDocumentFile` requests.
- Assessment correct answers are stripped (`delete copy.CorrectAnswer`) whenever fetched for candidates (`SEC-06` / `ASM-07`).
- All Sheets writes pass through `sanitizeCell_` (`SEC-07`) to prevent formula injection.

## 5. Acceptance Testing Checklist (SRS Section 11)
- [ ] Register candidate in **Enquiries** -> verify `HTD-YYYY-NNNN` ID, duplicate mobile/email warning, idempotent retry, and Print Enquiry Form.
- [ ] Upload questions manually and via CSV in **Assessments** -> verify row-level CSV error reporting, timed test runner, withheld answers, auto-submit, and manual Short Answer evaluation.
- [ ] Record **Counselling** and **Follow-ups** -> verify Today / Upcoming / Overdue / Completed queues.
- [ ] Record **L1 & L2** interviews, **Offer Letters** (PDF upload), **Payments** (screenshot preview before upload; Finance-only verification), and **Joining**.
- [ ] Track 4-month **Training** -> verify auto-calculated Expected Completion (`+4 months`), monthly progress bar, and explicit Admin/Super Admin **Confirm Completion**.
- [ ] Add dynamic **Programs**, **Bank Partners**, and **Employees**; verify **Dashboard** KPIs/charts and **Reports** CSV export / Print.

## 6. Version 2 Migration Path (SRS Section 13)
Replace `src/services/apiClient.js` transport calls with REST calls to a FastAPI + PostgreSQL backend with JWT authentication and cloud object storage. Because all pages interact exclusively with `src/services/*`, no UI screen rewrites are required.

## 7. GitHub Pages Hosting
See **`docs/GITHUB_PAGES_DEPLOYMENT.md`** for the full step-by-step guide (push to GitHub → Settings → Pages → Source: *GitHub Actions* → custom domain DNS).
The workflow `.github/workflows/deploy-gh-pages.yml` builds and deploys automatically on every push to `main`.

## 8. Testing & UX Update Log (Dec 2026)
**Bugs fixed**
- Training month forms reset on every render, so monthly progress could never be saved (master-data lists are now memoized). Trainer dropdowns were always empty (now list "Employee" role staff).
- Dates were stored in UTC, so between 12:00 AM and 5:30 AM IST records got yesterday's date and "+4 months" training dates were one day early. All dates now use local time.
- Session was primed after the first data request on page refresh; it is now set synchronously.
- New staff sign-ups did not appear in the Employees approval list until a full reload (stale master-data cache).
- Online test timer could double-submit; submit buttons now guard against double clicks, warn about unanswered questions, and warn before leaving mid-test.
- Duplicate records possible by double-clicking quick-update forms on the Candidate Profile.
- Manual evaluation accepted marks above the question's maximum.
- CSV question import failed for files saved from Excel (BOM); headers like "Question Type", letter answers (A/B/C/D) and TRUE/FALSE are now accepted with row-level errors.
- Pasted phone numbers like "+91 98765 43210" were truncated.
- Deleting a question or program had no confirmation.
- CSV export: Excel-friendly UTF-8 and protection against spreadsheet formula injection.

**Security**
- Apps Script now issues a session token at login and derives the user's identity/role from the Employees sheet on every request (previously the browser could claim any role). Super-Admin-only actions can no longer be unlocked by tab grants. **Re-paste `AllInOne_BoundWorkbook.gs` (or `Code.gs`) and deploy a new version.**
- Default Super Admin credentials are shown on the login page only in Demo mode.

**UI / UX**
- Mobile-friendly student portal header, compact steps, demo-mode notice, "Register Another Student" and "Print Acknowledgement" buttons.
- Grouped, sticky sidebar; mobile top bar shows the page name; search inside the mobile menu; dismissible access notice; page titles in the browser tab; scroll-to-top on navigation; skip-to-content link.
- Login form appears first on phones; collapsible candidate filters on phones.
- Pages refresh in place after saving (no full-page loading flash).
- Keyboard focus rings, no iOS zoom on form fields, reduced-motion support, friendly error screen instead of a blank page, rupee formatting (₹25,000).


## Quick setup
See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for the step-by-step guide (one Google Sheet, one Drive folder, one Apps Script, GitHub Pages deploy from branch).
