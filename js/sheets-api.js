/**
 * CrazyCoding Study Hub - Google Sheets Database API Client
 * All application persistence goes exclusively to the private Google Spreadsheet
 * through the authenticated Google Apps Script backend (Code.gs).
 */
window.CC_SHEETS_API = (function () {
  async function callBackend(action, payload = {}) {
    const cfg = window.CC_BACKEND_CONFIG;
    if (!cfg || !cfg.isSheetsConfigured()) {
      return { ok: false, unconfigured: true, error: 'Google Apps Script URL not configured in js/backend-config.js' };
    }
    if (!window.CC_FIREBASE_AUTH || typeof window.CC_FIREBASE_AUTH.getIdToken !== 'function') {
      return { ok: false, unconfigured: true, error: 'Firebase Auth module not loaded' };
    }

    const idToken = await window.CC_FIREBASE_AUTH.getIdToken();
    if (!idToken) {
      return { ok: false, unauthenticated: true, error: 'User is not signed in with Firebase Auth' };
    }

    const res = await fetch(cfg.appsScriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, idToken, payload })
    });
    if (!res.ok) {
      throw new Error(`Apps Script HTTP ${res.status}`);
    }
    return await res.json();
  }

  return {
    callBackend,
    getStudentState: () => callBackend('getStudentState', {}),
    syncStudentProfile: (profile) => callBackend('syncStudentProfile', profile),
    recordLoginActivity: (info) => callBackend('recordLoginActivity', info),
    recordPayment: (payment) => callBackend('recordPayment', payment),
    recordSubscription: (sub) => callBackend('recordSubscription', sub),
    recordDownload: (dl) => callBackend('recordDownload', dl),
    submitNoteRequest: (req) => callBackend('submitNoteRequest', req),
    recordTestResult: (result) => callBackend('recordTestResult', result),
    submitFeedback: (fb) => callBackend('submitFeedback', fb),
    approveNoteRequest: (data) => callBackend('approveNoteRequest', data),
    verifyPayment: (data) => callBackend('verifyPayment', data),
    getAdminLogs: () => callBackend('getAdminLogs', {}),
    listAllRequests: () => callBackend('listAllRequests', {}),
    listAllPayments: () => callBackend('listAllPayments', {})
  };
})();
