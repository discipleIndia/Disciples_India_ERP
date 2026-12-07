# Step-by-Step Guide: Configuring Google Drive, Google Sheets & Google Apps Script

This guide walks you through connecting **one Google Workbook** (all 20 tabs) and **one private Google Drive root folder** (`HTD_ERP`) for storing candidate photos, payment screenshots, offer letters, and PDFs.

---

## Part 1: Configure Google Drive (5 Minutes)

### Option A — Automatic Setup (Recommended)
You do **not** have to create subfolders manually. When you run `setupEnvironment()` in Part 2, Apps Script automatically creates a private root folder named **`HTD_ERP`** in your Google Drive with this structure:
```text
HTD_ERP/
├── Candidates/
│   └── HTD-2026-0001/
│       ├── Photos/          (Candidate Photo uploads)
│       ├── Enquiry/         (Enquiry forms & ID proofs)
│       ├── Assessments/     (L1/L2 sheets)
│       ├── Offer_Letter/    (Offer PDFs)
│       ├── Payments/        (Payment screenshots)
│       ├── Joining/         (Joining docs)
│       └── Training/        (Training certificates/docs)
├── Assessment_Question_Banks/
├── Programs/
├── Reports/
└── System_Documents/
```

### Option B — Use an Existing Google Drive Folder
1. Open [Google Drive](https://drive.google.com) under your organization's Google account.
2. Click **+ New -> New folder**, name it **`HTD_ERP`**, and keep sharing set to **Restricted** (do **not** set "Anyone with the link" — files must stay private per `SEC-04`).
3. Open the `HTD_ERP` folder and copy its **Folder ID** from the browser URL:
   `https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz`
   Here, `1AbCdEfGhIjKlMnOpQrStUvWxYz` is your **`GOOGLE_DRIVE_FOLDER_ID`**.

---

## Part 2: Configure One Google Workbook & Apps Script (Single-File Setup)

1. **Create One Google Workbook:**
   - Open [Google Sheets](https://sheets.google.com) and create **one** new blank spreadsheet (name it `HTD ERP Database`).
   - Copy its **Sheet ID** from the URL:
     `https://docs.google.com/spreadsheets/d/1XyZ...999/edit`
     The part between `/d/` and `/edit` is your **`GOOGLE_SHEET_ID`**.

2. **Open Apps Script inside that Workbook:**
   - In your Google Sheet toolbar, click **Extensions -> Apps Script**.
   - In the Apps Script Editor (`Code.gs`), delete any default `myFunction()` code.
   - Open `google-apps-script/AllInOne_BoundWorkbook.gs` from this repository, copy its entire contents, and paste it into `Code.gs`.
   - Click the **Save** icon (or `Ctrl + S`).

3. **(Optional if using an existing Drive folder) Set Script Properties:**
   - In Apps Script Editor, click the **Gear icon (Project Settings)** on the left -> scroll to **Script Properties -> Add script property**:
     - Property: `GOOGLE_DRIVE_FOLDER_ID` -> Value: `<your HTD_ERP folder ID>`
     - *(Optional)* Property: `GOOGLE_SHEET_ID` -> Value: `<your spreadsheet ID>` *(already auto-detected from the bound workbook if omitted)*

4. **Initialize All 20 Tabs & Authorize Google Drive + Sheets:**
   - In the Apps Script Editor top dropdown, select **`setupEnvironment`** and click **Run**.
   - Google will show **"Authorization required" -> Review permissions -> Choose your Google account -> Advanced -> Go to ... (unsafe) -> Allow** (this grants the script permission to create/read/write tabs in your Spreadsheet and private files in your Drive).
   - Once finished, check your Google Sheet: all **20 tabs** are created, `Settings` is populated, and an initial Super Admin (`superadmin@disciples.edu` / `Admin@123`) is added to the `Employees` tab!
   - *(Optional check)* Select **`testDriveSetup`** in the dropdown and click **Run**, then check **Execution log** to see your `HTD_ERP` Drive Folder ID & URL.
   - Also reload your Google Sheet tab to see the new **`HTD ERP`** menu in the toolbar (`HTD ERP -> 2. Show Workbook & Drive IDs`).

---

## Part 3: Deploy the Apps Script Web App

1. In the Apps Script Editor, click **Deploy -> New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure:
   - **Description:** `HTD ERP API v1`
   - **Execute as:** **`Me`** (your owning Google account so Drive & Sheets writes run under the owner account)
   - **Who has access:**
     - Choose **`Anyone within <your organization>`** if all staff sign into Google Workspace, **OR**
     - Choose **`Anyone`** if hosted on GitHub Pages for external/non-Workspace staff (app-level email/password + `Employees` sheet RBAC still protects every request).
4. Click **Deploy** and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> **Important:** Whenever you edit Apps Script code later, click **Deploy -> Manage deployments -> Edit (pencil icon) -> Version: New version -> Deploy** so the live URL serves your changes.

---

## Part 4: Connect the React Frontend (`src/config/appConfig.js`)

Open `src/config/appConfig.js` and replace the 3 placeholders with your real values:
```js
GOOGLE_SHEET_ID: 'YOUR_SPREADSHEET_ID',
GOOGLE_DRIVE_FOLDER_ID: 'YOUR_HTD_ERP_DRIVE_FOLDER_ID',
APPS_SCRIPT_URL: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
```

Then rebuild:
```bash
npm run build
```

---

## Part 5: Test Live Photo / PDF / Document Upload

1. Open the app, toggle **Live** mode on the Login page, and sign in as Super Admin (`superadmin@disciples.edu` / `Admin@123` — change this password in `Employees` after first login!).
2. Register or open a candidate profile (e.g., `HTD-2026-0001`).
3. Go to **Documents** tab (or **Offer Letters** / **Payments** / **L1 & L2**):
   - Select category **`Candidate Photo`** (or `Offer Letter`, `Payments`, `Enquiry`, etc.) and upload a `.jpg`, `.png`, `.webp`, or `.pdf` file (up to 5 MB by default, configurable in `Settings` tab).
4. Verify:
   - A new row appears in the **`Documents`** tab of your Google Sheet with `DriveFileID`, `MimeType`, `SizeKB`, `UploadedBy`, and `UploadedAt`.
   - The file appears privately inside **`Google Drive -> HTD_ERP -> Candidates -> <CandidateID> -> <Category>/`**.
   - Clicking **View Private File** in the web app fetches the file securely via Apps Script without exposing any public Drive sharing link.
