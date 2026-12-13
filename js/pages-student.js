/* ==========================================================================
   CrazyCoding Study Hub - Student Dashboard, Cart, Premium & Auth Controllers
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.subpage;
  if (page === 'dashboard') initDashboardPage();
  if (page === 'my-courses') initMyCoursesPage();
  if (page === 'saved-notes') initSavedNotesPage();
  if (page === 'downloads') initDownloadsPage();
  if (page === 'my-tests') initMyTestsPage();
  if (page === 'profile') initProfilePage();
  if (page === 'notifications') initNotificationsPage();
  if (page === 'cart') initCartPage();
  if (page === 'premium') initPremiumPage();
  if (page === 'login') initLoginPage();
  if (page === 'register') initRegisterPage();
  if (page === 'forgot-password') initForgotPage();
});

function initDashboardPage() {
  const state = CC_UTILS.getState();
  const el = (id) => document.getElementById(id);
  if (el('dashName')) el('dashName').textContent = state.user.name;
  if (el('dashMeta')) el('dashMeta').textContent = `${state.user.degree} · ${state.user.branch} · ${state.user.semester} · ${state.user.university}`;
  if (el('dashCourses')) el('dashCourses').textContent = state.stats.courses;
  if (el('dashDownloads')) el('dashDownloads').textContent = state.stats.downloads;
  if (el('dashSaved')) el('dashSaved').textContent = state.stats.savedNotesCount;
  if (el('dashTests')) el('dashTests').textContent = state.stats.testsTaken;

  const progEl = el('dashCoursesProgress');
  if (progEl) {
    progEl.innerHTML = Object.entries(state.courseProgress).map(([id, c]) => `
      <div class="d-flex align-items-center justify-content-between gap-3 py-3 border-bottom">
        <div class="flex-grow-1">
          <div class="fw-bold small">${CC_UTILS.escapeHtml(c.title)}</div>
          <div class="text-secondary" style="font-size:0.76rem;">${CC_UTILS.escapeHtml(c.unit)}</div>
          <div class="cc-progress-wrap mt-2">
            <div class="cc-progress-bar-bg"><div class="cc-progress-bar-fill" style="width:${c.percent}%;"></div></div>
            <span class="small fw-bold">${c.percent}%</span>
          </div>
        </div>
        <a href="video-player.html?id=${id}" class="btn btn-sm btn-cc-primary">Resume</a>
      </div>
    `).join('');
  }

  const paidWrap = el('dashPaidNotesWrap');
  if (paidWrap) {
    const esc = CC_UTILS.escapeHtml;
    const unlockedIds = state.unlockedNoteIds || [];
    const allRes = CC_UTILS.getAllResources();
    const approvedNotes = unlockedIds.map(id => allRes.find(r => r.id === id)).filter(Boolean);
    const payments = state.myPayments || [];

    const approvedHtml = approvedNotes.map(n => `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3 border border-success mb-2">
        <div>
          <span class="badge bg-success me-2">Approved</span>
          <span class="fw-bold small">${esc(n.title)}</span>
          <div class="text-secondary" style="font-size:0.75rem;">${esc(n.meta || '')}</div>
        </div>
        <div class="d-flex gap-2">
          <a href="pdf-viewer.html?id=${encodeURIComponent(n.id)}" class="btn btn-sm btn-cc-outline">View PDF</a>
          <button type="button" class="btn btn-sm btn-cc-primary" onclick="CC_UTILS.downloadNote('${esc(n.id)}')"><i class="bi bi-download me-1"></i>Download PDF</button>
        </div>
      </div>
    `).join('');

    const pendingOrRejectedHtml = payments
      .filter(p => p.status !== 'verified')
      .map(p => `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3 border mb-2" style="border-color: var(--cc-border) !important;">
          <div>
            <span class="badge ${p.status === 'rejected' ? 'bg-danger' : 'bg-warning text-dark'} me-2">${esc(p.status)}</span>
            <span class="fw-bold small">${esc(p.noteTitle || p.paymentId)}</span>
            <div class="text-secondary" style="font-size:0.75rem;">UTR: ${esc(p.utr)} · ₹${Number(p.amount) || 0}${p.rejectionReason ? ` · Reason: ${esc(p.rejectionReason)}` : ''}</div>
          </div>
          <span class="badge bg-secondary-subtle text-secondary"><i class="bi bi-lock-fill me-1"></i>Locked</span>
        </div>
      `).join('');

    paidWrap.innerHTML = (approvedHtml + pendingOrRejectedHtml) || '<div class="text-secondary small py-2">No paid note purchases yet. All 1,602 free notes are unlocked for you!</div>';
  }
}

function initMyCoursesPage() {
  const grid = document.getElementById('myCoursesGrid');
  if (!grid) return;
  const state = CC_UTILS.getState();
  const courses = CC_DATA.videos.filter(v => state.enrolledCourseIds.includes(v.id));
  grid.innerHTML = courses.map(c => {
    const prog = state.courseProgress[c.id]?.percent || 25;
    return `
      <div class="col-md-6 col-lg-4">
        ${CC_COMPONENTS.renderVideoCard(c)}
        <div class="cc-card p-3 mt-2">
          <div class="d-flex justify-content-between small fw-semibold mb-1"><span>Progress</span><span>${prog}%</span></div>
          <div class="cc-progress-bar-bg mb-2"><div class="cc-progress-bar-fill" style="width:${prog}%;"></div></div>
          <a href="video-player.html?id=${c.id}" class="btn btn-sm btn-cc-primary w-100">Continue Watching</a>
        </div>
      </div>
    `;
  }).join('');
}

function initSavedNotesPage() {
  const grid = document.getElementById('savedNotesGrid');
  if (!grid) return;
  const state = CC_UTILS.getState();
  const list = CC_UTILS.getAllResources().filter(n => state.savedNoteIds.includes(n.id));
  if (!list.length) {
    grid.innerHTML = `<div class="col-12"><div class="cc-card p-5 text-center text-secondary">You have no saved notes yet. <a href="notes.html" class="text-primary fw-semibold">Browse Notes Library</a></div></div>`;
    return;
  }
  grid.innerHTML = list.map(n => `<div class="col-lg-4 col-md-6">${CC_COMPONENTS.renderNoteCard(n, false)}</div>`).join('');
}

function initDownloadsPage() {
  const grid = document.getElementById('downloadsGrid');
  if (!grid) return;
  const state = CC_UTILS.getState();
  const list = CC_UTILS.getAllResources().filter(n => state.downloadedNoteIds.includes(n.id));
  if (!list.length) {
    grid.innerHTML = `<div class="col-12"><div class="cc-card p-5 text-center text-secondary">No downloads recorded yet.</div></div>`;
    return;
  }
  grid.innerHTML = list.map(n => `<div class="col-lg-4 col-md-6">${CC_COMPONENTS.renderNoteCard(n, false)}</div>`).join('');
}

function initMyTestsPage() {
  const tbody = document.getElementById('myTestsBody');
  if (!tbody) return;
  const state = CC_UTILS.getState();
  if (!state.testHistory.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-secondary py-4">No tests taken yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = state.testHistory.map(h => `
    <tr>
      <td class="fw-semibold">${CC_UTILS.escapeHtml(h.title)}</td>
      <td>${CC_UTILS.escapeHtml(h.date)}</td>
      <td class="fw-bold text-primary">${h.score} / ${h.total}</td>
      <td><span class="badge bg-success-subtle text-success">${h.accuracy}%</span></td>
      <td><a href="results.html?id=${h.testId}" class="btn btn-sm btn-cc-outline">Review</a></td>
    </tr>
  `).join('');
}

function initProfilePage() {
  const form = document.getElementById('profileForm');
  if (!form) return;
  const state = CC_UTILS.getState();
  const u = state.user;

  form.name.value = u.name;
  form.email.value = u.email;
  form.phone.value = u.phone || '';
  form.degree.value = u.degree;
  form.branch.value = u.branch;
  form.semester.value = u.semester;
  form.university.value = u.university;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = CC_UTILS.getState();
    s.user.name = form.name.value.trim() || s.user.name;
    s.user.email = form.email.value.trim() || s.user.email;
    s.user.phone = form.phone.value.trim();
    s.user.degree = form.degree.value;
    s.user.branch = form.branch.value;
    s.user.semester = form.semester.value;
    s.user.university = form.university.value;
    CC_UTILS.saveState(s);
    CC_COMPONENTS.renderNavbar('more');
    CC_UTILS.showToast('Profile updated successfully!', 'success');
  });
}

function initNotificationsPage() {
  const listEl = document.getElementById('notificationsList');
  const markBtn = document.getElementById('markAllReadBtn');
  if (!listEl) return;

  const render = () => {
    const state = CC_UTILS.getState();
    const items = state.notifications || [];
    listEl.innerHTML = items.map(n => `
      <a href="${CC_UTILS.resolveUrl(n.link)}" class="list-group-item list-group-item-action p-3 d-flex justify-content-between align-items-start ${n.unread ? 'bg-primary-subtle bg-opacity-10' : ''}">
        <div>
          <div class="fw-bold small">${n.unread ? '<span class="badge bg-primary me-2">New</span>' : ''}${CC_UTILS.escapeHtml(n.title)}</div>
          <div class="text-secondary small">${CC_UTILS.escapeHtml(n.desc)}</div>
        </div>
        <span class="text-muted" style="font-size:0.75rem;">${CC_UTILS.escapeHtml(n.time)}</span>
      </a>
    `).join('');
  };

  markBtn?.addEventListener('click', () => {
    const state = CC_UTILS.getState();
    state.notifications = (state.notifications || []).map(n => ({ ...n, unread: false }));
    CC_UTILS.saveState(state);
    CC_UTILS.updateHeaderBadges();
    render();
    CC_UTILS.showToast('All notifications marked as read.', 'info');
  });

  render();
}

function initQrUploader(imgId, inputId) {
  const imgEl = document.getElementById(imgId);
  const inputEl = document.getElementById(inputId);
  const savedQr = localStorage.getItem('cc_custom_qr_dataurl');
  const defaultQr = CC_UTILS.resolveUrl(CC_DATA.payment?.qrImage || 'assets/images/upi-qr.png');
  if (imgEl) imgEl.src = savedQr || defaultQr;

  inputEl?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { localStorage.setItem('cc_custom_qr_dataurl', reader.result); } catch (_) {}
      if (imgEl) imgEl.src = reader.result;
      CC_UTILS.showToast('Your custom QR code is now displayed!', 'success');
    };
    reader.readAsDataURL(file);
  });
}

function initCartPage() {
  const listEl = document.getElementById('cartItemsList');
  const totalEl = document.getElementById('cartTotal');
  const qrAmountEl = document.getElementById('cartQrAmount');
  const upiLinkEl = document.getElementById('cartUpiDeepLink');
  const waBtn = document.getElementById('cartWhatsappPayBtn');
  const utrInput = document.getElementById('cartUtrInput');
  const screenshotInput = document.getElementById('cartScreenshotInput');
  const screenshotPreview = document.getElementById('cartScreenshotPreview');
  const confirmBox = document.getElementById('cartSubmissionConfirm');
  const checkoutBtn = document.getElementById('cartCheckoutBtn');
  const unlockedWrap = document.getElementById('unlockedDownloadsWrap');
  const unlockedList = document.getElementById('unlockedDownloadsList');
  if (!listEl) return;

  const ALLOWED_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
  let isSubmittingPayment = false;

  const validateScreenshotFile = (file) => {
    if (!file) return 'Please upload your payment screenshot (JPG, JPEG, PNG, or WEBP).';
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || '');
    const mimeOk = ALLOWED_SCREENSHOT_TYPES.includes(file.type);
    if (!extOk || !mimeOk) {
      return 'Invalid file type. Only JPG, JPEG, PNG, and WEBP images are allowed.';
    }
    if (file.size > MAX_SCREENSHOT_BYTES) {
      return 'Screenshot exceeds 5 MB maximum file size.';
    }
    return '';
  };

  const readFileAsBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read screenshot file.'));
    reader.readAsDataURL(file);
  });

  screenshotInput?.addEventListener('change', () => {
    const file = screenshotInput.files && screenshotInput.files[0];
    if (!file) {
      if (screenshotPreview) screenshotPreview.textContent = 'Accepted: JPG, JPEG, PNG, WEBP · Max 5 MB';
      return;
    }
    const err = validateScreenshotFile(file);
    if (err) {
      CC_UTILS.showToast(err, 'warning');
      screenshotInput.value = '';
      if (screenshotPreview) screenshotPreview.textContent = 'Accepted: JPG, JPEG, PNG, WEBP · Max 5 MB';
      return;
    }
    if (screenshotPreview) {
      screenshotPreview.textContent = `Selected: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
    }
  });

  initQrUploader('cartQrImg', 'qrUploadInput');

  const renderUnlocked = () => {
    if (!unlockedWrap || !unlockedList) return;
    const state = CC_UTILS.getState();
    const unlockedIds = state.unlockedNoteIds || [];
    if (!unlockedIds.length) {
      unlockedWrap.classList.add('d-none');
      return;
    }
    const allRes = CC_UTILS.getAllResources();
    const unlockedItems = unlockedIds.map(id => allRes.find(r => r.id === id)).filter(Boolean);
    if (!unlockedItems.length) return;
    unlockedWrap.classList.remove('d-none');
    unlockedList.innerHTML = unlockedItems.map(n => `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3 bg-light border">
        <div>
          <div class="fw-bold text-dark">${CC_UTILS.escapeHtml(n.title)}</div>
          <div class="small text-secondary">${CC_UTILS.escapeHtml(n.meta)}</div>
        </div>
        <div class="d-flex gap-2">
          ${n.driveUrl ? `<a href="${CC_UTILS.escapeHtml(CC_UTILS.getDirectDownloadUrl(n.driveUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-cc-primary"><i class="bi bi-download me-1"></i>Download PDF</a>` : `<button type="button" class="btn btn-sm btn-cc-primary" onclick="CC_UTILS.downloadNote('${n.id}')"><i class="bi bi-download me-1"></i>Download PDF</button>`}
          <a href="pdf-viewer.html?id=${n.id}" class="btn btn-sm btn-cc-outline">View PDF</a>
        </div>
      </div>
    `).join('');
  };

  const render = () => {
    const state = CC_UTILS.getState();
    if (!state.cartItems.length) {
      listEl.innerHTML = `<div class="p-4 text-center text-secondary">Your cart is empty. <a href="notes.html" class="text-primary fw-semibold">Browse Study Library</a></div>`;
      if (totalEl) totalEl.textContent = '₹0';
      if (qrAmountEl) qrAmountEl.textContent = '₹0';
      renderUnlocked();
      return;
    }

    let total = 0;
    listEl.innerHTML = state.cartItems.map(item => {
      total += (item.price || 10);
      return `
        <div class="d-flex justify-content-between align-items-center py-3 border-bottom">
          <div>
            <div class="fw-bold">${CC_UTILS.escapeHtml(item.title)}</div>
            <div class="small text-secondary">${CC_UTILS.escapeHtml(item.meta)} · ${CC_UTILS.escapeHtml(item.type)}</div>
          </div>
          <div class="d-flex align-items-center gap-3">
            <span class="fw-bold text-primary">₹${item.price || 10}</span>
            <button class="btn btn-sm btn-outline-danger" data-remove="${item.id}"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      `;
    }).join('');

    if (totalEl) totalEl.textContent = `₹${total}`;
    if (qrAmountEl) qrAmountEl.textContent = `₹${total}`;
    if (upiLinkEl) {
      const upiId = CC_DATA.payment?.upiId || '9548457683@ptsbi';
      upiLinkEl.href = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('CrazyCoding Study Hub')}&am=${total}&cu=INR`;
    }
    if (waBtn) {
      const titles = state.cartItems.map(i => i.title).join(', ');
      const msg = encodeURIComponent(`Hi CrazyCoding, I paid ₹${total} via UPI QR for: ${titles}. Attaching screenshot.`);
      waBtn.href = `https://wa.me/${CC_DATA.payment?.whatsappDigits || '919568326772'}?text=${msg}`;
    }
    listEl.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        CC_UTILS.removeFromCart(btn.dataset.remove);
        render();
      });
    });
    renderUnlocked();
  };

  checkoutBtn?.addEventListener('click', async () => {
    if (isSubmittingPayment) return;
    const state = CC_UTILS.getState();
    if (!state.cartItems.length) {
      CC_UTILS.showToast('Your cart is empty.', 'warning');
      return;
    }
    const utr = (utrInput?.value || '').trim();
    if (utr.length < 6) {
      CC_UTILS.showToast('Please enter your UPI Transaction / UTR ID (at least 6 characters) after paying.', 'warning');
      utrInput?.focus();
      return;
    }

    const file = screenshotInput?.files && screenshotInput.files[0];
    const fileErr = validateScreenshotFile(file);
    if (fileErr) {
      CC_UTILS.showToast(fileErr, 'warning');
      screenshotInput?.focus();
      return;
    }

    if (!window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
      CC_UTILS.showToast('Backend not configured: Configure Google Apps Script URL in js/backend-config.js to submit payment proofs.', 'warning');
      return;
    }

    const totalAmount = state.cartItems.reduce((sum, i) => sum + (Number(i.price) || 10), 0);
    isSubmittingPayment = true;
    try {
      checkoutBtn.disabled = true;
      const base64Data = await readFileAsBase64(file);
      const res = await window.CC_SHEETS_API.recordPayment({
        type: 'note_purchase',
        utr,
        amount: totalAmount,
        items: state.cartItems.map(i => ({ id: i.id, title: i.title, price: i.price || 10 })),
        screenshot: {
          fileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
          base64Data
        }
      });
      if (!res || !res.ok) {
        CC_UTILS.showToast((res && res.error) || 'Please sign in first to submit payment for verification.', 'warning');
        return;
      }

      const paymentId = res.data?.paymentId || 'SUBMITTED';
      state.cartItems = [];
      CC_UTILS.saveState(state);
      CC_UTILS.updateHeaderBadges();
      if (utrInput) utrInput.value = '';
      if (screenshotInput) screenshotInput.value = '';
      if (screenshotPreview) screenshotPreview.textContent = 'Accepted: JPG, JPEG, PNG, WEBP · Max 5 MB';
      if (confirmBox) {
        confirmBox.classList.remove('d-none');
        confirmBox.innerHTML = `<strong>Payment Submitted (${CC_UTILS.escapeHtml(paymentId)})</strong><br>Status: <span class="badge bg-warning text-dark">pending_verification</span><br>UTR: <code>${CC_UTILS.escapeHtml(utr)}</code>. Access unlocks once an admin verifies your UPI transaction. You may also forward the screenshot via the WhatsApp button above.`;
      }
      CC_UTILS.showToast('Payment proof submitted (pending_verification).', 'success');
      render();
    } catch (err) {
      CC_UTILS.showToast(err.message || 'Payment submission failed.', 'warning');
    } finally {
      isSubmittingPayment = false;
      checkoutBtn.disabled = false;
    }
  });

  render();
}

function initPremiumPage() {
  const grid = document.getElementById('premiumPlansGrid');
  if (!grid) return;
  const state = CC_UTILS.getState();
  initQrUploader('premiumQrImg', 'premiumQrUploadInput');

  grid.innerHTML = CC_DATA.premiumPlans.map(p => `
    <div class="col-lg-4">
      <div class="cc-card p-4 h-100 d-flex flex-column justify-content-between ${p.popular ? 'border-primary shadow-md' : ''}">
        <div>
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="badge ${p.popular ? 'bg-primary' : 'bg-light text-dark border'}">${p.badge}</span>
            <i class="bi bi-award-fill text-warning fs-4"></i>
          </div>
          <h3 class="h4 fw-bold mb-1">${p.name}</h3>
          <div class="mb-3"><span class="h2 fw-bold text-primary">₹${p.price}</span> <span class="text-secondary small">${p.period}</span></div>
          <ul class="list-unstyled d-flex flex-column gap-2 mb-4 small">
            ${p.features.map(f => `<li><i class="bi bi-check-circle-fill text-success me-2"></i>${CC_UTILS.escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
        <button class="btn ${p.popular ? 'btn-cc-purple' : 'btn-cc-outline'} w-100" data-plan="${p.id}">
          ${state.user.isPremium && state.user.premiumPlan === p.id ? 'Active Demo Plan' : 'Select Demo Plan'}
        </button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('[data-plan]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
        CC_UTILS.showToast('Backend not configured: Configure Google Apps Script URL in js/backend-config.js to request Premium.', 'warning');
        return;
      }
      const planId = btn.dataset.plan;
      const planObj = CC_DATA.premiumPlans.find(p => p.id === planId);
      try {
        const res = await window.CC_SHEETS_API.recordSubscription({
          planId,
          amount: planObj ? planObj.price : 0,
          utr: ''
        });
        if (!res || !res.ok) {
          CC_UTILS.showToast((res && res.error) || 'Please sign in first to request a subscription.', 'warning');
          return;
        }
        CC_UTILS.showToast('Subscription request submitted (pending verification).', 'info');
      } catch (err) {
        CC_UTILS.showToast(err.message || 'Could not submit subscription request.', 'warning');
      }
    });
  });
}

function initLoginPage() {
  const form = document.getElementById('loginForm');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    try {
      await CC_AUTH.signInWithEmail(email, password);
      CC_UTILS.showToast('Signed in successfully!', 'success');
      setTimeout(() => { window.location.href = '../index.html'; }, 500);
    } catch (err) {
      CC_UTILS.showToast(err.message || 'Sign-in failed.', 'warning');
    }
  });

  CC_AUTH.initGoogleButton(
    'googleSignInBtnContainer',
    () => {
      CC_UTILS.showToast('Signed in with Google!', 'success');
      setTimeout(() => { window.location.href = '../index.html'; }, 500);
    },
    (err) => {
      CC_UTILS.showToast(err.message || 'Google sign-in failed.', 'warning');
    }
  );
}

function initRegisterPage() {
  const form = document.getElementById('registerForm');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.name.value.trim() || 'Student';
    const email = form.email.value.trim();
    const degree = form.degree.value;
    const password = form.password.value;
    try {
      await CC_AUTH.registerWithEmail({ name, email, password, degree });
      CC_UTILS.showToast('Account created & saved to Google Sheets!', 'success');
      setTimeout(() => { window.location.href = '../index.html'; }, 700);
    } catch (err) {
      CC_UTILS.showToast(err.message || 'Registration failed.', 'warning');
    }
  });

  CC_AUTH.initGoogleButton(
    'googleSignInBtnContainer',
    () => {
      CC_UTILS.showToast('Signed in with Google!', 'success');
      setTimeout(() => { window.location.href = '../index.html'; }, 500);
    },
    (err) => {
      CC_UTILS.showToast(err.message || 'Google sign-in failed.', 'warning');
    }
  );
}

function initForgotPage() {
  const form = document.getElementById('forgotForm');
  const confirmForm = document.getElementById('forgotConfirmForm');
  let targetEmail = '';

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    targetEmail = form.email.value.trim();
    try {
      const res = await CC_AUTH.requestPasswordReset(targetEmail);
      CC_UTILS.showToast(res.message || 'Reset code sent to ' + targetEmail, 'success');
      confirmForm?.classList.remove('d-none');
    } catch (err) {
      CC_UTILS.showToast(err.message || 'Could not send reset code.', 'warning');
    }
  });

  confirmForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('resetCodeInput')?.value.trim();
    const newPassword = document.getElementById('resetNewPasswordInput')?.value || '';
    const email = targetEmail || form?.email?.value.trim();
    try {
      await CC_AUTH.confirmPasswordReset(email, code, newPassword);
      CC_UTILS.showToast('Password updated! Please sign in with your new password.', 'success');
      setTimeout(() => { window.location.href = 'login.html'; }, 800);
    } catch (err) {
      CC_UTILS.showToast(err.message || 'Could not reset password.', 'warning');
    }
  });
}
