/* ==========================================================================
   CrazyCoding Study Hub - Reusable HTML Components (Header, Footer, Cards)
   ========================================================================== */

window.CC_COMPONENTS = (function () {
  function renderNavbar(activeKey = 'home') {
    const mount = document.getElementById('ccNavbarMount');
    if (!mount) return;
    const u = CC_UTILS;
    const state = u.getState();
    const user = state.user;
    const avatarSrc = u.resolveUrl(user.avatar || 'assets/images/student-avatar.jpg');
    const navLink = (key, label, href) => `<a href="${u.resolveUrl(href)}" class="cc-nav-link ${activeKey === key ? 'active' : ''}">${label}</a>`;

    mount.innerHTML = `
      <header class="cc-navbar">
        <div class="cc-container cc-navbar-inner">
          <div class="d-flex align-items-center gap-2">
            <button class="btn d-lg-none p-1 border-0 text-dark" type="button" data-bs-toggle="offcanvas" data-bs-target="#ccMobileDrawer" aria-label="Open menu">
              <i class="bi bi-list fs-3"></i>
            </button>
            <a href="${u.resolveUrl('index.html')}" class="cc-brand">
              <div class="cc-brand-logo">&lt;/&gt;</div>
              <div class="cc-brand-text-wrap">
                <span class="cc-brand-name">Crazy<span>Coding</span></span>
                <span class="cc-study-badge">Study Hub</span>
              </div>
            </a>
          </div>

          <nav class="d-none d-lg-flex align-items-center" aria-label="Primary Navigation">
            <ul class="cc-nav-links">
              <li>${navLink('home', 'Home', 'index.html')}</li>
              <li>${navLink('universities', 'Universities', 'pages/universities.html')}</li>
              <li class="dropdown">
                <a href="#" class="cc-nav-link dropdown-toggle ${activeKey === 'degrees' ? 'active' : ''}" data-bs-toggle="dropdown" aria-expanded="false">Degrees</a>
                <ul class="dropdown-menu cc-dropdown-menu">
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/degrees.html')}"><i class="bi bi-grid-fill text-primary"></i> All Degrees</a></li>
                  <li><hr class="dropdown-divider my-1"></li>
                  ${CC_DATA.degrees.map(d => `<li><a class="dropdown-item" href="${u.resolveUrl('pages/degree-details.html?id=' + d.id)}"><i class="bi ${d.icon} text-primary"></i> ${d.name} – ${d.subtitle}</a></li>`).join('')}
                </ul>
              </li>
              <li>${navLink('subjects', 'Subjects', 'pages/subjects.html')}</li>
              <li class="dropdown">
                <a href="#" class="cc-nav-link dropdown-toggle ${activeKey === 'notes' ? 'active' : ''}" data-bs-toggle="dropdown" aria-expanded="false">Notes</a>
                <ul class="dropdown-menu cc-dropdown-menu">
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/notes.html')}"><i class="bi bi-file-earmark-pdf-fill text-danger"></i> Notes Library</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/pyq.html')}"><i class="bi bi-journal-text text-primary"></i> Previous Year Papers</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/saved-notes.html')}"><i class="bi bi-bookmark-fill text-purple"></i> Saved Notes</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/downloads.html')}"><i class="bi bi-download text-success"></i> Downloads</a></li>
                </ul>
              </li>
              <li class="dropdown">
                <a href="#" class="cc-nav-link dropdown-toggle ${activeKey === 'tests' ? 'active' : ''}" data-bs-toggle="dropdown" aria-expanded="false">Tests</a>
                <ul class="dropdown-menu cc-dropdown-menu">
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/tests.html')}"><i class="bi bi-ui-checks-grid text-purple"></i> MCQ Tests</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/my-tests.html')}"><i class="bi bi-trophy-fill text-warning"></i> My Test History</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/results.html')}"><i class="bi bi-bar-chart-fill text-primary"></i> Latest Results</a></li>
                </ul>
              </li>
              <li class="dropdown">
                <a href="#" class="cc-nav-link dropdown-toggle ${activeKey === 'more' ? 'active' : ''}" data-bs-toggle="dropdown" aria-expanded="false">More</a>
                <ul class="dropdown-menu cc-dropdown-menu">
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/study-tools.html')}"><i class="bi bi-tools text-info"></i> Study Tools &amp; Planner</a></li>
                  <li><button type="button" class="dropdown-item" data-open-donate="true"><i class="bi bi-heart-fill text-danger"></i> Support / Donate (UPI)</button></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/videos.html')}"><i class="bi bi-play-btn-fill text-danger"></i> Video Lectures</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/dashboard.html')}"><i class="bi bi-speedometer2 text-primary"></i> Student Dashboard</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/admin.html')}"><i class="bi bi-shield-lock-fill text-danger"></i> Admin Dashboard</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/my-courses.html')}"><i class="bi bi-collection-play-fill text-primary"></i> My Courses</a></li>
                  <li><a class="dropdown-item" href="${u.resolveUrl('pages/premium.html')}"><i class="bi bi-award-fill text-warning"></i> Premium Membership</a></li>
                </ul>
              </li>
            </ul>
          </nav>

          <div class="cc-nav-search d-none d-md-block">
            <i class="bi bi-search search-icon"></i>
            <input type="search" id="ccNavSearchInput" placeholder="Search notes, subjects, tests..." autocomplete="off" aria-label="Search study hub">
            <div id="ccNavSearchDropdown" class="cc-search-results-dropdown"></div>
          </div>

          <div class="cc-nav-actions">
            <button type="button" id="ccThemeToggle" class="cc-icon-btn" title="Toggle Dark/Light Theme" aria-label="Toggle Theme">
              <i class="bi bi-sun-fill"></i>
            </button>
            <button type="button" id="ccMobileSearchBtn" class="cc-icon-btn d-md-none" title="Search" aria-label="Search">
              <i class="bi bi-search"></i>
            </button>
            <a href="${u.resolveUrl('pages/cart.html')}" class="cc-icon-btn" title="Shopping Cart" aria-label="Shopping Cart">
              <i class="bi bi-cart3"></i>
              <span id="ccCartBadge" class="cc-badge-count">0</span>
            </a>
            <a href="${u.resolveUrl('pages/notifications.html')}" class="cc-icon-btn" title="Notifications" aria-label="Notifications">
              <i class="bi bi-bell"></i>
              <span id="ccNotifBadge" class="cc-badge-count">0</span>
            </a>
            <div class="dropdown">
              <button class="cc-avatar-btn dropdown-toggle position-relative" data-bs-toggle="dropdown" aria-expanded="false" title="${u.escapeHtml(user.name)}">
                <img src="${avatarSrc}" alt="${u.escapeHtml(user.name)}">
                <span class="cc-online-dot" aria-hidden="true"></span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end cc-dropdown-menu">
                <li class="px-3 py-2">
                  <div class="fw-bold small">${u.escapeHtml(user.name)}</div>
                  <div class="text-secondary" style="font-size:0.75rem;">${u.escapeHtml(user.degree)} · ${u.escapeHtml(user.branch)} ${user.isPremium ? '<span class="badge bg-warning text-dark ms-1">PRO</span>' : ''}</div>
                </li>
                <li><hr class="dropdown-divider my-1"></li>
                <li><a class="dropdown-item" href="${u.resolveUrl('pages/dashboard.html')}"><i class="bi bi-speedometer2"></i> Student Dashboard</a></li>
                <li><a class="dropdown-item" href="${u.resolveUrl('pages/profile.html')}"><i class="bi bi-person-circle"></i> Student Profile</a></li>
                <li><a class="dropdown-item" href="${u.resolveUrl('pages/saved-notes.html')}"><i class="bi bi-bookmark-fill"></i> Saved Notes</a></li>
                <li><a class="dropdown-item" href="${u.resolveUrl('pages/premium.html')}"><i class="bi bi-award-fill text-warning"></i> Upgrade to Premium</a></li>
                <li><hr class="dropdown-divider my-1"></li>
                <li><a class="dropdown-item text-danger" href="${u.resolveUrl('pages/login.html')}"><i class="bi bi-box-arrow-right"></i> ${user.isLoggedIn ? 'Switch / Logout' : 'Login'}</a></li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      <div class="offcanvas offcanvas-start" tabindex="-1" id="ccMobileDrawer" aria-labelledby="ccMobileDrawerLabel">
        <div class="offcanvas-header border-bottom">
          <div class="cc-brand" id="ccMobileDrawerLabel">
            <div class="cc-brand-logo">&lt;/&gt;</div>
            <div class="cc-brand-text-wrap">
              <span class="cc-brand-name">Crazy<span>Coding</span></span>
              <span class="cc-study-badge">Study Hub</span>
            </div>
          </div>
          <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column gap-2">
          <form class="mb-2" onsubmit="event.preventDefault(); const q=this.querySelector('input').value.trim(); if(q) window.location.href='${u.resolveUrl('pages/notes.html')}?q='+encodeURIComponent(q);">
            <div class="input-group">
              <input type="search" class="form-control" placeholder="Search notes, subjects...">
              <button class="btn btn-primary" type="submit"><i class="bi bi-search"></i></button>
            </div>
          </form>
          <a href="${u.resolveUrl('index.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-house-door me-2 text-primary"></i>Home</a>
          <a href="${u.resolveUrl('pages/universities.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-building me-2 text-primary"></i>Universities</a>
          <a href="${u.resolveUrl('pages/degrees.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-mortarboard me-2 text-primary"></i>Degrees</a>
          <a href="${u.resolveUrl('pages/subjects.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-journal-code me-2 text-primary"></i>Subjects</a>
          <a href="${u.resolveUrl('pages/notes.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-file-earmark-pdf me-2 text-danger"></i>Notes Library</a>
          <a href="${u.resolveUrl('pages/pyq.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-journal-text me-2 text-primary"></i>PYQ Papers</a>
          <a href="${u.resolveUrl('pages/videos.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-play-circle me-2 text-danger"></i>Video Lectures</a>
          <a href="${u.resolveUrl('pages/tests.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-ui-checks-grid me-2 text-purple"></i>MCQ Tests</a>
          <a href="${u.resolveUrl('pages/study-tools.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-tools me-2 text-info"></i>Study Tools &amp; Planner</a>
          <button type="button" class="btn btn-light text-start fw-semibold" data-open-donate="true" data-bs-dismiss="offcanvas"><i class="bi bi-heart-fill me-2 text-danger"></i>Support / Donate (UPI)</button>
          <hr class="my-1">
          <a href="${u.resolveUrl('pages/dashboard.html')}" class="btn btn-light text-start fw-semibold"><i class="bi bi-speedometer2 me-2 text-primary"></i>Dashboard</a>
          <a href="${u.resolveUrl('pages/premium.html')}" class="btn btn-cc-purple mt-2"><i class="bi bi-crown-fill"></i> Upgrade to Premium</a>
        </div>
      </div>
    `;

    u.updateHeaderBadges();
    if (window.CC_SEARCH) {
      CC_SEARCH.attachLiveSearch(document.getElementById('ccNavSearchInput'), document.getElementById('ccNavSearchDropdown'));
    }
    const mobileSearchBtn = document.getElementById('ccMobileSearchBtn');
    mobileSearchBtn?.addEventListener('click', () => {
      const heroInput = document.getElementById('heroSearchInput');
      if (heroInput) {
        heroInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => heroInput.focus(), 250);
      } else {
        window.location.href = u.resolveUrl('pages/notes.html');
      }
    });

    const themeBtn = document.getElementById('ccThemeToggle');
    const applyTheme = (theme) => {
      if (theme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        if (themeBtn) themeBtn.innerHTML = '<i class="bi bi-moon-stars-fill"></i>';
      } else {
        document.body.setAttribute('data-theme', 'dark');
        if (themeBtn) themeBtn.innerHTML = '<i class="bi bi-sun-fill"></i>';
      }
    };
    const savedTheme = localStorage.getItem('cc_theme') || 'dark';
    applyTheme(savedTheme);
    themeBtn?.addEventListener('click', () => {
      const next = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      localStorage.setItem('cc_theme', next);
      applyTheme(next);
    });
  }

  function renderSocialSection() {
    const s = CC_DATA.social;
    const u = CC_UTILS;
    return `
      <section class="cc-social-section" aria-label="Connect with CrazyCoding">
        <div class="cc-container">
          <div class="cc-social-banner">
            <div class="row align-items-center g-4">
              <div class="col-lg-6">
                <span class="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
                  <i class="bi bi-people-fill me-1"></i>Official ${u.escapeHtml(s.brandName)} Community
                </span>
                <h2 class="h4 fw-bold mb-1">Connect with <span class="text-gradient">${u.escapeHtml(s.brandName)}</span></h2>
                <p class="text-secondary small mb-3">
                  Follow us on Instagram for daily coding tips, exam updates &amp; free notes, or message us directly on WhatsApp.
                </p>
                <div class="d-flex flex-wrap gap-2">
                  <a href="${s.instagramPrimaryUrl}" target="_blank" rel="noopener noreferrer" class="cc-social-pill" data-social-action="instagram" data-handle="${u.escapeHtml(s.instagramPrimary)}">
                    <i class="bi bi-instagram text-danger"></i>
                    <span>@${u.escapeHtml(s.instagramPrimary)}</span>
                  </a>
                  <a href="${s.instagramAlternateUrl}" target="_blank" rel="noopener noreferrer" class="cc-social-pill" data-social-action="instagram-alt" data-handle="${u.escapeHtml(s.instagramAlternate)}">
                    <i class="bi bi-instagram text-purple"></i>
                    <span>@${u.escapeHtml(s.instagramAlternate)}</span>
                  </a>
                  <button type="button" class="cc-social-pill" data-social-action="copy-phone" title="Copy Contact Number">
                    <i class="bi bi-telephone-fill text-primary"></i>
                    <span>${u.escapeHtml(s.contactInternational)}</span>
                    <i class="bi bi-copy text-secondary ms-1"></i>
                  </button>
                </div>
              </div>
              <div class="col-lg-6">
                <div class="d-flex flex-wrap justify-content-lg-end gap-2">
                  <button type="button" class="btn-cc-instagram" data-social-action="instagram">
                    <i class="bi bi-instagram"></i> Instagram
                  </button>
                  <button type="button" class="btn-cc-whatsapp" data-social-action="whatsapp">
                    <i class="bi bi-whatsapp"></i> WhatsApp
                  </button>
                  <button type="button" class="btn-cc-contact" data-social-action="copy-phone">
                    <i class="bi bi-telephone-fill"></i> Contact Us
                  </button>
                  <button type="button" class="btn-cc-follow" data-social-action="follow">
                    <i class="bi bi-person-plus-fill"></i> Follow CrazyCoding
                  </button>
                  <button type="button" class="btn btn-warning fw-bold rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2" data-open-donate="true">
                    <i class="bi bi-heart-fill text-danger"></i> Support / Donate
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function bindSocialHandlers() {
    if (window.__ccSocialBound) return;
    window.__ccSocialBound = true;

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-social-action]');
      if (!btn) return;
      const action = btn.dataset.socialAction;
      const s = CC_DATA.social;

      if (action === 'instagram' || action === 'follow') {
        if (btn.tagName !== 'A') {
          window.open(s.instagramPrimaryUrl, '_blank', 'noopener,noreferrer');
        }
        CC_UTILS.showToast(`Opening ${s.brandName} Instagram (@${s.instagramPrimary})`, 'info');
      } else if (action === 'instagram-alt') {
        if (btn.tagName !== 'A') {
          window.open(s.instagramAlternateUrl, '_blank', 'noopener,noreferrer');
        }
        CC_UTILS.showToast(`Opening ${s.brandName} Instagram (@${s.instagramAlternate})`, 'info');
      } else if (action === 'whatsapp') {
        window.open(s.whatsappUrl, '_blank', 'noopener,noreferrer');
        CC_UTILS.showToast(`Opening WhatsApp chat (${s.contactInternational})`, 'success');
      } else if (action === 'copy-phone') {
        const text = s.contactInternational;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            CC_UTILS.showToast(`Contact number copied: ${text}`, 'success');
          }).catch(() => {
            CC_UTILS.showToast(`Contact ${s.brandName}: ${text}`, 'info');
          });
        } else {
          CC_UTILS.showToast(`Contact ${s.brandName}: ${text}`, 'info');
        }
      }
    });
  }

  function renderFooter() {
    const mount = document.getElementById('ccFooterMount');
    if (!mount) return;
    const u = CC_UTILS;
    const s = CC_DATA.social;
    mount.innerHTML = `
      ${renderSocialSection()}
      <footer class="cc-footer">
        <div class="cc-container">
          <div class="row g-4">
            <div class="col-lg-4 col-md-6">
              <div class="cc-brand mb-2">
                <div class="cc-brand-logo">&lt;/&gt;</div>
                <div class="cc-brand-text-wrap">
                  <span class="cc-brand-name">Crazy<span>Coding</span></span>
                  <span class="cc-study-badge">Study Hub</span>
                </div>
              </div>
              <p class="text-secondary small mb-3" style="max-width:320px;">
                India's Premium Study Platform. One Platform. All Degrees. All Subjects. Curated PDF notes, solved PYQs, HD video lectures, and MCQ mock tests.
              </p>
              <div class="d-flex flex-wrap gap-2">
                <a href="${s.instagramPrimaryUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-cc-instagram rounded-pill px-3" data-social-action="instagram"><i class="bi bi-instagram"></i> @${u.escapeHtml(s.instagramPrimary)}</a>
                <button type="button" class="btn btn-sm btn-cc-whatsapp rounded-pill px-3" data-social-action="whatsapp"><i class="bi bi-whatsapp"></i> WhatsApp</button>
              </div>
            </div>
            <div class="col-lg-2 col-6">
              <div class="cc-footer-title">Academics</div>
              <ul class="cc-footer-links">
                <li><a href="${u.resolveUrl('pages/universities.html')}">Universities</a></li>
                <li><a href="${u.resolveUrl('pages/degrees.html')}">All Degrees</a></li>
                <li><a href="${u.resolveUrl('pages/subjects.html')}">Subjects &amp; Syllabus</a></li>
                <li><a href="${u.resolveUrl('pages/notes.html')}">Notes Library</a></li>
                <li><a href="${u.resolveUrl('pages/pyq.html')}">PYQ Papers</a></li>
              </ul>
            </div>
            <div class="col-lg-3 col-6">
              <div class="cc-footer-title">Learning Tools</div>
              <ul class="cc-footer-links">
                <li><a href="${u.resolveUrl('pages/videos.html')}">Video Lectures</a></li>
                <li><a href="${u.resolveUrl('pages/tests.html')}">Online MCQ Tests</a></li>
                <li><a href="${u.resolveUrl('pages/dashboard.html')}">Student Dashboard</a></li>
                <li><a href="${u.resolveUrl('pages/saved-notes.html')}">Saved Notes</a></li>
                <li><a href="${u.resolveUrl('pages/downloads.html')}">My Downloads</a></li>
              </ul>
            </div>
            <div class="col-lg-3 col-md-6">
              <div class="cc-footer-title">Connect &amp; Contact</div>
              <ul class="cc-footer-links">
                <li><a href="${s.instagramPrimaryUrl}" target="_blank" rel="noopener noreferrer" data-social-action="instagram"><i class="bi bi-instagram me-1 text-danger"></i> Instagram: @${u.escapeHtml(s.instagramPrimary)}</a></li>
                <li><a href="${s.instagramAlternateUrl}" target="_blank" rel="noopener noreferrer" data-social-action="instagram-alt"><i class="bi bi-instagram me-1 text-purple"></i> Alternate: @${u.escapeHtml(s.instagramAlternate)}</a></li>
                <li><a href="${s.whatsappUrl}" target="_blank" rel="noopener noreferrer" data-social-action="whatsapp"><i class="bi bi-whatsapp me-1 text-success"></i> WhatsApp: ${u.escapeHtml(s.contactInternational)}</a></li>
                <li><button type="button" class="btn btn-link p-0 text-secondary text-decoration-none small" data-social-action="copy-phone"><i class="bi bi-telephone-fill me-1 text-primary"></i> Call / Copy: ${u.escapeHtml(s.contactInternational)}</button></li>
                <li><button type="button" class="btn btn-link p-0 text-warning text-decoration-none small fw-semibold" data-open-donate="true"><i class="bi bi-heart-fill me-1 text-danger"></i> Voluntary Donation (UPI)</button></li>
              </ul>
            </div>
          </div>
          <div class="border-top mt-4 pt-3 d-flex flex-wrap justify-content-between align-items-center gap-2 text-secondary" style="font-size:0.8rem;">
            <span>© 2026 ${u.escapeHtml(s.brandName)} Study Hub. All rights reserved.</span>
            <span>Follow @${u.escapeHtml(s.instagramPrimary)} · WhatsApp ${u.escapeHtml(s.contactInternational)}</span>
          </div>
        </div>
      </footer>
      ${renderMobileBottomNav()}
    `;
    bindSocialHandlers();
    ensureDonateModal();
  }

  function ensureDonateModal() {
    if (document.getElementById('ccDonateModal')) return;
    const u = CC_UTILS;
    const upiId = '9548457683@ptsbi';
    const qrSrc = u.resolveUrl('assets/images/upi-qr.png');
    const modalWrap = document.createElement('div');
    modalWrap.innerHTML = `
      <div class="modal fade" id="ccDonateModal" tabindex="-1" aria-labelledby="ccDonateModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg" style="background: var(--cc-surface, #111827); color: var(--cc-text, #f8fafc); border: 1px solid var(--cc-border, rgba(255,255,255,0.12)) !important;">
            <div class="modal-header border-bottom" style="border-color: var(--cc-border, rgba(255,255,255,0.1)) !important;">
              <div>
                <h5 class="modal-title fw-bold mb-0" id="ccDonateModalLabel">
                  <i class="bi bi-heart-fill text-danger me-2"></i>Support CrazyCoding Study Hub
                </h5>
                <div class="small text-secondary">100% Voluntary Contribution · All Notes Stay Free Forever</div>
              </div>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body text-center p-4">
              <p class="small text-secondary mb-3">
                Agar humare free notes, PYQs aur lectures ne aapki help ki hai, toh aap apni marzi se chhota sa support kar sakte hain.
              </p>

              <div class="d-flex flex-wrap justify-content-center gap-2 mb-3" id="ccDonateAmountChips">
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 cc-donate-chip" data-amount="10">₹10</button>
                <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 cc-donate-chip active" data-amount="20">₹20</button>
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 cc-donate-chip" data-amount="50">₹50</button>
                <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 cc-donate-chip" data-amount="100">₹100</button>
                <input type="number" min="1" max="50000" id="ccDonateCustomAmount" class="form-control form-control-sm text-center" style="width: 95px;" value="20" aria-label="Custom donation amount in INR">
              </div>

              <div class="bg-white p-3 rounded-4 d-inline-block shadow-sm mb-3">
                <img src="${qrSrc}" alt="Paytm UPI QR Code for 9548457683@ptsbi" style="width: 200px; height: auto; max-width: 100%; border-radius: 10px;">
              </div>

              <div class="d-flex align-items-center justify-content-center gap-2 mb-3">
                <code class="px-3 py-1 rounded-pill bg-dark text-info border border-secondary-subtle">${upiId}</code>
                <button type="button" class="btn btn-sm btn-outline-info rounded-pill" id="ccCopyUpiBtn">
                  <i class="bi bi-copy me-1"></i>Copy UPI ID
                </button>
              </div>

              <div class="d-grid gap-2 mb-3">
                <a id="ccUpiPayLink" href="upi://pay?pa=${encodeURIComponent(upiId)}&pn=CrazyCoding%20Study%20Hub&am=20&cu=INR&tn=Voluntary%20Support" class="btn btn-cc-primary fw-bold">
                  <i class="bi bi-phone me-1"></i>Pay ₹20 via UPI App (Paytm / GPay / PhonePe)
                </a>
              </div>

              <form id="ccDonateThanksForm" class="text-start p-3 rounded-3 border" style="border-color: var(--cc-border, rgba(255,255,255,0.1)) !important; background: rgba(255,255,255,0.03);">
                <div class="small fw-semibold mb-2">Already donated? Add your name to our Supporters Wall (optional):</div>
                <div class="row g-2">
                  <div class="col-7">
                    <input type="text" id="ccDonorNameInput" class="form-control form-control-sm" placeholder="Your Name (e.g. Rahul)" required>
                  </div>
                  <div class="col-5 d-grid">
                    <button type="submit" class="btn btn-sm btn-success fw-semibold">I Supported ❤️</button>
                  </div>
                </div>
                <div id="ccSupportersWall" class="mt-2 small text-secondary"></div>
              </form>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalWrap.firstElementChild);
    bindDonateHandlers(upiId);
  }

  function bindDonateHandlers(upiId) {
    if (window.__ccDonateBound) return;
    window.__ccDonateBound = true;

    const SUPPORTERS_KEY = 'cc_voluntary_supporters_v1';

    function updateUpiAmount(amt) {
      const val = Math.max(1, parseInt(amt, 10) || 20);
      const input = document.getElementById('ccDonateCustomAmount');
      const link = document.getElementById('ccUpiPayLink');
      if (input) input.value = val;
      if (link) {
        link.href = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=CrazyCoding%20Study%20Hub&am=${val}&cu=INR&tn=Voluntary%20Support`;
        link.innerHTML = `<i class="bi bi-phone me-1"></i>Pay ₹${val} via UPI App (Paytm / GPay / PhonePe)`;
      }
      document.querySelectorAll('.cc-donate-chip').forEach(ch => {
        const isMatch = Number(ch.dataset.amount) === val;
        ch.classList.toggle('btn-primary', isMatch);
        ch.classList.toggle('active', isMatch);
        ch.classList.toggle('btn-outline-primary', !isMatch);
      });
    }

    function renderSupporters() {
      const wall = document.getElementById('ccSupportersWall');
      if (!wall) return;
      let items = [];
      try {
        items = JSON.parse(localStorage.getItem(SUPPORTERS_KEY) || '[]');
      } catch { items = []; }
      if (!items.length) {
        wall.innerHTML = '';
        return;
      }
      const esc = CC_UTILS.escapeHtml;
      wall.innerHTML = '<div class="mt-2 pt-2 border-top" style="border-color: var(--cc-border) !important;">Recent Supporters: ' +
        items.slice(0, 5).map(s => `<span class="badge bg-success-subtle text-success me-1">${esc(s.name)} (₹${Number(s.amount) || 20})</span>`).join('') +
        '</div>';
    }

    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-donate]');
      if (openBtn) {
        e.preventDefault();
        renderSupporters();
        const modalEl = document.getElementById('ccDonateModal');
        if (modalEl && window.bootstrap) {
          bootstrap.Modal.getOrCreateInstance(modalEl).show();
        }
        return;
      }

      const chip = e.target.closest('.cc-donate-chip');
      if (chip) {
        updateUpiAmount(chip.dataset.amount);
        return;
      }

      if (e.target.closest('#ccCopyUpiBtn')) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(upiId).then(() => {
            CC_UTILS.showToast(`UPI ID copied: ${upiId}`, 'success');
          }).catch(() => {
            CC_UTILS.showToast(`UPI ID: ${upiId}`, 'info');
          });
        } else {
          CC_UTILS.showToast(`UPI ID: ${upiId}`, 'info');
        }
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'ccDonateCustomAmount') {
        updateUpiAmount(e.target.value);
      }
    });

    document.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'ccDonateThanksForm') {
        e.preventDefault();
        const nameInput = document.getElementById('ccDonorNameInput');
        const amtInput = document.getElementById('ccDonateCustomAmount');
        const name = nameInput ? nameInput.value.trim() : '';
        const amount = Math.max(1, parseInt(amtInput ? amtInput.value : '20', 10) || 20);
        if (!name) return;
        let items = [];
        try {
          items = JSON.parse(localStorage.getItem(SUPPORTERS_KEY) || '[]');
        } catch { items = []; }
        items.unshift({ name, amount, date: new Date().toISOString() });
        try {
          localStorage.setItem(SUPPORTERS_KEY, JSON.stringify(items.slice(0, 20)));
        } catch { /* ignore */ }
        if (nameInput) nameInput.value = '';
        renderSupporters();
        CC_UTILS.showToast(`Thank you ${name} for supporting CrazyCoding Study Hub! ❤️`, 'success');
      }
    });
  }

  function renderMobileBottomNav() {
    const u = CC_UTILS;
    const page = document.body.dataset.page || 'home';
    const subpage = document.body.dataset.subpage || '';
    const activeTab =
      page === 'home' ? 'home' :
      (subpage === 'videos' || subpage === 'video-course' || subpage === 'video-player') ? 'courses' :
      (page === 'tests' || subpage === 'tests' || subpage === 'test-interface' || subpage === 'results') ? 'tests' :
      (subpage === 'downloads') ? 'downloads' :
      (subpage === 'dashboard' || subpage === 'profile') ? 'profile' : '';

    const items = [
      { id: 'home', label: 'Home', icon: 'bi-house-door', activeIcon: 'bi-house-door-fill', href: 'index.html' },
      { id: 'courses', label: 'Courses', icon: 'bi-play-circle', activeIcon: 'bi-play-circle-fill', href: 'pages/videos.html' },
      { id: 'tests', label: 'Tests', icon: 'bi-clipboard-check', activeIcon: 'bi-clipboard-check-fill', href: 'pages/tests.html' },
      { id: 'downloads', label: 'Downloads', icon: 'bi-download', activeIcon: 'bi-download', href: 'pages/downloads.html' },
      { id: 'profile', label: 'Profile', icon: 'bi-person', activeIcon: 'bi-person-fill', href: 'pages/dashboard.html' }
    ];

    return `
      <nav class="cc-mobile-bottom-nav d-md-none" aria-label="Mobile Bottom Navigation">
        ${items.map(it => {
          const isActive = activeTab === it.id;
          return `
            <a href="${u.resolveUrl(it.href)}" class="cc-bottom-nav-item ${isActive ? 'active' : ''}">
              <i class="bi ${isActive ? it.activeIcon : it.icon}"></i>
              <span>${it.label}</span>
            </a>
          `;
        }).join('')}
      </nav>
    `;
  }

  function renderNoteCard(note, compact = true) {
    const u = CC_UTILS;
    const isUnlocked = u.isNoteUnlocked(note);
    const isPaid = note.access === 'Premium' && Number(note.price) > 0;
    const badgeClass = isPaid && !isUnlocked ? 'badge-premium' : 'badge-free';
    const badgeText = isPaid ? (isUnlocked ? 'Unlocked' : `₹${note.price} · Paid`) : 'Free';
    const detailUrl = u.resolveUrl(`pages/note-details.html?id=${note.id}`);

    if (compact) {
      return `
        <a href="${detailUrl}" class="cc-note-card">
          <div class="cc-note-left">
            <div class="cc-pdf-badge">PDF</div>
            <div class="min-width-0">
              <h3 class="cc-note-title">${u.escapeHtml(note.title)}</h3>
              <div class="cc-note-meta">${u.escapeHtml(note.meta)}</div>
            </div>
          </div>
          <div class="cc-note-right">
            <span class="cc-note-size">${u.escapeHtml(note.size)}</span>
            <span class="${badgeClass}">${u.escapeHtml(badgeText)}</span>
          </div>
        </a>
      `;
    }

    const state = u.getState();
    const isSaved = state.savedNoteIds.includes(note.id);
    return `
      <div class="cc-card cc-card-hover p-3 h-100 d-flex flex-column justify-content-between overflow-hidden">
        <div class="min-w-0">
          <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
            <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
              <div class="cc-pdf-badge flex-shrink-0">PDF</div>
              <div class="min-w-0 flex-grow-1">
                <a href="${detailUrl}" class="fw-bold text-dark d-block text-truncate">${u.escapeHtml(note.title)}</a>
                <div class="text-secondary text-truncate" style="font-size:0.76rem;">${u.escapeHtml(note.meta)} · ${u.escapeHtml(note.university)}</div>
              </div>
            </div>
            <span class="${badgeClass}">${u.escapeHtml(badgeText)}</span>
          </div>
          <p class="text-secondary small mb-3" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${u.escapeHtml(note.summary)}</p>
        </div>
        <div class="d-flex align-items-center justify-content-between pt-2 border-top">
          <span class="text-secondary" style="font-size:0.76rem;"><i class="bi bi-file-earmark me-1"></i>${note.pages ? `${note.pages} Pages · ` : ''}${u.escapeHtml(note.size || 'Google Drive')}</span>
          <div class="d-flex gap-1">
            <button class="btn btn-sm btn-light" onclick="CC_UTILS.toggleSaveNote('${note.id}'); this.querySelector('i').classList.toggle('bi-bookmark'); this.querySelector('i').classList.toggle('bi-bookmark-fill');" title="Save Note">
              <i class="bi ${isSaved ? 'bi-bookmark-fill text-primary' : 'bi-bookmark'}"></i>
            </button>
            ${note.driveUrl && isUnlocked ? `<a href="${u.escapeHtml(note.driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-light border py-1 px-2" style="font-size:0.78rem;" title="Open in Google Drive"><i class="bi bi-box-arrow-up-right"></i></a>` : ''}
            <a href="${u.resolveUrl('pages/pdf-viewer.html?id=' + note.id)}" class="btn btn-sm btn-cc-outline py-1 px-2" style="font-size:0.78rem;">View</a>
            <button class="btn btn-sm ${isPaid && !isUnlocked ? 'btn-warning fw-bold text-dark' : 'btn-cc-primary'} py-1 px-2" style="font-size:0.78rem;" onclick="CC_UTILS.downloadNote('${note.id}')" title="${isPaid && !isUnlocked ? `Pay ₹${note.price} to Unlock` : 'Download PDF'}">${isPaid && !isUnlocked ? `<i class="bi bi-lock-fill me-1"></i>₹${note.price}` : '<i class="bi bi-download"></i>'}</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderVideoCard(video) {
    const u = CC_UTILS;
    const playerUrl = u.resolveUrl(`pages/video-player.html?id=${video.id}`);
    const thumbUrl = u.resolveUrl(video.thumbnail);
    return `
      <a href="${playerUrl}" class="cc-video-card">
        <div class="cc-video-thumb">
          <img src="${thumbUrl}" alt="${u.escapeHtml(video.title)}" loading="lazy">
          <div class="cc-video-overlay">
            <div class="cc-video-thumb-label">${u.escapeHtml(video.overlayTitle)}</div>
            <div class="cc-video-thumb-sub">${u.escapeHtml(video.overlaySub)}</div>
          </div>
          <div class="cc-play-btn"><i class="bi bi-play-fill ms-1"></i></div>
          <span class="cc-duration-badge">${u.escapeHtml(video.duration)}</span>
        </div>
        <div class="cc-video-body">
          <h3 class="cc-video-title">${u.escapeHtml(video.title)}</h3>
          <div class="cc-video-meta">${u.escapeHtml(video.meta)}</div>
        </div>
      </a>
    `;
  }

  return { renderNavbar, renderFooter, renderNoteCard, renderVideoCard };
})();
