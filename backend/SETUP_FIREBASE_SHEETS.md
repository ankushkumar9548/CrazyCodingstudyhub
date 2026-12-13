# CrazyCoding Study Hub — Complete Live Integration Setup & E2E Test Guide

## Strict Architecture
- **Database:** Private Google Spreadsheet ONLY (`backend/Code.gs` — 12 tabs).
- **Authentication:** Firebase Authentication ONLY (Email/Password + Google Sign-In).
- **File Storage:** Private Google Drive folders ONLY (Payment Proofs + Paid PDFs, max 25 MB per PDF).

---

## Step 1: Private Google Drive Folders
1. Create two **Restricted / Private** folders in Google Drive (do NOT enable "Anyone with the link"):
   - **Folder A (`Payment Proofs`):** Stores uploaded student payment screenshots. Copy its folder ID (`PAYMENT_PROOFS_FOLDER_ID`).
   - **Folder B (`Paid PDF Storage`):** Upload your 11 paid PDF files (each `<= 25 MB`). Copy each file's private Drive File ID for Step 3.

## Step 2: Private Google Spreadsheet & Apps Script Backend
1. Create a **Restricted / Private** Google Spreadsheet and copy its `SPREADSHEET_ID` from the URL.
2. Open **Extensions → Apps Script** and paste `backend/Code.gs`.
3. In **Project Settings → Script properties**, set:
   - `SPREADSHEET_ID`
   - `FIREBASE_WEB_API_KEY`
   - `ADMIN_EMAILS` (comma-separated verified admin emails)
   - `ADMIN_UIDS` (comma-separated admin Firebase UIDs)
   - `PAYMENT_PROOFS_FOLDER_ID` (Folder A ID)
4. In the Apps Script editor, run `seedPaidNotesCatalogRows()` once (after approval) to initialize all 12 tabs (`Students`, `Payments`, `PaidUsers`, `PaidNotesCatalog`, `AdminLogs`, `Subscriptions`, `NotesRequests`, `NotesApprovals`, `DownloadHistory`, `LoginActivity`, `TestResults`, `Feedback`) and seed the 11 `PaidNotesCatalog` rows (`SH0140`..`SH0251`) without overwriting existing data.
5. In `PaidNotesCatalog`, paste each private PDF's `privateDriveFileId` from Folder B and set `isActive` to `TRUE`.
6. Click **Deploy → New deployment → Web app** (`Execute as: Me`, `Who has access: Anyone`) and copy the `/exec` URL.

## Step 3: Firebase Authentication & Frontend Config
1. In [Firebase Console](https://console.firebase.google.com/), enable **Email/Password** and **Google** under **Authentication → Sign-in method**.
2. Add your local/hosting domains under **Authentication → Settings → Authorized domains**.
3. Paste your public Firebase Web App config (`apiKey`, `authDomain`, `projectId`, `appId`) and `appsScriptUrl` into `js/backend-config.js`.

---

## Step 4: Live End-to-End Test Plan (18 Scenarios)
Use **Student Account A**, **Student Account B**, and **Admin Account**:
1. Student registration (`pages/register.html`) → verify `Students` row created.
2. Student login (`pages/login.html` Email & Google) → verify `LoginActivity` row created.
3. Student profile sync (`pages/profile.html` / `onAuthStateChanged`).
4. Payment submission (`pages/cart.html`) with UTR + screenshot.
5. Private screenshot upload → verify file created in Folder A with `PRIVATE:NONE` and `Payments.status = pending_verification`.
6. Pending payment remains locked on `pages/dashboard.html` and `pages/pdf-viewer.html`.
7. Admin views payment screenshot in `pages/admin.html` (`getPaymentScreenshot`).
8. Admin approves payment → `Payments.status = verified`, `PaidUsers` row created, `AdminLogs` updated.
9. Approved Student A views authorized PDF in `pages/pdf-viewer.html` (Blob URL).
10. Approved Student A downloads authorized PDF (`CC_UTILS.downloadNote`).
11. Student B cannot access Student A's purchased PDF (`getAuthorizedPdf` returns `Forbidden`).
12. Rejected payment (with required reason) remains locked.
13. Admin revokes paid access (`revokePaidAccess`) → `PaidUsers.status = revoked`, `AdminLogs` updated.
14. Revoked Student A loses access on next request.
15. Expired grant (`expiresAt` in past) is rejected.
16. Direct Drive URL access is denied (0 paid URLs in frontend JS; Drive files Restricted).
17. Unauthorized admin actions by Student A/B are rejected (`Forbidden`).
18. Free notes continue viewing & downloading normally.
