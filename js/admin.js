/**
 * CrazyCoding Study Hub - Admin Dashboard Controller
 * Protected by server-side ADMIN_EMAILS / ADMIN_UIDS allowlist in Google Apps Script (Code.gs).
 * Handles:
 * 1. Payment Management (Verify & Unlock / Reject)
 * 2. Notes Approval Workflow (Approve / Reject community requests)
 * 3. Admin Audit Logs
 */
(function () {
  function setStatusBanner(type, message) {
    const el = document.getElementById('adminAuthStatus');
    if (!el) return;
    el.className = `alert alert-${type} mb-4`;
    el.textContent = message;
  }

  async function loadAdminData() {
    const cfg = window.CC_BACKEND_CONFIG;
    if (!cfg || !cfg.isFirebaseConfigured() || !cfg.isSheetsConfigured()) {
      setStatusBanner('warning', 'NOT CONFIGURED: Add your Firebase Web Config and Google Apps Script URL in js/backend-config.js to connect the Admin Dashboard.');
      return;
    }

    const token = await window.CC_FIREBASE_AUTH?.getIdToken();
    if (!token) {
      setStatusBanner('info', 'Please sign in with an authorized Admin Firebase account on Login page first.');
      return;
    }

    try {
      const stateRes = await window.CC_SHEETS_API.getStudentState();
      if (!stateRes || !stateRes.ok || !stateRes.data?.isAdmin) {
        setStatusBanner('danger', 'ACCESS DENIED: Your account is not in the server-side ADMIN_EMAILS or ADMIN_UIDS allowlist.');
        return;
      }

      setStatusBanner('success', 'Authorized Admin Session Active (verified against server-side allowlist).');
      document.getElementById('adminPanelsWrap')?.classList.remove('d-none');

      const [payRes, reqRes, logRes] = await Promise.all([
        window.CC_SHEETS_API.listAllPayments(),
        window.CC_SHEETS_API.listAllRequests(),
        window.CC_SHEETS_API.getAdminLogs()
      ]);

      renderPayments((payRes && payRes.ok && payRes.data) || []);
      renderRequests((reqRes && reqRes.ok && reqRes.data) || []);
      renderLogs((logRes && logRes.ok && logRes.data) || []);
    } catch (err) {
      setStatusBanner('danger', err.message || 'Failed to load admin data.');
    }
  }

  function renderPayments(rows) {
    const tbody = document.getElementById('adminPaymentsBody');
    if (!tbody) return;
    const esc = CC_UTILS.escapeHtml;
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-3">No payment records yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(p => `
      <tr>
        <td class="small fw-semibold">${esc(p.paymentId)}</td>
        <td class="small">${esc(p.email || p.uid)}</td>
        <td class="small">${esc(p.noteTitle || p.type)}</td>
        <td class="small fw-bold">₹${Number(p.amount) || 0} <span class="text-secondary">(${esc(p.utr)})</span></td>
        <td><span class="badge ${p.status === 'verified' ? 'bg-success' : p.status === 'rejected' ? 'bg-danger' : 'bg-warning text-dark'}">${esc(p.status)}</span></td>
        <td class="text-end">
          <button type="button" class="btn btn-sm btn-success me-1" data-verify-pay="${esc(p.paymentId)}" data-status="verified">Verify</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-verify-pay="${esc(p.paymentId)}" data-status="rejected">Reject</button>
        </td>
      </tr>
    `).join('');
  }

  function renderRequests(rows) {
    const tbody = document.getElementById('adminRequestsBody');
    if (!tbody) return;
    const esc = CC_UTILS.escapeHtml;
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-3">No note requests yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td class="small fw-semibold">${esc(r.title)}</td>
        <td class="small">${esc(r.subject)}</td>
        <td class="small">${esc(r.authorName || r.email)}</td>
        <td><span class="badge ${r.status === 'approved' ? 'bg-success' : r.status === 'rejected' ? 'bg-danger' : 'bg-warning text-dark'}">${esc(r.status)}</span></td>
        <td class="text-end">
          <button type="button" class="btn btn-sm btn-success me-1" data-approve-req="${esc(r.requestId)}" data-decision="approved">Approve</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-approve-req="${esc(r.requestId)}" data-decision="rejected">Reject</button>
        </td>
      </tr>
    `).join('');
  }

  function renderLogs(rows) {
    const tbody = document.getElementById('adminLogsBody');
    if (!tbody) return;
    const esc = CC_UTILS.escapeHtml;
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-3">No admin logs yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(l => `
      <tr>
        <td class="small">${esc(l.createdAt)}</td>
        <td class="small">${esc(l.adminEmail || l.adminUid)}</td>
        <td class="small fw-semibold">${esc(l.action)}</td>
        <td class="small">${esc(l.targetId)}</td>
        <td class="small">${esc(l.details)}</td>
      </tr>
    `).join('');
  }

  document.addEventListener('click', async (e) => {
    const payBtn = e.target.closest('[data-verify-pay]');
    if (payBtn) {
      const paymentId = payBtn.getAttribute('data-verify-pay');
      const status = payBtn.getAttribute('data-status');
      try {
        const res = await window.CC_SHEETS_API.verifyPayment({ paymentId, status });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to update payment.');
        CC_UTILS.showToast(`Payment ${paymentId} marked ${status}.`, 'success');
        loadAdminData();
      } catch (err) {
        CC_UTILS.showToast(err.message, 'warning');
      }
      return;
    }

    const reqBtn = e.target.closest('[data-approve-req]');
    if (reqBtn) {
      const requestId = reqBtn.getAttribute('data-approve-req');
      const decision = reqBtn.getAttribute('data-decision');
      try {
        const res = await window.CC_SHEETS_API.approveNoteRequest({ requestId, decision });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to update request.');
        CC_UTILS.showToast(`Note request ${requestId} ${decision}.`, 'success');
        loadAdminData();
      } catch (err) {
        CC_UTILS.showToast(err.message, 'warning');
      }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('refreshAdminBtn')?.addEventListener('click', loadAdminData);
    setTimeout(loadAdminData, 400);
  });
})();
