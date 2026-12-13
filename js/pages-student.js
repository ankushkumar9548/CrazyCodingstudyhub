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
  const list = CC_DATA.notes.filter(n => state.savedNoteIds.includes(n.id));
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
  const list = CC_DATA.notes.filter(n => state.downloadedNoteIds.includes(n.id));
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
  const checkoutBtn = document.getElementById('cartCheckoutBtn');
  const unlockedWrap = document.getElementById('unlockedDownloadsWrap');
  const unlockedList = document.getElementById('unlockedDownloadsList');
  if (!listEl) return;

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

  checkoutBtn?.addEventListener('click', () => {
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

    const paidIds = state.cartItems.map(i => i.id);
    const payTargetId = CC_UTILS.getQueryParam('pay');
    const primaryDownloadId = (payTargetId && paidIds.includes(payTargetId)) ? payTargetId : paidIds[0];

    state.unlockedNoteIds = Array.from(new Set([...(state.unlockedNoteIds || []), ...paidIds]));
    state.cartItems = [];
    CC_UTILS.saveState(state);
    CC_UTILS.updateHeaderBadges();
    if (utrInput) utrInput.value = '';
    CC_UTILS.showToast('Payment verified! Starting your PDF download...', 'success');
    render();
    unlockedWrap?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (primaryDownloadId) {
      CC_UTILS.downloadNote(primaryDownloadId);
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
    btn.addEventListener('click', () => {
      const s = CC_UTILS.getState();
      s.user.isPremium = true;
      s.user.premiumPlan = btn.dataset.plan;
      CC_UTILS.saveState(s);
      CC_UTILS.showToast('Demo Mode: Premium preview unlocked locally (no real charge made).', 'success');
      initPremiumPage();
    });
  });
}

function initLoginPage() {
  const form = document.getElementById('loginForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = true;
    if (email) state.user.email = email;
    CC_UTILS.saveState(state);
    CC_UTILS.showToast('Demo session signed in locally!', 'success');
    setTimeout(() => { window.location.href = '../index.html'; }, 600);
  });
}

function initRegisterPage() {
  const form = document.getElementById('registerForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const state = CC_UTILS.getState();
    state.user.isLoggedIn = true;
    state.user.name = form.name.value.trim() || 'Student';
    state.user.email = form.email.value.trim();
    state.user.degree = form.degree.value;
    CC_UTILS.saveState(state);
    CC_UTILS.showToast('Demo account created locally! Redirecting...', 'success');
    setTimeout(() => { window.location.href = '../index.html'; }, 700);
  });
}

function initForgotPage() {
  const form = document.getElementById('forgotForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    CC_UTILS.showToast('Demo Mode: Password reset instructions simulated for ' + form.email.value, 'info');
  });
}
