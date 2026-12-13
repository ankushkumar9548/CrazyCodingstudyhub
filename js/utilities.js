/* ==========================================================================
   CrazyCoding Study Hub - Utilities & LocalStorage State Manager
   ========================================================================== */

window.CC_UTILS = (function () {
  const STORAGE_KEY = 'cc_study_hub_state_v4';

  const DEFAULT_STATE = {
    user: {
      isLoggedIn: true,
      name: 'Ankush Kumar',
      email: 'ankush.kumar@crazycoding.in',
      phone: '+91 98765 43210',
      degree: 'B.Tech',
      branch: 'CSE',
      semester: 'Sem 1',
      university: 'AKTU',
      avatar: 'assets/images/student-avatar.jpg',
      isPremium: false,
      premiumPlan: null
    },
    stats: { courses: 12, downloads: 48, savedNotesCount: 26, testsTaken: 8 },
    savedNoteIds: ['dsa-unit1', 'dbms-imp'],
    downloadedNoteIds: ['dsa-unit1', 'web-unit1-3'],
    unlockedNoteIds: [],
    cartItems: [],
    enrolledCourseIds: ['dsa-full', 'web-full', 'dbms-sql'],
    courseProgress: {
      'dsa-full': { title: 'Data Structures', unit: 'Unit 1 – Introduction', percent: 60 },
      'web-full': { title: 'Web Technologies', unit: 'Lecture 02 – Flexbox & Grid', percent: 35 },
      'dbms-sql': { title: 'DBMS & SQL', unit: 'Lecture 01 – ER Modeling', percent: 20 }
    },
    testHistory: [
      { testId: 'web-quiz-1', title: 'Web Technologies – JS & CSS Quiz', score: 18, total: 20, date: '2026-12-08', accuracy: 90 }
    ],
    notifications: null
  };

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = JSON.parse(JSON.stringify(DEFAULT_STATE));
        initial.notifications = window.CC_DATA ? [...window.CC_DATA.notifications] : [];
        saveState(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.notifications && window.CC_DATA) {
        parsed.notifications = [...window.CC_DATA.notifications];
      }
      return parsed;
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  function saveState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function getBasePath() {
    return window.location.pathname.includes('/pages/') ? '../' : '';
  }

  function resolveUrl(relPath) {
    if (!relPath) return '#';
    if (relPath.startsWith('http') || relPath.startsWith('#')) return relPath;
    return getBasePath() + relPath;
  }

  function getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('ccToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'ccToastContainer';
      container.className = 'cc-toast-container';
      document.body.appendChild(container);
    }
    const iconMap = {
      success: 'bi-check-circle-fill text-success',
      info: 'bi-info-circle-fill text-primary',
      warning: 'bi-exclamation-triangle-fill text-warning',
      error: 'bi-x-circle-fill text-danger'
    };
    const toast = document.createElement('div');
    toast.className = `cc-toast ${type}`;
    toast.innerHTML = `<i class="bi ${iconMap[type] || iconMap.info}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toggleSaveNote(noteId) {
    const state = getState();
    const idx = state.savedNoteIds.indexOf(noteId);
    if (idx === -1) {
      state.savedNoteIds.push(noteId);
      state.stats.savedNotesCount += 1;
      saveState(state);
      showToast('Note saved to your library!', 'success');
      return true;
    } else {
      state.savedNoteIds.splice(idx, 1);
      state.stats.savedNotesCount = Math.max(0, state.stats.savedNotesCount - 1);
      saveState(state);
      showToast('Removed from Saved Notes.', 'info');
      return false;
    }
  }

  function getAllResources() {
    return [
      ...(window.CC_DATA?.notes || []),
      ...(window.CC_CATALOG?.notesAndQuantum || []),
      ...(window.CC_SCHOOL_NOTES || []),
      ...(window.CC_EXTRA_RESOURCES || []),
      ...(window.CC_GITHUB_NOTES || []),
      ...(window.CC_ACADEMICARK_NOTES || []),
      ...(window.CC_STUHIVE_NOTES || [])
    ];
  }

  function isNoteUnlocked(note) {
    if (!note) return false;
    if (note.access === 'Premium' && Number(note.price) > 0) {
      const state = getState();
      return Boolean(state.user?.isPremium || (state.unlockedNoteIds || []).includes(note.id));
    }
    return true;
  }

  function getDirectDownloadUrl(url) {
    if (!url) return '';
    const match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (match) return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    return url;
  }

  async function downloadNote(noteId) {
    const state = getState();
    const note = getAllResources().find(n => n.id === noteId);
    if (!note) return;

    const isPaid = note.access === 'Premium' && Number(note.price) > 0;

    if (!isNoteUnlocked(note)) {
      if (!state.cartItems.some(c => c.id === note.id)) {
        state.cartItems.push({ id: note.id, title: note.title, meta: note.meta, price: note.price || 10, type: note.type || 'Note', driveUrl: '' });
        saveState(state);
        updateHeaderBadges();
      }
      window.location.href = resolveUrl(`pages/cart.html?pay=${encodeURIComponent(note.id)}`);
      return;
    }

    if (isPaid) {
      if (!window.CC_SHEETS_API || !window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
        showToast('Backend not configured: Paid PDF downloads require Google Apps Script authorization.', 'warning');
        return;
      }
      try {
        showToast(`Authorizing "${note.title}"...`, 'info');
        const res = await window.CC_SHEETS_API.getAuthorizedPdf(note.id);
        if (!res || !res.ok || !res.data?.base64Data) {
          const errMsg = String((res && res.error) || 'Access denied: Active verified payment required.');
          const friendly = errMsg.includes('PDF_TOO_LARGE')
            ? 'This PDF exceeds the 25 MB secure delivery limit. Please contact admin for split files.'
            : errMsg;
          showToast(friendly, 'warning');
          return;
        }
        const byteChars = atob(res.data.base64Data);
        if (byteChars.length > 25 * 1024 * 1024) {
          showToast('PDF exceeds the 25 MB maximum download size.', 'warning');
          return;
        }
        const bytes = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
        const blob = new Blob([bytes], { type: res.data.mimeType || 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = res.data.fileName || `${note.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        if (!state.downloadedNoteIds.includes(noteId)) {
          state.downloadedNoteIds.push(noteId);
          state.stats.downloads += 1;
          saveState(state);
        }
        showToast(`Downloading "${note.title}"...`, 'success');
        updateHeaderBadges();
      } catch (err) {
        showToast(err.message || 'Could not authorize PDF download.', 'warning');
      }
      return;
    }

    if (!state.downloadedNoteIds.includes(noteId)) {
      state.downloadedNoteIds.push(noteId);
      state.stats.downloads += 1;
      saveState(state);
    }

    if (window.CC_SHEETS_API && window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
      window.CC_SHEETS_API.recordDownload({
        noteId: note.id,
        noteTitle: note.title,
        accessType: note.access || 'Free'
      }).catch(() => {});
    }

    if (note.driveUrl) {
      window.open(getDirectDownloadUrl(note.driveUrl), '_blank', 'noopener,noreferrer');
      showToast(`Downloading "${note.title}"...`, 'success');
      updateHeaderBadges();
      return;
    }

    const content = [
      `CRAZYCODING STUDY HUB - OFFICIAL STUDY MATERIAL`,
      `================================================`,
      `Title: ${note.title}`,
      `Course: ${note.meta} | University: ${note.university}`,
      `Author: ${note.author} | Pages: ${note.pages}`,
      ``,
      `SUMMARY:`,
      note.summary,
      ``,
      ...(note.sections || []).map(s => `${s.heading}\n${'-'.repeat(s.heading.length)}\n${s.content}\n`)
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.id}-crazycoding.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    showToast(`Downloaded "${note.title}"`, 'success');
    updateHeaderBadges();
  }

  function addToCart(item) {
    const state = getState();
    if (state.cartItems.some(c => c.id === item.id)) {
      showToast('Item is already in your cart.', 'info');
      return false;
    }
    state.cartItems.push(item);
    saveState(state);
    updateHeaderBadges();
    showToast(`Added "${item.title}" to cart!`, 'success');
    return true;
  }

  function removeFromCart(itemId) {
    const state = getState();
    state.cartItems = state.cartItems.filter(c => c.id !== itemId);
    saveState(state);
    updateHeaderBadges();
  }

  function updateHeaderBadges() {
    const state = getState();
    const cartBadge = document.getElementById('ccCartBadge');
    const notifBadge = document.getElementById('ccNotifBadge');
    if (cartBadge) {
      const count = state.cartItems.length;
      cartBadge.textContent = count;
      cartBadge.style.display = count > 0 ? 'flex' : 'none';
    }
    if (notifBadge) {
      const unread = (state.notifications || []).filter(n => n.unread).length;
      notifBadge.textContent = unread;
      notifBadge.style.display = unread > 0 ? 'flex' : 'none';
    }
  }

  return { getState, saveState, getBasePath, resolveUrl, getQueryParam, showToast, escapeHtml, toggleSaveNote, getAllResources, isNoteUnlocked, getDirectDownloadUrl, downloadNote, addToCart, removeFromCart, updateHeaderBadges };
})();
