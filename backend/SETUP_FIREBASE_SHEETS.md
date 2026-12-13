# CrazyCoding Study Hub — Firebase Auth + Private Google Sheets Backend Setup

## Architecture Rules
- **Database:** Private Google Spreadsheet ONLY (accessed exclusively via `backend/Code.gs` Google Apps Script).
- **Authentication:** Firebase Authentication ONLY (Email/Password, Google Sign-In, Mobile Phone OTP).
- **No other databases** (no Firestore, no Realtime Database, no Supabase, no SQL/NoSQL).

---

## Step 1: Create the Private Google Spreadsheet
1. Create a new Google Sheet in Google Drive (keep sharing **Restricted / Private** — do NOT make it public).
2. Copy the Spreadsheet ID from its URL:
   `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`
3. Open **Extensions → Apps Script** inside that sheet (or create a standalone Apps Script project).
4. Paste the entire contents of `backend/Code.gs` into `Code.gs` and save.

## Step 2: Configure Script Properties & Deploy Web App
1. In Apps Script, open **Project Settings → Script properties** and add:
   - `SPREADSHEET_ID` = `<your-private-spreadsheet-id>`
   - `FIREBASE_WEB_API_KEY` = `<your-firebase-web-api-key>`
   - `ADMIN_EMAILS` = `ankush@crazycoding.in` (comma-separated admin emails)
2. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me` (so the script reads/writes your private spreadsheet securely)
   - **Who has access:** `Anyone` (protected by mandatory Firebase ID token verification inside `doPost`)
3. Copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## Step 3: Enable Firebase Authentication (Auth ONLY)
1. Open [Firebase Console](https://console.firebase.google.com/) and create/select your project.
2. Go to **Authentication → Sign-in method** and enable:
   - **Email/Password**
   - **Google**
   - **Phone** (Mobile OTP)
3. Under **Authentication → Settings → Authorized domains**, add your domain (e.g. `localhost`, `127.0.0.1`, and your production domain).
4. Copy your Web App config from **Project Settings → Your apps** into `js/backend-config.js`:
   - `firebase.apiKey`, `authDomain`, `projectId`, `appId`
   - `appsScriptUrl` (from Step 2)
