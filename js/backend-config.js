/**
 * CrazyCoding Study Hub - Backend & Auth Configuration
 * - Database: Private Google Sheets via Google Apps Script Web App ONLY
 * - Authentication: Apps Script PBKDF2 Email/Password + Google Identity Services OAuth (NO Firebase)
 */
window.CC_BACKEND_CONFIG = {
  appsScriptUrl: '',
  googleClientId: '',
  isSheetsConfigured() {
    return Boolean(this.appsScriptUrl && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(this.appsScriptUrl.trim()));
  },
  isGoogleSignInConfigured() {
    return Boolean(this.googleClientId && this.googleClientId.trim().endsWith('.apps.googleusercontent.com'));
  }
};
