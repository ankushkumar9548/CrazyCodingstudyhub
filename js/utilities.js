/* ==========================================================================
   CrazyCoding Study Hub - Utilities & LocalStorage State Manager
   ========================================================================== */

window.CC_UTILS = (function () {
  const STORAGE_KEY = 'cc_study_hub_state_v2';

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
    cartItems: [
      { id: 'os-pyq', title: 'Operating Systems – PYQ', meta: 'B.Tech · CSE · Sem 1', price: 20, type: 'Note' },
      { id: 'dsa-pyq-2025', title: 'Data Structures – 2025 Solved PYQ', meta: 'B.Tech · CSE · Sem 1', price: 20, type: 'Note' }
    ],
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

  function downloadNote(noteId) {
    const state = getState();
    const allNotes = [
      ...(window.CC_DATA?.notes || []),
      ...(window.CC_CATALOG?.notesAndQuantum || [])
    ];
    const note = allNotes.find(n => n.id === noteId);
    if (!note) return;

    if (note.access === 'Premium' && !state.user.isPremium) {
      showToast(`₹${note.price || 20} resource added to cart! Pay via UPI QR to unlock.`, 'warning');
      addToCart({ id: note.id, title: note.title, meta: note.meta, price: note.price || 20, type: 'Note' });
      return;
    }

    if (!state.downloadedNoteIds.includes(noteId)) {
      state.downloadedNoteIds.push(noteId);
      state.stats.downloads += 1;
      saveState(state);
    }

    if (note.driveUrl) {
      window.open(note.driveUrl, '_blank', 'noopener,noreferrer');
      showToast(`Opening "${note.title}" on Google Drive!`, 'success');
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

  return { getState, saveState, getBasePath, resolveUrl, getQueryParam, showToast, escapeHtml, toggleSaveNote, downloadNote, addToCart, removeFromCart, updateHeaderBadges };
})();
