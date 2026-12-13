/**
 * CrazyCoding Study Hub - Firebase Authentication ONLY
 * Supports:
 * - Email & Password (Sign In / Sign Up / Password Reset)
 * - Google Authentication
 * - Mobile Phone OTP Authentication
 * - Firebase ID Token Verification for Google Sheets Apps Script Backend
 *
 * Strictly NO Firestore and NO Firebase Realtime Database.
 */
window.CC_FIREBASE_AUTH = (function () {
  let authInstance = null;
  let recaptchaVerifier = null;
  let confirmationResult = null;

  function init() {
    const cfg = window.CC_BACKEND_CONFIG;
    if (!cfg || !cfg.isFirebaseConfigured() || !window.firebase) {
      return null;
    }
    if (!firebase.apps.length) {
      firebase.initializeApp(cfg.firebase);
    }
    if (!authInstance) {
      authInstance = firebase.auth();
      authInstance.onAuthStateChanged(async (user) => {
        if (!user) return;
        const state = CC_UTILS.getState();
        state.user.isLoggedIn = true;
        state.user.uid = user.uid;
        if (user.displayName) state.user.name = user.displayName;
        if (user.email) state.user.email = user.email;
        if (user.phoneNumber) state.user.phone = user.phoneNumber;
        CC_UTILS.saveState(state);

        if (window.CC_SHEETS_API && cfg.isSheetsConfigured()) {
          try {
            await window.CC_SHEETS_API.syncStudentProfile({
              name: state.user.name,
              email: state.user.email,
              phone: state.user.phone,
              degree: state.user.degree,
              branch: state.user.branch,
              semester: state.user.semester,
              university: state.user.university
            });
            const remote = await window.CC_SHEETS_API.getStudentState();
            if (remote && remote.ok && remote.data) {
              const s = CC_UTILS.getState();
              if (Array.isArray(remote.data.unlockedNoteIds)) {
                s.unlockedNoteIds = Array.from(new Set([...(s.unlockedNoteIds || []), ...remote.data.unlockedNoteIds]));
              }
              if (remote.data.student) {
                s.user.isPremium = Boolean(remote.data.student.isPremium === true || remote.data.student.isPremium === 'TRUE');
                s.user.premiumPlan = remote.data.student.premiumPlan || s.user.premiumPlan;
                s.user.role = remote.data.student.role || 'student';
              }
              CC_UTILS.saveState(s);
            }
          } catch {
            // Keep UI responsive if Sheets backend is temporarily unreachable
          }
        }
      });
    }
    return authInstance;
  }

  function ensureReady() {
    const auth = init();
    if (!auth) {
      throw new Error('Firebase Auth is not configured yet. Add your Firebase Web config in js/backend-config.js.');
    }
    return auth;
  }

  async function getIdToken(forceRefresh = false) {
    const auth = init();
    if (!auth || !auth.currentUser) return null;
    return await auth.currentUser.getIdToken(forceRefresh);
  }

  async function signInWithEmail(email, password) {
    const auth = ensureReady();
    const cred = await auth.signInWithEmailAndPassword(email, password);
    if (window.CC_SHEETS_API) {
      window.CC_SHEETS_API.recordLoginActivity({ provider: 'email', userAgent: navigator.userAgent }).catch(() => {});
    }
    return cred.user;
  }

  async function registerWithEmail({ name, email, password, degree }) {
    const auth = ensureReady();
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    if (name && cred.user) {
      await cred.user.updateProfile({ displayName: name });
    }
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = true;
    state.user.name = name || 'Student';
    state.user.email = email;
    if (degree) state.user.degree = degree;
    CC_UTILS.saveState(state);

    if (window.CC_SHEETS_API) {
      await window.CC_SHEETS_API.syncStudentProfile({ name, email, degree }).catch(() => {});
      await window.CC_SHEETS_API.recordLoginActivity({ provider: 'email_register', userAgent: navigator.userAgent }).catch(() => {});
    }
    return cred.user;
  }

  async function signInWithGoogle() {
    const auth = ensureReady();
    const provider = new firebase.auth.GoogleAuthProvider();
    const cred = await auth.signInWithPopup(provider);
    if (window.CC_SHEETS_API) {
      window.CC_SHEETS_API.recordLoginActivity({ provider: 'google', userAgent: navigator.userAgent }).catch(() => {});
    }
    return cred.user;
  }

  async function sendPhoneOtp(phoneNumber, recaptchaContainerId) {
    const auth = ensureReady();
    if (!recaptchaVerifier) {
      recaptchaVerifier = new firebase.auth.RecaptchaVerifier(recaptchaContainerId, { size: 'invisible' });
    }
    confirmationResult = await auth.signInWithPhoneNumber(phoneNumber, recaptchaVerifier);
    return true;
  }

  async function verifyPhoneOtp(otpCode) {
    if (!confirmationResult) {
      throw new Error('Please request an OTP first.');
    }
    const cred = await confirmationResult.confirm(otpCode);
    if (window.CC_SHEETS_API) {
      window.CC_SHEETS_API.recordLoginActivity({ provider: 'phone_otp', userAgent: navigator.userAgent }).catch(() => {});
    }
    return cred.user;
  }

  async function sendPasswordReset(email) {
    const auth = ensureReady();
    await auth.sendPasswordResetEmail(email);
    return true;
  }

  async function signOut() {
    const auth = init();
    if (auth) await auth.signOut();
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = false;
    delete state.user.uid;
    CC_UTILS.saveState(state);
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    init,
    getIdToken,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    sendPhoneOtp,
    verifyPhoneOtp,
    sendPasswordReset,
    signOut
  };
})();
