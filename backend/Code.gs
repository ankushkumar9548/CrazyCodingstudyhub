/**
 * CrazyCoding Study Hub - Secure Google Apps Script Backend
 * DATABASE: Private Google Spreadsheet ONLY (No Firebase, Firestore, RTDB, Supabase, SQL, or MongoDB)
 * AUTHENTICATION:
 *   - Email/Password with PBKDF2-HMAC-SHA256 (unique salt, 10,000 iterations)
 *   - Google Sign-In via Google Identity Services OAuth ID token verification
 *   - Signed, expiring, revocable HMAC-SHA256 server-side sessions
 *
 * Required Script Properties (Project Settings -> Script properties):
 *   - SPREADSHEET_ID            : Private Google Spreadsheet ID
 *   - SESSION_SECRET            : High-entropy secret for HMAC-SHA256 session tokens
 *   - GOOGLE_CLIENT_ID          : Google Identity Services OAuth Client ID (for Google Sign-In)
 *   - ADMIN_EMAILS              : Comma-separated verified admin emails
 *   - ADMIN_UIDS                : Comma-separated admin UIDs
 *   - PAYMENT_PROOFS_FOLDER_ID  : Private Google Drive folder ID for payment screenshots
 */

const SHEET_SCHEMAS = {
  Students: ['uid', 'email', 'phone', 'name', 'degree', 'branch', 'semester', 'university', 'role', 'authProvider', 'salt', 'passwordHash', 'hashIterations', 'isPremium', 'premiumPlan', 'createdAt', 'updatedAt'],
  Sessions: ['sessionId', 'uid', 'email', 'issuedAt', 'expiresAt', 'status', 'userAgent'],
  PasswordResets: ['resetId', 'uid', 'email', 'codeHash', 'expiresAt', 'used', 'createdAt'],
  Payments: ['paymentId', 'uid', 'studentName', 'email', 'noteId', 'noteTitle', 'amount', 'utr', 'type', 'screenshotFileId', 'screenshotFileName', 'screenshotMimeType', 'screenshotSizeBytes', 'status', 'verifiedByUid', 'verifiedBy', 'verifiedAt', 'rejectionReason', 'createdAt'],
  Subscriptions: ['subscriptionId', 'uid', 'email', 'planId', 'amount', 'utr', 'status', 'startedAt', 'expiresAt'],
  PaidUsers: ['uid', 'email', 'noteId', 'noteTitle', 'amount', 'paymentId', 'status', 'expiresAt', 'grantedByUid', 'revokedAt', 'revokedByUid', 'unlockedAt'],
  PaidNotesCatalog: ['noteId', 'title', 'price', 'privateDriveFileId', 'isActive', 'updatedAt'],
  NotesRequests: ['requestId', 'uid', 'authorName', 'email', 'requestType', 'title', 'subject', 'driveUrl', 'description', 'status', 'createdAt'],
  NotesApprovals: ['approvalId', 'requestId', 'adminUid', 'adminEmail', 'decision', 'remarks', 'decidedAt'],
  DownloadHistory: ['downloadId', 'uid', 'email', 'noteId', 'noteTitle', 'accessType', 'downloadedAt'],
  LoginActivity: ['loginId', 'uid', 'email', 'phone', 'provider', 'userAgent', 'loggedInAt'],
  TestResults: ['resultId', 'uid', 'email', 'testId', 'testTitle', 'score', 'totalQuestions', 'accuracyPct', 'takenAt'],
  Feedback: ['feedbackId', 'uid', 'email', 'name', 'rating', 'category', 'message', 'createdAt'],
  AdminLogs: ['logId', 'adminUid', 'adminEmail', 'action', 'targetId', 'details', 'createdAt']
};

const PBKDF2_ITERATIONS = 10000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 15 * 60;

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'CrazyCoding Study Hub Google Sheets Backend',
    database: 'Google Sheets (Private)',
    auth: 'Google Apps Script PBKDF2 + Google Identity Services OAuth + HMAC Sessions'
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '').trim();
    const sessionToken = String(body.sessionToken || '').trim();
    const payload = body.payload || {};

    if (!action) {
      return jsonResponse_({ ok: false, error: 'Missing action' });
    }

    const ss = getPrivateSpreadsheet_();
    ensureSheets_(ss);

    // Public authentication endpoints (no active session required)
    switch (action) {
      case 'registerStudent':
        return jsonResponse_({ ok: true, data: handleRegisterStudent_(ss, payload) });
      case 'loginStudent':
        return jsonResponse_({ ok: true, data: handleLoginStudent_(ss, payload) });
      case 'googleSignIn':
        return jsonResponse_({ ok: true, data: handleGoogleSignIn_(ss, payload) });
      case 'requestPasswordReset':
        return jsonResponse_({ ok: true, data: handleRequestPasswordReset_(ss, payload) });
      case 'confirmPasswordReset':
        return jsonResponse_({ ok: true, data: handleConfirmPasswordReset_(ss, payload) });
    }

    // All remaining endpoints require a valid, non-expired, non-revoked server-side session
    const user = verifySessionToken_(sessionToken, ss);
    if (!user || !user.uid) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: Invalid, expired, or revoked session' });
    }

    switch (action) {
      case 'logoutSession':
        return jsonResponse_({ ok: true, data: handleLogoutSession_(ss, user) });
      case 'getStudentState':
        return jsonResponse_({ ok: true, data: handleGetStudentState_(ss, user) });
      case 'syncStudentProfile':
        return jsonResponse_({ ok: true, data: handleSyncStudentProfile_(ss, user, payload) });
      case 'recordPayment':
        return jsonResponse_({ ok: true, data: handleRecordPayment_(ss, user, payload) });
      case 'recordSubscription':
        return jsonResponse_({ ok: true, data: handleRecordSubscription_(ss, user, payload) });
      case 'recordDownload':
        return jsonResponse_({ ok: true, data: handleRecordDownload_(ss, user, payload) });
      case 'submitNoteRequest':
        return jsonResponse_({ ok: true, data: handleSubmitNoteRequest_(ss, user, payload) });
      case 'recordTestResult':
        return jsonResponse_({ ok: true, data: handleRecordTestResult_(ss, user, payload) });
      case 'submitFeedback':
        return jsonResponse_({ ok: true, data: handleSubmitFeedback_(ss, user, payload) });
      case 'getAuthorizedPdf':
        return jsonResponse_({ ok: true, data: handleGetAuthorizedPdf_(ss, user, payload) });

      // Admin-only protected actions
      case 'approveNoteRequest':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleApproveNoteRequest_(ss, user, payload) });
      case 'verifyPayment':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleVerifyPayment_(ss, user, payload) });
      case 'grantPaidAccess':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleGrantPaidAccess_(ss, user, payload) });
      case 'revokePaidAccess':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleRevokePaidAccess_(ss, user, payload) });
      case 'listPaidAccess':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: { paidUsers: readSheetObjects_(ss.getSheetByName('PaidUsers')).reverse(), catalog: readSheetObjects_(ss.getSheetByName('PaidNotesCatalog')) } });
      case 'getAdminLogs':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('AdminLogs')).slice(-100).reverse() });
      case 'listAllRequests':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('NotesRequests')).reverse() });
      case 'listAllPayments':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('Payments')).reverse() });
      case 'getPaymentScreenshot':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleGetPaymentScreenshot_(ss, payload) });
      case 'verifyBackendHealth':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleVerifyBackendHealth_(ss) });

      default:
        return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function getPrivateSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID Script Property is not configured.');
  return SpreadsheetApp.openById(id);
}

function getSessionSecret_() {
  const secret = PropertiesService.getScriptProperties().getProperty('SESSION_SECRET');
  if (!secret || String(secret).length < 16) {
    throw new Error('SESSION_SECRET Script Property is not configured (min 16 chars).');
  }
  return String(secret);
}

// ---------- Cryptographic Helpers (PBKDF2-HMAC-SHA256 & Signed Sessions) ----------

function pbkdf2HmacSha256_(password, saltStr, iterations, keyLenBytes) {
  const pwdBytes = Utilities.newBlob(String(password)).getBytes();
  const saltBytes = Utilities.newBlob(String(saltStr)).getBytes();
  const dkLen = keyLenBytes || 32;
  const hLen = 32;
  const blocks = Math.ceil(dkLen / hLen);
  const out = [];

  for (let b = 1; b <= blocks; b++) {
    const blockInput = saltBytes.concat([
      (b >>> 24) & 0xff,
      (b >>> 16) & 0xff,
      (b >>> 8) & 0xff,
      b & 0xff
    ]);
    let u = Utilities.computeHmacSha256Signature(blockInput, pwdBytes);
    let t = u.slice();
    for (let i = 2; i <= iterations; i++) {
      u = Utilities.computeHmacSha256Signature(u, pwdBytes);
      for (let j = 0; j < hLen; j++) {
        t[j] = t[j] ^ u[j];
      }
    }
    for (let k = 0; k < t.length && out.length < dkLen; k++) {
      out.push(t[k]);
    }
  }
  return Utilities.base64Encode(out);
}

function constantTimeEquals_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function sha256Base64_(input) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input));
  return Utilities.base64Encode(digest);
}

function base64UrlEncode_(strOrBytes) {
  const b64 = typeof strOrBytes === 'string'
    ? Utilities.base64EncodeWebSafe(strOrBytes)
    : Utilities.base64EncodeWebSafe(strOrBytes);
  return b64.replace(/=+$/, '');
}

function base64UrlDecodeToString_(str) {
  const norm = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Utilities.base64Decode(norm);
  return Utilities.newBlob(bytes).getDataAsString();
}

function issueSessionToken_(ss, student, userAgent) {
  const secret = getSessionSecret_();
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const sessionId = 'SES-' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);

  const payloadObj = {
    sid: sessionId,
    uid: student.uid,
    email: student.email || '',
    iat: now,
    exp: exp
  };
  const payloadB64 = base64UrlEncode_(JSON.stringify(payloadObj));
  const sigBytes = Utilities.computeHmacSha256Signature(payloadB64, secret);
  const sigB64 = base64UrlEncode_(sigBytes);
  const token = payloadB64 + '.' + sigB64;

  appendSchemaRow_(ss.getSheetByName('Sessions'), 'Sessions', {
    sessionId: sessionId,
    uid: student.uid,
    email: student.email || '',
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(exp).toISOString(),
    status: 'active',
    userAgent: String(userAgent || '').slice(0, 200)
  });

  return { sessionToken: token, sessionId: sessionId, expiresAt: new Date(exp).toISOString() };
}

function verifySessionToken_(token, ss) {
  if (!token || String(token).indexOf('.') === -1) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;

  const secret = getSessionSecret_();
  const payloadB64 = parts[0];
  const givenSig = parts[1];
  const expectedSig = base64UrlEncode_(Utilities.computeHmacSha256Signature(payloadB64, secret));
  if (!constantTimeEquals_(givenSig, expectedSig)) return null;

  let payload;
  try {
    payload = JSON.parse(base64UrlDecodeToString_(payloadB64));
  } catch (e) {
    return null;
  }
  if (!payload || !payload.uid || !payload.sid || !payload.exp) return null;
  if (Date.now() > Number(payload.exp)) return null;

  const sesEntry = findRowBy_(ss.getSheetByName('Sessions'), 'sessionId', payload.sid);
  if (!sesEntry) return null;
  if (String(sesEntry.row.status) !== 'active') return null;
  if (String(sesEntry.row.uid) !== String(payload.uid)) return null;
  if (new Date(sesEntry.row.expiresAt).getTime() <= Date.now()) return null;

  const studentEntry = findRowBy_(ss.getSheetByName('Students'), 'uid', payload.uid);
  return {
    uid: payload.uid,
    sessionId: payload.sid,
    email: (studentEntry && studentEntry.row.email) || payload.email || '',
    name: (studentEntry && studentEntry.row.name) || 'Student',
    phone: (studentEntry && studentEntry.row.phone) || '',
    emailVerified: Boolean(studentEntry && (studentEntry.row.authProvider === 'google' || studentEntry.row.email))
  };
}

function revokeAllUserSessions_(ss, uid) {
  const sesSheet = ss.getSheetByName('Sessions');
  const data = sesSheet.getDataRange().getValues();
  if (data.length <= 1) return;
  const headers = data[0];
  const uidIdx = headers.indexOf('uid');
  const statusIdx = headers.indexOf('status');
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][uidIdx]) === String(uid) && String(data[r][statusIdx]) === 'active') {
      data[r][statusIdx] = 'revoked';
      sesSheet.getRange(r + 1, 1, 1, headers.length).setValues([data[r]]);
    }
  }
}

// ---------- Rate Limiting ----------

function checkLoginRateLimit_(emailKey) {
  const cache = CacheService.getScriptCache();
  const key = 'login_fail_' + sha256Base64_(String(emailKey).toLowerCase()).slice(0, 24);
  const count = Number(cache.get(key) || '0');
  if (count >= MAX_LOGIN_ATTEMPTS) {
    throw new Error('Too many failed login attempts. Please wait 15 minutes or reset your password.');
  }
  return key;
}

function recordFailedLoginAttempt_(key) {
  const cache = CacheService.getScriptCache();
  const count = Number(cache.get(key) || '0') + 1;
  cache.put(key, String(count), LOCKOUT_SECONDS);
}

function clearFailedLoginAttempts_(key) {
  CacheService.getScriptCache().remove(key);
}

// ---------- Authentication Handlers ----------

function sanitizeStudentForClient_(row) {
  return {
    uid: row.uid,
    email: row.email || '',
    phone: row.phone || '',
    name: row.name || 'Student',
    degree: row.degree || 'B.Tech',
    branch: row.branch || 'CSE',
    semester: row.semester || 'Sem 1',
    university: row.university || 'AKTU',
    authProvider: row.authProvider || 'email',
    isPremium: Boolean(row.isPremium === true || row.isPremium === 'TRUE'),
    premiumPlan: row.premiumPlan || ''
  };
}

function handleRegisterStudent_(ss, payload) {
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const degree = String(payload.degree || 'B.Tech').trim();
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Valid name and email address are required.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const stuSheet = ss.getSheetByName('Students');
  if (findRowBy_(stuSheet, 'email', email)) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const uid = 'STU-' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const salt = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const passwordHash = pbkdf2HmacSha256_(password, salt, PBKDF2_ITERATIONS, 32);
  const now = new Date().toISOString();

  const studentRow = {
    uid: uid,
    email: email,
    phone: '',
    name: name,
    degree: degree,
    branch: 'CSE',
    semester: 'Sem 1',
    university: 'AKTU',
    role: 'student',
    authProvider: 'email',
    salt: salt,
    passwordHash: passwordHash,
    hashIterations: PBKDF2_ITERATIONS,
    isPremium: false,
    premiumPlan: '',
    createdAt: now,
    updatedAt: now
  };
  appendSchemaRow_(stuSheet, 'Students', studentRow);

  const session = issueSessionToken_(ss, studentRow, payload.userAgent);
  appendSchemaRow_(ss.getSheetByName('LoginActivity'), 'LoginActivity', {
    loginId: 'LOG-' + Utilities.getUuid().slice(0, 8),
    uid: uid,
    email: email,
    phone: '',
    provider: 'email_register',
    userAgent: String(payload.userAgent || '').slice(0, 200),
    loggedInAt: now
  });

  return {
    sessionToken: session.sessionToken,
    expiresAt: session.expiresAt,
    student: sanitizeStudentForClient_(studentRow),
    isAdmin: isAdminUser_({ uid: uid, email: email, emailVerified: true })
  };
}

function handleLoginStudent_(ss, payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  if (!email || !password) throw new Error('Email and password are required.');

  const rateKey = checkLoginRateLimit_(email);
  const existing = findRowBy_(ss.getSheetByName('Students'), 'email', email);
  if (!existing || !existing.row.passwordHash || !existing.row.salt) {
    recordFailedLoginAttempt_(rateKey);
    throw new Error('Invalid email or password.');
  }

  const iters = Number(existing.row.hashIterations) || PBKDF2_ITERATIONS;
  const computed = pbkdf2HmacSha256_(password, existing.row.salt, iters, 32);
  if (!constantTimeEquals_(computed, existing.row.passwordHash)) {
    recordFailedLoginAttempt_(rateKey);
    throw new Error('Invalid email or password.');
  }

  clearFailedLoginAttempts_(rateKey);
  const session = issueSessionToken_(ss, existing.row, payload.userAgent);
  appendSchemaRow_(ss.getSheetByName('LoginActivity'), 'LoginActivity', {
    loginId: 'LOG-' + Utilities.getUuid().slice(0, 8),
    uid: existing.row.uid,
    email: email,
    phone: existing.row.phone || '',
    provider: 'email',
    userAgent: String(payload.userAgent || '').slice(0, 200),
    loggedInAt: new Date().toISOString()
  });

  return {
    sessionToken: session.sessionToken,
    expiresAt: session.expiresAt,
    student: sanitizeStudentForClient_(existing.row),
    isAdmin: isAdminUser_({ uid: existing.row.uid, email: email, emailVerified: true })
  };
}

function handleGoogleSignIn_(ss, payload) {
  const credential = String(payload.credential || '').trim();
  if (!credential) throw new Error('Missing Google ID token credential.');

  const clientId = String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || '').trim();
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID Script Property is not configured.');

  const url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential);
  const res = UrlFetchApp.fetch(url, { method: 'get', muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error('Invalid Google ID token.');
  }

  const info = JSON.parse(res.getContentText() || '{}');
  const issOk = info.iss === 'https://accounts.google.com' || info.iss === 'accounts.google.com';
  const audOk = String(info.aud || '') === clientId;
  const expOk = Number(info.exp || 0) * 1000 > Date.now();
  const emailVerified = info.email_verified === true || String(info.email_verified) === 'true';
  const email = String(info.email || '').trim().toLowerCase();

  if (!issOk || !audOk || !expOk || !emailVerified || !email) {
    throw new Error('Google ID token failed issuer, audience, expiry, or verified-email validation.');
  }

  const stuSheet = ss.getSheetByName('Students');
  const existing = findRowBy_(stuSheet, 'email', email);
  const now = new Date().toISOString();
  let studentRow;

  if (existing) {
    studentRow = existing.row;
    studentRow.name = String(info.name || studentRow.name || 'Student');
    studentRow.updatedAt = now;
    upsertRowBy_(stuSheet, 'Students', 'uid', studentRow.uid, studentRow);
  } else {
    studentRow = {
      uid: 'GOOG-' + String(info.sub || Utilities.getUuid().replace(/-/g, '').slice(0, 16)),
      email: email,
      phone: '',
      name: String(info.name || email.split('@')[0]),
      degree: 'B.Tech',
      branch: 'CSE',
      semester: 'Sem 1',
      university: 'AKTU',
      role: 'student',
      authProvider: 'google',
      salt: '',
      passwordHash: '',
      hashIterations: 0,
      isPremium: false,
      premiumPlan: '',
      createdAt: now,
      updatedAt: now
    };
    appendSchemaRow_(stuSheet, 'Students', studentRow);
  }

  const session = issueSessionToken_(ss, studentRow, payload.userAgent);
  appendSchemaRow_(ss.getSheetByName('LoginActivity'), 'LoginActivity', {
    loginId: 'LOG-' + Utilities.getUuid().slice(0, 8),
    uid: studentRow.uid,
    email: email,
    phone: studentRow.phone || '',
    provider: 'google_oauth',
    userAgent: String(payload.userAgent || '').slice(0, 200),
    loggedInAt: now
  });

  return {
    sessionToken: session.sessionToken,
    expiresAt: session.expiresAt,
    student: sanitizeStudentForClient_(studentRow),
    isAdmin: isAdminUser_({ uid: studentRow.uid, email: email, emailVerified: true })
  };
}

function handleLogoutSession_(ss, user) {
  const sesEntry = findRowBy_(ss.getSheetByName('Sessions'), 'sessionId', user.sessionId);
  if (sesEntry) {
    sesEntry.row.status = 'revoked';
    upsertRowBy_(ss.getSheetByName('Sessions'), 'Sessions', 'sessionId', user.sessionId, sesEntry.row);
  }
  return { loggedOut: true };
}

function handleRequestPasswordReset_(ss, payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  if (!email) throw new Error('Email address is required.');

  const existing = findRowBy_(ss.getSheetByName('Students'), 'email', email);
  if (existing) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = sha256Base64_(email + ':' + code);
    const now = Date.now();
    appendSchemaRow_(ss.getSheetByName('PasswordResets'), 'PasswordResets', {
      resetId: 'RST-' + Utilities.getUuid().slice(0, 8),
      uid: existing.row.uid,
      email: email,
      codeHash: codeHash,
      expiresAt: new Date(now + RESET_CODE_TTL_MS).toISOString(),
      used: false,
      createdAt: new Date(now).toISOString()
    });

    MailApp.sendEmail({
      to: email,
      subject: 'CrazyCoding Study Hub – Password Reset Code',
      body: 'Your password reset code is: ' + code + '\n\nThis code expires in 15 minutes. If you did not request this, ignore this email.'
    });
  }
  // Always return generic success message to prevent email enumeration
  return { message: 'If an account exists for that email, a 6-digit reset code has been sent.' };
}

function handleConfirmPasswordReset_(ss, payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const code = String(payload.code || '').trim();
  const newPassword = String(payload.newPassword || '');
  if (!email || !code || newPassword.length < 6) {
    throw new Error('Email, 6-digit reset code, and new password (6+ chars) are required.');
  }

  const resetSheet = ss.getSheetByName('PasswordResets');
  const resets = readSheetObjects_(resetSheet).filter(function (r) {
    return String(r.email).toLowerCase() === email && String(r.used) !== 'true' && r.used !== true;
  }).reverse();

  if (!resets.length) throw new Error('Invalid or expired reset code.');
  const latest = resets[0];
  if (new Date(latest.expiresAt).getTime() <= Date.now()) {
    throw new Error('Reset code has expired. Please request a new one.');
  }
  const expectedHash = sha256Base64_(email + ':' + code);
  if (!constantTimeEquals_(expectedHash, latest.codeHash)) {
    throw new Error('Invalid reset code.');
  }

  const stuSheet = ss.getSheetByName('Students');
  const student = findRowBy_(stuSheet, 'uid', latest.uid);
  if (!student) throw new Error('Account not found.');

  const newSalt = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  student.row.salt = newSalt;
  student.row.passwordHash = pbkdf2HmacSha256_(newPassword, newSalt, PBKDF2_ITERATIONS, 32);
  student.row.hashIterations = PBKDF2_ITERATIONS;
  student.row.updatedAt = new Date().toISOString();
  upsertRowBy_(stuSheet, 'Students', 'uid', student.row.uid, student.row);

  latest.used = true;
  upsertRowBy_(resetSheet, 'PasswordResets', 'resetId', latest.resetId, latest);

  // Revoke all existing sessions after password change
  revokeAllUserSessions_(ss, student.row.uid);
  return { reset: true };
}

// ---------- Authorization Helpers ----------

function isAdminUser_(user) {
  if (!user || !user.uid) return false;
  const props = PropertiesService.getScriptProperties();

  const uidAllowlist = String(props.getProperty('ADMIN_UIDS') || '')
    .split(',')
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
  if (uidAllowlist.indexOf(user.uid) !== -1) {
    return true;
  }

  const emailAllowlist = String(props.getProperty('ADMIN_EMAILS') || '')
    .split(',')
    .map(function (s) { return s.trim().toLowerCase(); })
    .filter(Boolean);
  if (user.email && user.emailVerified && emailAllowlist.indexOf(user.email.toLowerCase()) !== -1) {
    return true;
  }

  return false;
}

function requireAdmin_(user) {
  if (!isAdminUser_(user)) {
    throw new Error('Forbidden: Server-side admin allowlist authorization required.');
  }
}

function ensureSheets_(ss) {
  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(SHEET_SCHEMAS[name]);
    }
  });
}

function isPaidRowActive_(row, now) {
  const st = String(row.status || 'active').toLowerCase();
  if (st !== 'active') return false;
  if (row.expiresAt) {
    const exp = new Date(row.expiresAt);
    if (!isNaN(exp.getTime()) && exp.getTime() <= now.getTime()) return false;
  }
  return true;
}

function isSubscriptionActive_(ss, uid, now) {
  const subs = filterRowsBy_(ss.getSheetByName('Subscriptions'), 'uid', uid);
  return subs.some(function (s) {
    if (String(s.status).toLowerCase() !== 'active') return false;
    if (!s.expiresAt) return false;
    const exp = new Date(s.expiresAt);
    return !isNaN(exp.getTime()) && exp.getTime() > now.getTime();
  });
}

// ---------- Student & Resource Handlers ----------

function handleGetStudentState_(ss, user) {
  const now = new Date();
  const studentEntry = findRowBy_(ss.getSheetByName('Students'), 'uid', user.uid);
  const paidRows = filterRowsBy_(ss.getSheetByName('PaidUsers'), 'uid', user.uid).filter(function (r) {
    return isPaidRowActive_(r, now);
  });
  const downloads = filterRowsBy_(ss.getSheetByName('DownloadHistory'), 'uid', user.uid);
  const tests = filterRowsBy_(ss.getSheetByName('TestResults'), 'uid', user.uid);
  const subs = filterRowsBy_(ss.getSheetByName('Subscriptions'), 'uid', user.uid);
  const requests = filterRowsBy_(ss.getSheetByName('NotesRequests'), 'uid', user.uid);
  const myPayments = filterRowsBy_(ss.getSheetByName('Payments'), 'uid', user.uid).map(function (p) {
    return {
      paymentId: p.paymentId,
      noteId: p.noteId,
      noteTitle: p.noteTitle,
      amount: p.amount,
      utr: p.utr,
      status: p.status,
      rejectionReason: p.rejectionReason || '',
      createdAt: p.createdAt,
      verifiedAt: p.verifiedAt || ''
    };
  });

  const safeStudent = studentEntry ? sanitizeStudentForClient_(studentEntry.row) : null;
  if (safeStudent) {
    safeStudent.isPremium = isSubscriptionActive_(ss, user.uid, now);
  }

  return {
    student: safeStudent,
    unlockedNoteIds: paidRows.map(function (r) { return r.noteId; }).filter(Boolean),
    myPayments: myPayments.reverse(),
    downloadsCount: downloads.length,
    testHistory: tests.reverse(),
    subscriptions: subs.reverse(),
    myNoteRequests: requests.reverse(),
    isAdmin: isAdminUser_(user)
  };
}

function handleSyncStudentProfile_(ss, user, payload) {
  const sheet = ss.getSheetByName('Students');
  const now = new Date().toISOString();
  const existing = findRowBy_(sheet, 'uid', user.uid);
  if (!existing) throw new Error('Student profile not found.');

  const updated = Object.assign({}, existing.row, {
    phone: String(payload.phone || existing.row.phone || ''),
    name: String(payload.name || existing.row.name || 'Student'),
    degree: String(payload.degree || existing.row.degree || 'B.Tech'),
    branch: String(payload.branch || existing.row.branch || 'CSE'),
    semester: String(payload.semester || existing.row.semester || 'Sem 1'),
    university: String(payload.university || existing.row.university || 'AKTU'),
    updatedAt: now
  });

  upsertRowBy_(sheet, 'Students', 'uid', user.uid, updated);
  return sanitizeStudentForClient_(updated);
}

function handleRecordPayment_(ss, user, payload) {
  const now = new Date().toISOString();
  const utr = String(payload.utr || '').trim();
  if (utr.length < 6) throw new Error('Valid UTR / Transaction ID (6+ chars) is required.');

  const screenshot = payload.screenshot || {};
  const mimeType = String(screenshot.mimeType || '').toLowerCase();
  const fileName = String(screenshot.fileName || 'payment-proof').replace(/[^a-zA-Z0-9._-]/g, '_');
  const base64Data = String(screenshot.base64Data || '').trim();
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedMimes.indexOf(mimeType) === -1 || !base64Data) {
    throw new Error('Valid payment screenshot (JPG, JPEG, PNG, or WEBP) is required.');
  }

  const decodedBytes = Utilities.base64Decode(base64Data);
  if (decodedBytes.length > 5 * 1024 * 1024) {
    throw new Error('Payment screenshot exceeds 5 MB maximum limit.');
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!items.length) throw new Error('At least one paid item is required.');
  const noteIdJoined = items.map(function (i) { return String(i.id || '').trim(); }).filter(Boolean).join(',');

  const paySheet = ss.getSheetByName('Payments');
  const existingPayments = readSheetObjects_(paySheet);
  const utrLower = utr.toLowerCase();
  for (let i = 0; i < existingPayments.length; i++) {
    const row = existingPayments[i];
    if (String(row.utr || '').trim().toLowerCase() === utrLower) {
      throw new Error('Duplicate submission: This UTR / Transaction ID has already been submitted.');
    }
    if (
      String(row.uid) === String(user.uid) &&
      String(row.noteId) === noteIdJoined &&
      (row.status === 'pending_verification' || row.status === 'verified')
    ) {
      throw new Error('Duplicate submission: A pending or verified payment already exists for these notes.');
    }
  }

  const props = PropertiesService.getScriptProperties();
  const folderId = props.getProperty('PAYMENT_PROOFS_FOLDER_ID');
  if (!folderId) {
    throw new Error('PAYMENT_PROOFS_FOLDER_ID Script Property is not configured.');
  }
  const folder = DriveApp.getFolderById(folderId);
  const paymentId = 'PAY-' + Utilities.getUuid().slice(0, 8);
  const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
  const blob = Utilities.newBlob(decodedBytes, mimeType, paymentId + '_' + user.uid + ext);
  const driveFile = folder.createFile(blob);
  driveFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

  const totalAmount = Number(payload.amount || 0);
  const type = String(payload.type || 'note_purchase');
  const studentEntry = findRowBy_(ss.getSheetByName('Students'), 'uid', user.uid);
  const studentName = String((studentEntry && studentEntry.row.name) || user.name || 'Student');

  const paymentRow = {
    paymentId: paymentId,
    uid: user.uid,
    studentName: studentName,
    email: user.email || '',
    noteId: noteIdJoined,
    noteTitle: items.map(function (i) { return i.title; }).join(' | '),
    amount: totalAmount,
    utr: utr,
    type: type,
    screenshotFileId: driveFile.getId(),
    screenshotFileName: fileName,
    screenshotMimeType: mimeType,
    screenshotSizeBytes: decodedBytes.length,
    status: 'pending_verification',
    verifiedByUid: '',
    verifiedBy: '',
    verifiedAt: '',
    rejectionReason: '',
    createdAt: now
  };
  appendSchemaRow_(paySheet, 'Payments', paymentRow);
  return paymentRow;
}

function handleRecordSubscription_(ss, user, payload) {
  const now = new Date();
  const subRow = {
    subscriptionId: 'SUB-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    email: user.email || '',
    planId: String(payload.planId || 'monthly'),
    amount: Number(payload.amount || 0),
    utr: String(payload.utr || ''),
    status: 'pending_verification',
    startedAt: now.toISOString(),
    expiresAt: ''
  };
  appendSchemaRow_(ss.getSheetByName('Subscriptions'), 'Subscriptions', subRow);
  return subRow;
}

function handleRecordDownload_(ss, user, payload) {
  const row = {
    downloadId: 'DL-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    email: user.email || '',
    noteId: String(payload.noteId || ''),
    noteTitle: String(payload.noteTitle || ''),
    accessType: String(payload.accessType || 'Free'),
    downloadedAt: new Date().toISOString()
  };
  appendSchemaRow_(ss.getSheetByName('DownloadHistory'), 'DownloadHistory', row);
  return row;
}

function handleSubmitNoteRequest_(ss, user, payload) {
  const title = String(payload.title || '').trim();
  const subject = String(payload.subject || '').trim();
  if (!title || !subject) throw new Error('Title and subject are required.');

  const row = {
    requestId: 'REQ-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    authorName: String(payload.authorName || user.name || 'Student'),
    email: user.email || '',
    requestType: String(payload.requestType || 'request'),
    title: title,
    subject: subject,
    driveUrl: String(payload.driveUrl || ''),
    description: String(payload.description || ''),
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  appendSchemaRow_(ss.getSheetByName('NotesRequests'), 'NotesRequests', row);
  return row;
}

function handleApproveNoteRequest_(ss, adminUser, payload) {
  const requestId = String(payload.requestId || '').trim();
  const decision = String(payload.decision || 'approved').trim();
  const reqSheet = ss.getSheetByName('NotesRequests');
  const existing = findRowBy_(reqSheet, 'requestId', requestId);
  if (!existing) throw new Error('Note request not found.');

  existing.row.status = decision;
  upsertRowBy_(reqSheet, 'NotesRequests', 'requestId', requestId, existing.row);

  const approvalRow = {
    approvalId: 'APR-' + Utilities.getUuid().slice(0, 8),
    requestId: requestId,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email || '',
    decision: decision,
    remarks: String(payload.remarks || ''),
    decidedAt: new Date().toISOString()
  };
  appendSchemaRow_(ss.getSheetByName('NotesApprovals'), 'NotesApprovals', approvalRow);
  appendAdminLog_(ss, adminUser, 'approveNoteRequest', requestId, decision);
  return approvalRow;
}

function handleGetPaymentScreenshot_(ss, payload) {
  const paymentId = String(payload.paymentId || '').trim();
  if (!paymentId) throw new Error('paymentId is required.');
  const existing = findRowBy_(ss.getSheetByName('Payments'), 'paymentId', paymentId);
  if (!existing) throw new Error('Payment record not found.');
  const fileId = String(existing.row.screenshotFileId || '').trim();
  if (!fileId) throw new Error('No screenshot file attached to this payment.');

  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();
  return {
    paymentId: paymentId,
    fileName: existing.row.screenshotFileName || file.getName(),
    mimeType: existing.row.screenshotMimeType || blob.getContentType(),
    base64Data: Utilities.base64Encode(blob.getBytes())
  };
}

function handleVerifyPayment_(ss, adminUser, payload) {
  const paymentId = String(payload.paymentId || '').trim();
  const status = String(payload.status || 'verified').trim();
  const rejectionReason = String(payload.rejectionReason || '').trim();
  if (status !== 'verified' && status !== 'rejected') {
    throw new Error('Status must be verified or rejected.');
  }
  if (status === 'rejected' && !rejectionReason) {
    throw new Error('Rejection reason is required when rejecting a payment.');
  }
  const paySheet = ss.getSheetByName('Payments');
  const existing = findRowBy_(paySheet, 'paymentId', paymentId);
  if (!existing) throw new Error('Payment record not found.');
  if (String(existing.row.status) !== 'pending_verification') {
    throw new Error('Duplicate action blocked: Payment is already ' + existing.row.status + '.');
  }

  const now = new Date();
  existing.row.status = status;
  existing.row.verifiedByUid = adminUser.uid;
  existing.row.verifiedBy = adminUser.email || adminUser.uid;
  existing.row.verifiedAt = now.toISOString();
  existing.row.rejectionReason = status === 'rejected' ? rejectionReason : '';
  upsertRowBy_(paySheet, 'Payments', 'paymentId', paymentId, existing.row);

  if (status === 'verified') {
    if (String(existing.row.type) === 'note_purchase') {
      const paidSheet = ss.getSheetByName('PaidUsers');
      const noteIds = String(existing.row.noteId || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      const noteTitles = String(existing.row.noteTitle || '').split(' | ');
      noteIds.forEach(function (nid, idx) {
        appendSchemaRow_(paidSheet, 'PaidUsers', {
          uid: existing.row.uid,
          email: existing.row.email || '',
          noteId: nid,
          noteTitle: noteTitles[idx] || nid,
          amount: Number(existing.row.amount || 0),
          paymentId: paymentId,
          status: 'active',
          expiresAt: '',
          grantedByUid: adminUser.uid,
          revokedAt: '',
          revokedByUid: '',
          unlockedAt: now.toISOString()
        });
      });
    } else if (String(existing.row.type) === 'subscription') {
      const studentSheet = ss.getSheetByName('Students');
      const st = findRowBy_(studentSheet, 'uid', existing.row.uid);
      if (st) {
        st.row.isPremium = true;
        st.row.premiumPlan = existing.row.noteId || 'monthly';
        st.row.updatedAt = now.toISOString();
        upsertRowBy_(studentSheet, 'Students', 'uid', existing.row.uid, st.row);
      }
      const subSheet = ss.getSheetByName('Subscriptions');
      appendSchemaRow_(subSheet, 'Subscriptions', {
        subscriptionId: 'SUB-' + Utilities.getUuid().slice(0, 8),
        uid: existing.row.uid,
        email: existing.row.email || '',
        planId: existing.row.noteId || 'monthly',
        amount: Number(existing.row.amount || 0),
        utr: existing.row.utr || '',
        status: 'active',
        startedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      });
    }
  }

  appendAdminLog_(ss, adminUser, 'verifyPayment', paymentId, status + (rejectionReason ? ': ' + rejectionReason : ''));
  return existing.row;
}

function handleGetAuthorizedPdf_(ss, user, payload) {
  const noteId = String(payload.noteId || '').trim();
  if (!noteId) throw new Error('noteId is required.');

  const catEntry = findRowBy_(ss.getSheetByName('PaidNotesCatalog'), 'noteId', noteId);
  if (!catEntry) throw new Error('Paid note not found in PaidNotesCatalog.');
  const isActiveCat = catEntry.row.isActive === true || String(catEntry.row.isActive).toUpperCase() === 'TRUE';
  if (!isActiveCat) throw new Error('This paid note is currently inactive.');

  const now = new Date();
  const isAdmin = isAdminUser_(user);
  if (!isAdmin) {
    const userGrants = filterRowsBy_(ss.getSheetByName('PaidUsers'), 'uid', user.uid);
    const hasActiveGrant = userGrants.some(function (r) {
      return String(r.noteId) === noteId && isPaidRowActive_(r, now);
    });
    const hasActiveSub = isSubscriptionActive_(ss, user.uid, now);
    if (!hasActiveGrant && !hasActiveSub) {
      throw new Error('Forbidden: Active verified purchase or active subscription required to access this PDF.');
    }
  }

  const fileId = String(catEntry.row.privateDriveFileId || '').trim();
  if (!fileId) throw new Error('Private PDF file ID is not configured in PaidNotesCatalog.');
  const MAX_PAID_PDF_BYTES = 25 * 1024 * 1024;
  const file = DriveApp.getFileById(fileId);
  if (typeof file.getSize === 'function' && file.getSize() > MAX_PAID_PDF_BYTES) {
    throw new Error('PDF_TOO_LARGE: Paid PDF exceeds the 25 MB maximum delivery limit.');
  }
  const blob = file.getBlob();
  const bytes = blob.getBytes();
  if (bytes.length > MAX_PAID_PDF_BYTES) {
    throw new Error('PDF_TOO_LARGE: Paid PDF exceeds the 25 MB maximum delivery limit.');
  }
  return {
    noteId: noteId,
    title: catEntry.row.title || file.getName(),
    fileName: file.getName() || (noteId + '.pdf'),
    mimeType: blob.getContentType() || 'application/pdf',
    sizeBytes: bytes.length,
    base64Data: Utilities.base64Encode(bytes)
  };
}

function handleGrantPaidAccess_(ss, adminUser, payload) {
  const targetUid = String(payload.uid || '').trim();
  const noteId = String(payload.noteId || '').trim();
  const expiresAt = String(payload.expiresAt || '').trim();
  if (!targetUid || !noteId) throw new Error('uid and noteId are required.');

  const nowIso = new Date().toISOString();
  const catEntry = findRowBy_(ss.getSheetByName('PaidNotesCatalog'), 'noteId', noteId);
  const studentEntry = findRowBy_(ss.getSheetByName('Students'), 'uid', targetUid);

  const row = {
    uid: targetUid,
    email: studentEntry ? (studentEntry.row.email || '') : String(payload.email || ''),
    noteId: noteId,
    noteTitle: catEntry ? (catEntry.row.title || noteId) : String(payload.noteTitle || noteId),
    amount: catEntry ? Number(catEntry.row.price || 0) : Number(payload.amount || 0),
    paymentId: 'ADMIN-GRANT-' + Utilities.getUuid().slice(0, 6),
    status: 'active',
    expiresAt: expiresAt,
    grantedByUid: adminUser.uid,
    revokedAt: '',
    revokedByUid: '',
    unlockedAt: nowIso
  };
  appendSchemaRow_(ss.getSheetByName('PaidUsers'), 'PaidUsers', row);
  appendAdminLog_(ss, adminUser, 'grantPaidAccess', targetUid + ':' + noteId, expiresAt ? ('expires ' + expiresAt) : 'active');
  return row;
}

function handleRevokePaidAccess_(ss, adminUser, payload) {
  const targetUid = String(payload.uid || '').trim();
  const noteId = String(payload.noteId || '').trim();
  if (!targetUid || !noteId) throw new Error('uid and noteId are required.');

  const paidSheet = ss.getSheetByName('PaidUsers');
  const data = paidSheet.getDataRange().getValues();
  if (data.length <= 1) throw new Error('No PaidUsers records found.');
  const headers = data[0];
  const uidIdx = headers.indexOf('uid');
  const noteIdx = headers.indexOf('noteId');
  const statusIdx = headers.indexOf('status');
  const revAtIdx = headers.indexOf('revokedAt');
  const revByIdx = headers.indexOf('revokedByUid');

  const nowIso = new Date().toISOString();
  let updatedCount = 0;
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][uidIdx]) === targetUid && String(data[r][noteIdx]) === noteId && String(data[r][statusIdx] || 'active') === 'active') {
      data[r][statusIdx] = 'revoked';
      if (revAtIdx !== -1) data[r][revAtIdx] = nowIso;
      if (revByIdx !== -1) data[r][revByIdx] = adminUser.uid;
      paidSheet.getRange(r + 1, 1, 1, headers.length).setValues([data[r]]);
      updatedCount++;
    }
  }
  if (!updatedCount) throw new Error('No active PaidUsers grant found for this uid and noteId.');
  appendAdminLog_(ss, adminUser, 'revokePaidAccess', targetUid + ':' + noteId, 'revoked (' + updatedCount + ' row)');
  return { uid: targetUid, noteId: noteId, revokedCount: updatedCount, status: 'revoked' };
}

function handleRecordTestResult_(ss, user, payload) {
  const row = {
    resultId: 'TST-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    email: user.email || '',
    testId: String(payload.testId || ''),
    testTitle: String(payload.testTitle || ''),
    score: Number(payload.score || 0),
    totalQuestions: Number(payload.totalQuestions || 0),
    accuracyPct: Number(payload.accuracyPct || 0),
    takenAt: new Date().toISOString()
  };
  appendSchemaRow_(ss.getSheetByName('TestResults'), 'TestResults', row);
  return row;
}

function handleSubmitFeedback_(ss, user, payload) {
  const row = {
    feedbackId: 'FDB-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    email: user.email || '',
    name: String(payload.name || user.name || 'Student'),
    rating: Number(payload.rating || 5),
    category: String(payload.category || 'General'),
    message: String(payload.message || ''),
    createdAt: new Date().toISOString()
  };
  appendSchemaRow_(ss.getSheetByName('Feedback'), 'Feedback', row);
  return row;
}

function appendAdminLog_(ss, adminUser, action, targetId, details) {
  appendSchemaRow_(ss.getSheetByName('AdminLogs'), 'AdminLogs', {
    logId: 'ADM-' + Utilities.getUuid().slice(0, 8),
    adminUid: adminUser.uid,
    adminEmail: adminUser.email || '',
    action: action,
    targetId: targetId,
    details: String(details || ''),
    createdAt: new Date().toISOString()
  });
}

function appendSchemaRow_(sheet, schemaName, obj) {
  const headers = SHEET_SCHEMAS[schemaName];
  const values = headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ''; });
  sheet.appendRow(values);
}

function readSheetObjects_(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  return data.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function findRowBy_(sheet, keyCol, keyVal) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return null;
  const headers = data[0];
  const colIdx = headers.indexOf(keyCol);
  if (colIdx === -1) return null;
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][colIdx]) === String(keyVal)) {
      const obj = {};
      headers.forEach(function (h, i) { obj[h] = data[r][i]; });
      return { rowIndex: r + 1, row: obj };
    }
  }
  return null;
}

function filterRowsBy_(sheet, keyCol, keyVal) {
  return readSheetObjects_(sheet).filter(function (obj) {
    return String(obj[keyCol]) === String(keyVal);
  });
}

function upsertRowBy_(sheet, schemaName, keyCol, keyVal, obj) {
  const headers = SHEET_SCHEMAS[schemaName];
  const values = headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ''; });
  const existing = findRowBy_(sheet, keyCol, keyVal);
  if (existing) {
    sheet.getRange(existing.rowIndex, 1, 1, headers.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }
}

// Note: Google Apps Script ContentService.TextOutput does not support setting custom
// HTTP Cache-Control headers; doPost JSON responses are not publicly cached by default.
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleVerifyBackendHealth_(ss) {
  const props = PropertiesService.getScriptProperties();
  const requiredProps = ['SPREADSHEET_ID', 'SESSION_SECRET', 'GOOGLE_CLIENT_ID', 'ADMIN_EMAILS', 'ADMIN_UIDS', 'PAYMENT_PROOFS_FOLDER_ID'];
  const propStatus = {};
  requiredProps.forEach(function (k) {
    propStatus[k] = Boolean(String(props.getProperty(k) || '').trim());
  });

  const sheetStatus = {};
  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    const sh = ss.getSheetByName(name);
    sheetStatus[name] = Boolean(sh && sh.getLastRow() >= 1);
  });

  let driveProofsFolderOk = false;
  try {
    const folderId = props.getProperty('PAYMENT_PROOFS_FOLDER_ID');
    if (folderId) {
      driveProofsFolderOk = Boolean(DriveApp.getFolderById(folderId).getName());
    }
  } catch (ignore) {
    driveProofsFolderOk = false;
  }

  const catalogRows = readSheetObjects_(ss.getSheetByName('PaidNotesCatalog'));
  const mappedCount = catalogRows.filter(function (r) { return Boolean(String(r.privateDriveFileId || '').trim()); }).length;

  return {
    propertiesConfigured: propStatus,
    sheetsReady: sheetStatus,
    driveProofsFolderAccessible: driveProofsFolderOk,
    paidCatalogTotalRows: catalogRows.length,
    paidCatalogWithDriveFileId: mappedCount
  };
}

function seedPaidNotesCatalogRows() {
  const ss = getPrivateSpreadsheet_();
  ensureSheets_(ss);
  const catSheet = ss.getSheetByName('PaidNotesCatalog');
  const nowIso = new Date().toISOString();
  const requiredPaidNotes = [
    { noteId: 'SH0140', title: 'Artificial Intelligence notes | Unit 3 | Ai notes aktu | Btech Cse', price: 10 },
    { noteId: 'SH0240', title: 'Fundamentals of Electrical Engineering Notes AKTU | B.Tech 1st Year | Best Digital Notes | All Units', price: 49 },
    { noteId: 'SH0241', title: 'Machine Learning Techniques (MLT) Complete Notes AKTU | All Units | Engineering Express | ML', price: 39 },
    { noteId: 'SH0243', title: 'Handwritten Machine Learning (ML) Notes AKTU | B.Tech | All Unit', price: 19 },
    { noteId: 'SH0244', title: 'Machine Learning (ML) Notes AKTU | B.Tech | Coreconcepts engineering | All Units', price: 19 },
    { noteId: 'SH0245', title: 'Machine Learning (ML) Unit 1 Notes AKTU | B.Tech | Handwritten', price: 19 },
    { noteId: 'SH0246', title: 'Machine Learning (ML) Unit 2 Notes AKTU | B.Tech | Handwritten', price: 19 },
    { noteId: 'SH0248', title: 'Machine Learning (ML) Complete Notes AKTU | B.Tech | Tech Master Edu | Visuals & Real-Life Examples', price: 39 },
    { noteId: 'SH0249', title: 'Artificial Intelligence (AI) Complete Notes AKTU | B.Tech | All Units 1-5 PDF Download', price: 49 },
    { noteId: 'SH0250', title: 'Engineering Chemistry Notes AKTU | B.Tech 1st Year | All Units 1-5 PDF', price: 49 },
    { noteId: 'SH0251', title: 'Blockchain Unit -1 notes', price: 55 }
  ];

  let added = 0;
  requiredPaidNotes.forEach(function (item) {
    if (!findRowBy_(catSheet, 'noteId', item.noteId)) {
      appendSchemaRow_(catSheet, 'PaidNotesCatalog', {
        noteId: item.noteId,
        title: item.title,
        price: item.price,
        privateDriveFileId: '',
        isActive: false,
        updatedAt: nowIso
      });
      added++;
    }
  });
  return { added: added, totalExpected: requiredPaidNotes.length };
}
