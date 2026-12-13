/**
 * CrazyCoding Study Hub - Google Sheets + Apps Script Authentication
 * Supports:
 * - Email & Password (PBKDF2-HMAC-SHA256 verified on Apps Script backend)
 * - Google Sign-In via Google Identity Services OAuth (verified server-side, NO Firebase)
 * - Signed, expiring, revocable server-side session tokens
 */
window.CC_AUTH = (function () {
  const TOKEN_KEY = 'cc_sheets_session_token_v1';

  function getSessionToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  function setSessionToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* ignore */ }
  }

  function applyAuthenticatedStudent(data) {
    if (!data) return;
    if (data.sessionToken) setSessionToken(data.sessionToken);
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = true;
    if (data.student) {
      state.user.uid = data.student.uid;
      state.user.name = data.student.name || state.user.name;
      state.user.email = data.student.email || state.user.email;
      state.user.phone = data.student.phone || state.user.phone;
      state.user.degree = data.student.degree || state.user.degree;
      state.user.branch = data.student.branch || state.user.branch;
      state.user.semester = data.student.semester || state.user.semester;
      state.user.university = data.student.university || state.user.university;
      state.user.isPremium = Boolean(data.student.isPremium);
      state.user.premiumPlan = data.student.premiumPlan || '';
    }
    CC_UTILS.saveState(state);
  }

  async function refreshStudentState() {
    const token = getSessionToken();
    if (!token || !window.CC_BACKEND_CONFIG?.isSheetsConfigured() || !window.CC_SHEETS_API) {
      return null;
    }
    try {
      const remote = await window.CC_SHEETS_API.getStudentState();
      if (!remote || !remote.ok) {
        if (remote && /unauthorized/i.test(String(remote.error || ''))) {
          setSessionToken('');
          const s = CC_UTILS.getState();
          s.user.isLoggedIn = false;
          delete s.user.uid;
          CC_UTILS.saveState(s);
        }
        return null;
      }
      const s = CC_UTILS.getState();
      if (remote.data.student) {
        s.user.isLoggedIn = true;
        s.user.uid = remote.data.student.uid;
        s.user.name = remote.data.student.name || s.user.name;
        s.user.email = remote.data.student.email || s.user.email;
        s.user.isPremium = Boolean(remote.data.student.isPremium);
        s.user.premiumPlan = remote.data.student.premiumPlan || '';
      }
      if (Array.isArray(remote.data.unlockedNoteIds)) {
        s.unlockedNoteIds = Array.from(new Set(remote.data.unlockedNoteIds));
      }
      if (Array.isArray(remote.data.myPayments)) {
        s.myPayments = remote.data.myPayments;
      }
      CC_UTILS.saveState(s);
      return remote.data;
    } catch {
      return null;
    }
  }

  async function signInWithEmail(email, password) {
    const res = await window.CC_SHEETS_API.callPublic('loginStudent', {
      email,
      password,
      userAgent: navigator.userAgent
    });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Sign-in failed.');
    applyAuthenticatedStudent(res.data);
    await refreshStudentState();
    return res.data;
  }

  async function registerWithEmail({ name, email, password, degree }) {
    const res = await window.CC_SHEETS_API.callPublic('registerStudent', {
      name,
      email,
      password,
      degree,
      userAgent: navigator.userAgent
    });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Registration failed.');
    applyAuthenticatedStudent(res.data);
    return res.data;
  }

  async function signInWithGoogleCredential(credential) {
    const res = await window.CC_SHEETS_API.callPublic('googleSignIn', {
      credential,
      userAgent: navigator.userAgent
    });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Google Sign-In failed.');
    applyAuthenticatedStudent(res.data);
    await refreshStudentState();
    return res.data;
  }

  function initGoogleButton(containerId, onSuccess, onError) {
    const cfg = window.CC_BACKEND_CONFIG;
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!cfg || !cfg.isGoogleSignInConfigured() || !window.google?.accounts?.id) {
      container.innerHTML = `<button type="button" class="btn btn-light border w-100 py-2 fw-bold d-flex align-items-center justify-content-center gap-2 text-dark shadow-sm" id="${containerId}FallbackBtn"><i class="bi bi-google text-danger"></i> Continue with Google</button>`;
      document.getElementById(`${containerId}FallbackBtn`)?.addEventListener('click', () => {
        const msg = !cfg?.isGoogleSignInConfigured()
          ? 'Google Sign-In not configured: Add googleClientId in js/backend-config.js.'
          : 'Google Identity Services SDK failed to load.';
        if (onError) onError(new Error(msg));
      });
      return;
    }

    window.google.accounts.id.initialize({
      client_id: cfg.googleClientId.trim(),
      callback: async (response) => {
        try {
          const data = await signInWithGoogleCredential(response.credential);
          if (onSuccess) onSuccess(data);
        } catch (err) {
          if (onError) onError(err);
        }
      }
    });
    window.google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      width: container.offsetWidth || 360,
      text: 'continue_with'
    });
  }

  async function requestPasswordReset(email) {
    const res = await window.CC_SHEETS_API.callPublic('requestPasswordReset', { email });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Could not send reset code.');
    return res.data;
  }

  async function confirmPasswordReset(email, code, newPassword) {
    const res = await window.CC_SHEETS_API.callPublic('confirmPasswordReset', { email, code, newPassword });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Could not reset password.');
    return res.data;
  }

  async function signOut() {
    if (getSessionToken() && window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
      await window.CC_SHEETS_API.callBackend('logoutSession', {}).catch(() => {});
    }
    setSessionToken('');
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = false;
    state.unlockedNoteIds = [];
    state.myPayments = [];
    delete state.user.uid;
    CC_UTILS.saveState(state);
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshStudentState();
  });

  return {
    getSessionToken,
    refreshStudentState,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogleCredential,
    initGoogleButton,
    requestPasswordReset,
    confirmPasswordReset,
    signOut
  };
})();
