/**
 * CrazyCoding Study Hub - Secure Google Apps Script Backend
 * DATABASE: Private Google Spreadsheet ONLY (No Firestore, RTDB, Supabase, SQL, or MongoDB)
 * AUTHENTICATION: Verifies Firebase Authentication ID Tokens via Identity Toolkit REST API.
 *
 * Required Script Properties (Project Settings -> Script properties):
 *   - SPREADSHEET_ID       : Private Google Spreadsheet ID
 *   - FIREBASE_WEB_API_KEY : Firebase Project Web API Key (for ID token verification)
 *   - ADMIN_EMAILS         : Comma-separated admin emails (e.g. "ankush@crazycoding.in")
 */

const SHEET_SCHEMAS = {
  Students: ['uid', 'email', 'phone', 'name', 'degree', 'branch', 'semester', 'university', 'role', 'isPremium', 'premiumPlan', 'createdAt', 'updatedAt'],
  Payments: ['paymentId', 'uid', 'email', 'noteId', 'noteTitle', 'amount', 'utr', 'type', 'status', 'verifiedBy', 'createdAt'],
  Subscriptions: ['subscriptionId', 'uid', 'email', 'planId', 'amount', 'utr', 'status', 'startedAt', 'expiresAt'],
  PaidUsers: ['uid', 'email', 'noteId', 'noteTitle', 'amount', 'paymentId', 'unlockedAt'],
  NotesRequests: ['requestId', 'uid', 'authorName', 'email', 'requestType', 'title', 'subject', 'driveUrl', 'description', 'status', 'createdAt'],
  NotesApprovals: ['approvalId', 'requestId', 'adminUid', 'adminEmail', 'decision', 'remarks', 'decidedAt'],
  DownloadHistory: ['downloadId', 'uid', 'email', 'noteId', 'noteTitle', 'accessType', 'downloadedAt'],
  LoginActivity: ['loginId', 'uid', 'email', 'phone', 'provider', 'userAgent', 'loggedInAt'],
  TestResults: ['resultId', 'uid', 'email', 'testId', 'testTitle', 'score', 'totalQuestions', 'accuracyPct', 'takenAt'],
  Feedback: ['feedbackId', 'uid', 'email', 'name', 'rating', 'category', 'message', 'createdAt'],
  AdminLogs: ['logId', 'adminUid', 'adminEmail', 'action', 'targetId', 'details', 'createdAt']
};

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'CrazyCoding Study Hub Google Sheets Backend',
    database: 'Google Sheets (Private)',
    auth: 'Firebase Auth ID Token Verification'
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '').trim();
    const idToken = String(body.idToken || '').trim();
    const payload = body.payload || {};

    if (!action) {
      return jsonResponse_({ ok: false, error: 'Missing action' });
    }

    // Verify Firebase ID token on every protected operation
    const user = verifyFirebaseToken_(idToken);
    if (!user || !user.uid) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: Invalid or missing Firebase ID token' });
    }

    const ss = getPrivateSpreadsheet_();
    ensureSheets_(ss);

    switch (action) {
      case 'getStudentState':
        return jsonResponse_({ ok: true, data: handleGetStudentState_(ss, user) });
      case 'syncStudentProfile':
        return jsonResponse_({ ok: true, data: handleSyncStudentProfile_(ss, user, payload) });
      case 'recordLoginActivity':
        return jsonResponse_({ ok: true, data: handleRecordLoginActivity_(ss, user, payload) });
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

      // Admin-only protected actions
      case 'approveNoteRequest':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleApproveNoteRequest_(ss, user, payload) });
      case 'verifyPayment':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: handleVerifyPayment_(ss, user, payload) });
      case 'getAdminLogs':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('AdminLogs')).slice(-100).reverse() });
      case 'listAllRequests':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('NotesRequests')).reverse() });
      case 'listAllPayments':
        requireAdmin_(user);
        return jsonResponse_({ ok: true, data: readSheetObjects_(ss.getSheetByName('Payments')).reverse() });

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

function verifyFirebaseToken_(idToken) {
  if (!idToken) return null;
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty('FIREBASE_WEB_API_KEY');
  if (!apiKey) throw new Error('FIREBASE_WEB_API_KEY Script Property is not configured.');

  const url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ idToken: idToken }),
    muteHttpExceptions: true
  });

  if (res.getResponseCode() !== 200) {
    return null;
  }
  const parsed = JSON.parse(res.getContentText() || '{}');
  const account = parsed.users && parsed.users[0];
  if (!account || !account.localId) return null;

  return {
    uid: account.localId,
    email: account.email || '',
    emailVerified: Boolean(account.emailVerified),
    phone: account.phoneNumber || '',
    name: account.displayName || ''
  };
}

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

function handleGetStudentState_(ss, user) {
  const studentEntry = findRowBy_(ss.getSheetByName('Students'), 'uid', user.uid);
  const paidRows = filterRowsBy_(ss.getSheetByName('PaidUsers'), 'uid', user.uid);
  const downloads = filterRowsBy_(ss.getSheetByName('DownloadHistory'), 'uid', user.uid);
  const tests = filterRowsBy_(ss.getSheetByName('TestResults'), 'uid', user.uid);
  const subs = filterRowsBy_(ss.getSheetByName('Subscriptions'), 'uid', user.uid);
  const requests = filterRowsBy_(ss.getSheetByName('NotesRequests'), 'uid', user.uid);

  return {
    student: studentEntry ? studentEntry.row : null,
    unlockedNoteIds: paidRows.map(function (r) { return r.noteId; }).filter(Boolean),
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
  const role = isAdminUser_(user) ? 'admin' : 'student';

  const record = {
    uid: user.uid,
    email: user.email || String(payload.email || (existing && existing.row.email) || ''),
    phone: user.phone || String(payload.phone || (existing && existing.row.phone) || ''),
    name: String(payload.name || user.name || (existing && existing.row.name) || 'Student'),
    degree: String(payload.degree || (existing && existing.row.degree) || 'B.Tech'),
    branch: String(payload.branch || (existing && existing.row.branch) || 'CSE'),
    semester: String(payload.semester || (existing && existing.row.semester) || 'Sem 1'),
    university: String(payload.university || (existing && existing.row.university) || 'AKTU'),
    role: role,
    isPremium: Boolean(existing && (existing.row.isPremium === true || existing.row.isPremium === 'TRUE')),
    premiumPlan: String((existing && existing.row.premiumPlan) || ''),
    createdAt: existing ? existing.row.createdAt : now,
    updatedAt: now
  };

  upsertRowBy_(sheet, 'Students', 'uid', user.uid, record);
  return record;
}

function handleRecordLoginActivity_(ss, user, payload) {
  const now = new Date().toISOString();
  const row = {
    loginId: 'LOG-' + Utilities.getUuid().slice(0, 8),
    uid: user.uid,
    email: user.email || '',
    phone: user.phone || '',
    provider: String(payload.provider || 'firebase'),
    userAgent: String(payload.userAgent || '').slice(0, 200),
    loggedInAt: now
  };
  appendSchemaRow_(ss.getSheetByName('LoginActivity'), 'LoginActivity', row);
  return row;
}

function handleRecordPayment_(ss, user, payload) {
  const now = new Date().toISOString();
  const utr = String(payload.utr || '').trim();
  if (utr.length < 6) throw new Error('Valid UTR / Transaction ID (6+ chars) is required.');

  const paymentId = 'PAY-' + Utilities.getUuid().slice(0, 8);
  const items = Array.isArray(payload.items) ? payload.items : [];
  const totalAmount = Number(payload.amount || 0);
  const type = String(payload.type || 'note_purchase');

  const paymentRow = {
    paymentId: paymentId,
    uid: user.uid,
    email: user.email || '',
    noteId: items.map(function (i) { return i.id; }).join(','),
    noteTitle: items.map(function (i) { return i.title; }).join(' | '),
    amount: totalAmount,
    utr: utr,
    type: type,
    status: 'pending_verification',
    verifiedBy: '',
    createdAt: now
  };
  appendSchemaRow_(ss.getSheetByName('Payments'), 'Payments', paymentRow);
  // Paid access is NEVER granted until verified server-side by an authorized admin or payment gateway.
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
  // Premium status is NEVER activated until verified server-side.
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

function handleVerifyPayment_(ss, adminUser, payload) {
  const paymentId = String(payload.paymentId || '').trim();
  const status = String(payload.status || 'verified').trim();
  if (status !== 'verified' && status !== 'rejected') {
    throw new Error('Status must be verified or rejected.');
  }
  const paySheet = ss.getSheetByName('Payments');
  const existing = findRowBy_(paySheet, 'paymentId', paymentId);
  if (!existing) throw new Error('Payment record not found.');

  const now = new Date();
  existing.row.status = status;
  existing.row.verifiedBy = adminUser.email || adminUser.uid;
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
    }
  }

  appendAdminLog_(ss, adminUser, 'verifyPayment', paymentId, status);
  return existing.row;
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

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
