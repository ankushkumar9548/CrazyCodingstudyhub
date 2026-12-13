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
    if (!cfg || !cfg.isSheetsConfigured()) {
      setStatusBanner('warning', 'NOT CONFIGURED: Add your Google Apps Script URL in js/backend-config.js to connect the Admin Dashboard.');
      return;
    }

    const token = window.CC_AUTH?.getSessionToken();
    if (!token) {
      setStatusBanner('info', 'Please sign in with an authorized Admin account on Login page first.');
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

      const [payRes, reqRes, logRes, paidRes] = await Promise.all([
        window.CC_SHEETS_API.listAllPayments(),
        window.CC_SHEETS_API.listAllRequests(),
        window.CC_SHEETS_API.getAdminLogs(),
        window.CC_SHEETS_API.listPaidAccess()
      ]);

      renderPayments((payRes && payRes.ok && payRes.data) || []);
      renderRequests((reqRes && reqRes.ok && reqRes.data) || []);
      renderPaidUsers((paidRes && paidRes.ok && paidRes.data?.paidUsers) || []);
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
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-secondary py-3">No payment records yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(p => {
      const isPending = p.status === 'pending_verification';
      return `
      <tr>
        <td class="small">
          <div class="fw-bold">${esc(p.studentName || 'Student')}</div>
          <div class="text-secondary">${esc(p.email || '—')}</div>
          <div class="text-secondary" style="font-size:0.72rem;">UID: ${esc(p.uid)}</div>
        </td>
        <td class="small">${esc(p.noteTitle || p.type)}</td>
        <td class="small">
          <div class="fw-bold">₹${Number(p.amount) || 0}</div>
          <code class="small">${esc(p.utr)}</code>
        </td>
        <td class="small text-secondary">${esc(p.createdAt || '')}</td>
        <td>
          ${p.screenshotFileId ? `<button type="button" class="btn btn-sm btn-outline-info" data-view-screenshot="${esc(p.paymentId)}"><i class="bi bi-image me-1"></i>Preview</button>` : '<span class="small text-secondary">None</span>'}
        </td>
        <td>
          <span class="badge ${p.status === 'verified' ? 'bg-success' : p.status === 'rejected' ? 'bg-danger' : 'bg-warning text-dark'}">${esc(p.status)}</span>
          ${p.rejectionReason ? `<div class="small text-danger mt-1">${esc(p.rejectionReason)}</div>` : ''}
        </td>
        <td class="text-end">
          <button type="button" class="btn btn-sm btn-success me-1" data-verify-pay="${esc(p.paymentId)}" data-status="verified" ${isPending ? '' : 'disabled'}>Approve</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-reject-pay="${esc(p.paymentId)}" ${isPending ? '' : 'disabled'}>Reject</button>
        </td>
      </tr>
    `;
    }).join('');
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

  function renderPaidUsers(rows) {
    const tbody = document.getElementById('adminPaidUsersBody');
    if (!tbody) return;
    const esc = CC_UTILS.escapeHtml;
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-3">No paid access grants yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(g => {
      const isActive = (g.status || 'active') === 'active';
      return `
        <tr>
          <td class="small">
            <div class="fw-semibold">${esc(g.email || '—')}</div>
            <div class="text-secondary" style="font-size:0.72rem;">UID: ${esc(g.uid)}</div>
          </td>
          <td class="small">${esc(g.noteId)} · ${esc(g.noteTitle || '')}</td>
          <td class="small"><code>${esc(g.paymentId || '')}</code></td>
          <td><span class="badge ${isActive ? 'bg-success' : 'bg-danger'}">${esc(g.status || 'active')}</span></td>
          <td class="small text-secondary">${esc(g.expiresAt || 'Never')}</td>
          <td class="text-end">
            ${isActive ? `<button type="button" class="btn btn-sm btn-outline-danger" data-revoke-uid="${esc(g.uid)}" data-revoke-note="${esc(g.noteId)}">Revoke</button>` : '<span class="small text-secondary">Revoked</span>'}
          </td>
        </tr>
      `;
    }).join('');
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
    const shotBtn = e.target.closest('[data-view-screenshot]');
    if (shotBtn) {
      const paymentId = shotBtn.getAttribute('data-view-screenshot');
      const modalEl = document.getElementById('adminScreenshotModal');
      const bodyEl = document.getElementById('adminScreenshotBody');
      const titleEl = document.getElementById('adminScreenshotTitle');
      if (titleEl) titleEl.textContent = `Payment Screenshot (${paymentId})`;
      if (bodyEl) bodyEl.innerHTML = '<div class="py-4 text-secondary">Loading private screenshot...</div>';
      if (modalEl && window.bootstrap) bootstrap.Modal.getOrCreateInstance(modalEl).show();
      try {
        const res = await window.CC_SHEETS_API.getPaymentScreenshot(paymentId);
        if (!res || !res.ok || !res.data?.base64Data) {
          throw new Error((res && res.error) || 'Could not load screenshot.');
        }
        const safeMime = /^image\/(jpeg|png|webp)$/i.test(res.data.mimeType) ? res.data.mimeType : 'image/png';
        if (bodyEl) {
          bodyEl.innerHTML = `<img src="data:${safeMime};base64,${res.data.base64Data}" alt="Payment Proof" class="img-fluid rounded border" style="max-height:70vh;">`;
        }
      } catch (err) {
        if (bodyEl) bodyEl.innerHTML = `<div class="alert alert-danger mb-0">${CC_UTILS.escapeHtml(err.message)}</div>`;
      }
      return;
    }

    const rejectBtn = e.target.closest('[data-reject-pay]');
    if (rejectBtn) {
      const paymentId = rejectBtn.getAttribute('data-reject-pay');
      const idInput = document.getElementById('rejectPaymentIdInput');
      const reasonInput = document.getElementById('rejectReasonInput');
      if (idInput) idInput.value = paymentId;
      if (reasonInput) reasonInput.value = '';
      const modalEl = document.getElementById('adminRejectModal');
      if (modalEl && window.bootstrap) bootstrap.Modal.getOrCreateInstance(modalEl).show();
      return;
    }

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

    const revokeBtn = e.target.closest('[data-revoke-uid]');
    if (revokeBtn) {
      const uid = revokeBtn.getAttribute('data-revoke-uid');
      const noteId = revokeBtn.getAttribute('data-revoke-note');
      try {
        const res = await window.CC_SHEETS_API.revokePaidAccess({ uid, noteId });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to revoke access.');
        CC_UTILS.showToast(`Revoked ${noteId} for ${uid}.`, 'info');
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
    document.getElementById('adminGrantAccessForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const uid = document.getElementById('grantUidInput')?.value.trim();
      const noteId = document.getElementById('grantNoteIdInput')?.value.trim();
      const expiresDate = document.getElementById('grantExpiresInput')?.value.trim();
      if (!uid || !noteId) return;
      try {
        const res = await window.CC_SHEETS_API.grantPaidAccess({
          uid,
          noteId,
          expiresAt: expiresDate ? new Date(expiresDate + 'T23:59:59Z').toISOString() : ''
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to grant access.');
        CC_UTILS.showToast(`Granted ${noteId} to ${uid}.`, 'success');
        e.target.reset();
        loadAdminData();
      } catch (err) {
        CC_UTILS.showToast(err.message, 'warning');
      }
    });
    document.getElementById('adminRejectForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const paymentId = document.getElementById('rejectPaymentIdInput')?.value.trim();
      const rejectionReason = document.getElementById('rejectReasonInput')?.value.trim();
      if (!paymentId || !rejectionReason) {
        CC_UTILS.showToast('Rejection reason is required.', 'warning');
        return;
      }
      try {
        const res = await window.CC_SHEETS_API.verifyPayment({ paymentId, status: 'rejected', rejectionReason });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Failed to reject payment.');
        const modalEl = document.getElementById('adminRejectModal');
        if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();
        CC_UTILS.showToast(`Payment ${paymentId} rejected.`, 'info');
        loadAdminData();
      } catch (err) {
        CC_UTILS.showToast(err.message, 'warning');
      }
    });
    setTimeout(loadAdminData, 400);
  });
})();
