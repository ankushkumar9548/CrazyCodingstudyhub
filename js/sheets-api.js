/**
 * CrazyCoding Study Hub - Google Sheets Database API Client
 * All application persistence goes exclusively to the private Google Spreadsheet
 * through the authenticated Google Apps Script backend (Code.gs).
 */
window.CC_SHEETS_API = (function () {
  async function postToAppsScript(bodyObj) {
    const cfg = window.CC_BACKEND_CONFIG;
    if (!cfg || !cfg.isSheetsConfigured()) {
      return { ok: false, unconfigured: true, error: 'Google Apps Script URL not configured in js/backend-config.js' };
    }
    const res = await fetch(cfg.appsScriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj)
    });
    if (!res.ok) {
      throw new Error(`Apps Script HTTP ${res.status}`);
    }
    return await res.json();
  }

  async function callPublic(action, payload = {}) {
    return await postToAppsScript({ action, payload });
  }

  async function callBackend(action, payload = {}) {
    const sessionToken = window.CC_AUTH && typeof window.CC_AUTH.getSessionToken === 'function'
      ? window.CC_AUTH.getSessionToken()
      : '';
    if (!sessionToken) {
      return { ok: false, unauthenticated: true, error: 'Please sign in first.' };
    }
    return await postToAppsScript({ action, sessionToken, payload });
  }

  return {
    callPublic,
    callBackend,
    getStudentState: () => callBackend('getStudentState', {}),
    syncStudentProfile: (profile) => callBackend('syncStudentProfile', profile),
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
    listAllPayments: () => callBackend('listAllPayments', {}),
    getPaymentScreenshot: (paymentId) => callBackend('getPaymentScreenshot', { paymentId }),
    getAuthorizedPdf: (noteId) => callBackend('getAuthorizedPdf', { noteId }),
    grantPaidAccess: (data) => callBackend('grantPaidAccess', data),
    revokePaidAccess: (data) => callBackend('revokePaidAccess', data),
    listPaidAccess: () => callBackend('listPaidAccess', {}),
    verifyBackendHealth: () => callBackend('verifyBackendHealth', {})
  };
})();
