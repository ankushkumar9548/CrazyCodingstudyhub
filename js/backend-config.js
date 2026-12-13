/**
 * CrazyCoding Study Hub - Backend & Auth Configuration
 * - Authentication: Firebase Authentication ONLY (Email/Password, Google, Phone OTP)
 * - Database: Private Google Sheets via Google Apps Script Web App ONLY
 */
window.CC_BACKEND_CONFIG = {
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },
  appsScriptUrl: '',
  isFirebaseConfigured() {
    const f = this.firebase;
    return Boolean(f && f.apiKey && f.authDomain && f.projectId && f.appId);
  },
  isSheetsConfigured() {
    return Boolean(this.appsScriptUrl && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(this.appsScriptUrl.trim()));
  }
};
