/* ==========================================================================
   CrazyCoding Study Hub - Notes, PYQ, PDF Viewer & Video Player Controllers
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.subpage;
  if (page === 'notes' || page === 'pyq') initNotesLibraryPage(page === 'pyq');
  if (page === 'note-details') initNoteDetailsPage();
  if (page === 'pdf-viewer') initPdfViewerPage();
  if (page === 'videos') initVideosPage();
  if (page === 'video-course') initVideoCoursePage();
  if (page === 'video-player') initVideoPlayerPage();
});

function getAllNotes() {
  return [
    ...(window.CC_DATA?.notes || []),
    ...(window.CC_CATALOG?.notesAndQuantum || [])
  ];
}

function initNotesLibraryPage(pyqOnly = false) {
  const grid = document.getElementById('notesGrid');
  const searchInput = document.getElementById('notesSearchInput');
  const degFilter = document.getElementById('notesDegFilter');
  const accessFilter = document.getElementById('notesAccessFilter');
  const typeFilter = document.getElementById('notesTypeFilter');
  if (!grid) return;

  const initialQ = CC_UTILS.getQueryParam('q');
  if (initialQ && searchInput) searchInput.value = initialQ;

  const render = () => {
    const q = (searchInput?.value || '').toLowerCase();
    const deg = degFilter?.value || 'All';
    const acc = accessFilter?.value || 'All';
    const typ = typeFilter?.value || 'All';

    const items = getAllNotes().filter(n => {
      if (pyqOnly && n.type !== 'PYQ') return false;
      if (deg !== 'All' && n.degree !== deg) return false;
      if (acc !== 'All' && (n.access || 'Free') !== acc) return false;
      if (typ !== 'All' && n.type !== typ) return false;
      if (q && !(
        n.title.toLowerCase().includes(q) ||
        (n.subject || '').toLowerCase().includes(q) ||
        (n.meta || '').toLowerCase().includes(q) ||
        (n.university || '').toLowerCase().includes(q) ||
        (n.type || '').toLowerCase().includes(q)
      )) {
        return false;
      }
      return true;
    });

    if (!items.length) {
      grid.innerHTML = `<div class="col-12"><div class="cc-card p-5 text-center text-secondary">No ${pyqOnly ? 'PYQ papers' : 'notes'} matched your search.</div></div>`;
      return;
    }

    grid.innerHTML = items.map(n => `<div class="col-lg-4 col-md-6">${CC_COMPONENTS.renderNoteCard(n, false)}</div>`).join('');
  };

  searchInput?.addEventListener('input', render);
  degFilter?.addEventListener('change', render);
  accessFilter?.addEventListener('change', render);
  typeFilter?.addEventListener('change', render);
  render();
}

function initNoteDetailsPage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-unit1';
  const allNotes = getAllNotes();
  const note = allNotes.find(n => n.id === id) || allNotes[0];
  const state = CC_UTILS.getState();
  const isUnlocked = (note.access || 'Free') === 'Free' || state.user.isPremium;
  const isSaved = state.savedNoteIds.includes(note.id);

  const el = (sid) => document.getElementById(sid);
  if (el('noteTitle')) el('noteTitle').textContent = note.title;
  if (el('noteMeta')) el('noteMeta').textContent = `${note.meta} · ${note.university || 'University'} · ${note.pages ? note.pages + ' Pages · ' : ''}${note.size || 'PDF'}`;
  if (el('noteAuthor')) el('noteAuthor').textContent = `By ${note.author || 'CrazyCoding Study Hub'}${note.updated ? ' · Updated ' + note.updated : ''}${note.rating ? ' · ★ ' + note.rating : ''}${note.downloads ? ' (' + note.downloads + ' downloads)' : ''}`;
  if (el('noteSummary')) el('noteSummary').textContent = note.summary || '';
  if (el('noteBadge')) {
    const isFree = (note.access || 'Premium') === 'Free';
    el('noteBadge').className = isFree ? 'badge-free' : 'badge-premium';
    el('noteBadge').textContent = isFree ? 'Free' : `₹${note.price || 20}`;
  }

  const actionsEl = el('noteActions');
  if (actionsEl) {
    actionsEl.innerHTML = `
      <a href="pdf-viewer.html?id=${note.id}" class="btn btn-cc-primary"><i class="bi bi-eye-fill"></i> ${isUnlocked ? 'Open PDF Viewer' : 'Preview First Page'}</a>
      ${(note.driveUrl && isUnlocked) ? `<a href="${CC_UTILS.escapeHtml(note.driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-cc-outline"><i class="bi bi-box-arrow-up-right"></i> Open Google Drive / PDF</a>` : ''}
      <button id="noteDownloadBtn" class="btn btn-cc-outline"><i class="bi ${isUnlocked ? 'bi-download' : 'bi-qr-code'}"></i> ${isUnlocked ? 'Download PDF' : `Pay ₹${note.price || 20} via UPI QR`}</button>
      <button id="noteSaveBtn" class="btn btn-light border"><i class="bi ${isSaved ? 'bi-bookmark-fill text-primary' : 'bi-bookmark'}"></i> ${isSaved ? 'Saved' : 'Save Note'}</button>
    `;

    el('noteDownloadBtn').addEventListener('click', () => {
      CC_UTILS.downloadNote(note.id);
      if (!isUnlocked) {
        setTimeout(() => { window.location.href = 'cart.html'; }, 500);
      }
    });
    el('noteSaveBtn').addEventListener('click', () => {
      const savedNow = CC_UTILS.toggleSaveNote(note.id);
      el('noteSaveBtn').innerHTML = `<i class="bi ${savedNow ? 'bi-bookmark-fill text-primary' : 'bi-bookmark'}"></i> ${savedNow ? 'Saved' : 'Save Note'}`;
    });
  }

  const previewEl = el('notePreviewSections');
  if (previewEl) {
    const sections = note.sections || [
      { heading: note.type || 'Study Material', content: note.summary || 'Verified resource hosted on Google Drive. Click "Open PDF Viewer" or "Open Google Drive / PDF" above to view and download.' }
    ];
    previewEl.innerHTML = sections.map((s, idx) => `
      <div class="p-3 rounded-3 border bg-light mb-3 ${!isUnlocked && idx > 0 ? 'opacity-50' : ''}">
        <h3 class="h6 fw-bold mb-1">${CC_UTILS.escapeHtml(s.heading)}</h3>
        <p class="small text-secondary mb-0">${!isUnlocked && idx > 0 ? 'Locked: Upgrade to Premium to read full solved answers and notes.' : CC_UTILS.escapeHtml(s.content)}</p>
      </div>
    `).join('');
  }
}

function initPdfViewerPage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-unit1';
  const allNotes = getAllNotes();
  const note = allNotes.find(n => n.id === id) || allNotes[0];
  const state = CC_UTILS.getState();
  const isUnlocked = (note.access || 'Free') === 'Free' || state.user.isPremium;

  const titleEl = document.getElementById('pdfDocTitle');
  const pageWrap = document.getElementById('pdfPaper');
  const pageNumEl = document.getElementById('pdfPageNum');
  let zoom = 1;
  let currentPage = 1;
  const totalPages = Math.max(2, (note.sections || []).length + 1);

  if (titleEl) titleEl.textContent = note.title;

  const renderPage = () => {
    if (pageNumEl) pageNumEl.textContent = note.driveUrl && isUnlocked ? 'Live PDF' : `Page ${currentPage} of ${totalPages}`;
    if (!pageWrap) return;

    pageWrap.style.transform = `scale(${zoom})`;
    pageWrap.style.transformOrigin = 'top center';

    if (note.driveUrl && isUnlocked) {
      const fileMatch = note.driveUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/);
      if (fileMatch) {
        const previewUrl = `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
        pageWrap.innerHTML = `
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
            <div>
              <span class="badge bg-primary me-2">${CC_UTILS.escapeHtml(note.type || 'PDF')}</span>
              <span class="small text-secondary">${CC_UTILS.escapeHtml(note.meta)} · ${CC_UTILS.escapeHtml(note.university || 'University')}</span>
            </div>
            <a href="${CC_UTILS.escapeHtml(note.driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-cc-primary">
              <i class="bi bi-box-arrow-up-right"></i> Open in Google Drive
            </a>
          </div>
          <div class="ratio" style="--bs-aspect-ratio: 115%;">
            <iframe src="${previewUrl}" title="${CC_UTILS.escapeHtml(note.title)}" allow="autoplay" style="border:0;border-radius:10px;"></iframe>
          </div>
        `;
        return;
      }

      pageWrap.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-folder2-open text-primary display-3 mb-3 d-block"></i>
          <h2 class="h4 fw-bold mb-2">${CC_UTILS.escapeHtml(note.title)}</h2>
          <p class="text-secondary mb-4 mx-auto" style="max-width:480px;">${CC_UTILS.escapeHtml(note.summary || 'This resource is hosted as a verified Google Drive folder or external PDF.')}</p>
          <a href="${CC_UTILS.escapeHtml(note.driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-cc-primary px-4">
            <i class="bi bi-box-arrow-up-right"></i> Open Google Drive Folder / PDF
          </a>
        </div>
      `;
      return;
    }

    if (currentPage === 1) {
      pageWrap.innerHTML = `
        <div class="border-bottom pb-3 mb-4 d-flex justify-content-between align-items-center">
          <div>
            <span class="badge bg-primary mb-2">CrazyCoding Study Hub · Official PDF</span>
            <h2 class="h4 fw-bold mb-1">${CC_UTILS.escapeHtml(note.title)}</h2>
            <div class="text-secondary small">${CC_UTILS.escapeHtml(note.meta)} · ${CC_UTILS.escapeHtml(note.university || 'University')} · Author: ${CC_UTILS.escapeHtml(note.author || 'CrazyCoding')}</div>
          </div>
          <div class="text-end small text-secondary">${note.size || 'PDF'}<br>${note.pages ? note.pages + ' Pages' : ''}</div>
        </div>
        <h3 class="h6 fw-bold text-primary">Executive Summary</h3>
        <p class="text-dark mb-4">${CC_UTILS.escapeHtml(note.summary || '')}</p>
        ${(note.sections && note.sections[0]) ? `
          <h3 class="h6 fw-bold text-primary">${CC_UTILS.escapeHtml(note.sections[0].heading)}</h3>
          <p class="text-dark">${CC_UTILS.escapeHtml(note.sections[0].content)}</p>
        ` : ''}
      `;
    } else if (!isUnlocked) {
      pageWrap.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-lock-fill text-warning display-4 mb-3"></i>
          <h3 class="h4 fw-bold mb-2">Unlock Full PDF – ₹${note.price || 20}</h3>
          <p class="text-secondary mb-4 mx-auto" style="max-width:420px;">Pay ₹${note.price || 20} via UPI QR Code or upgrade to CrazyCoding Premium to view and download this resource.</p>
          <div class="d-flex flex-wrap justify-content-center gap-2">
            <button class="btn btn-cc-primary" onclick="CC_UTILS.downloadNote('${note.id}'); setTimeout(() => { window.location.href = 'cart.html'; }, 400);"><i class="bi bi-qr-code me-1"></i> Pay ₹${note.price || 20} via UPI QR</button>
            <a href="premium.html" class="btn btn-cc-purple">Upgrade to Premium</a>
          </div>
        </div>
      `;
    } else {
      const sec = (note.sections || [])[currentPage - 1] || (note.sections || [])[0] || { heading: note.title, content: note.summary || '' };
      pageWrap.innerHTML = `
        <div class="border-bottom pb-2 mb-4 d-flex justify-content-between text-secondary small">
          <span>${CC_UTILS.escapeHtml(note.title)}</span>
          <span>Page ${currentPage}</span>
        </div>
        <h3 class="h5 fw-bold text-dark mb-3">${CC_UTILS.escapeHtml(sec.heading)}</h3>
        <p class="text-dark lh-lg">${CC_UTILS.escapeHtml(sec.content)}</p>
        <div class="p-3 bg-light rounded-3 border mt-4 small text-secondary">
          <strong>Exam Tip:</strong> Always write time &amp; space complexity or draw neat block diagrams in university semester exams for full marks.
        </div>
      `;
    }
  };

  document.getElementById('pdfPrevBtn')?.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(); } });
  document.getElementById('pdfNextBtn')?.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderPage(); } });
  document.getElementById('pdfZoomInBtn')?.addEventListener('click', () => { zoom = Math.min(1.4, +(zoom + 0.1).toFixed(1)); renderPage(); });
  document.getElementById('pdfZoomOutBtn')?.addEventListener('click', () => { zoom = Math.max(0.7, +(zoom - 0.1).toFixed(1)); renderPage(); });
  document.getElementById('pdfDownloadBtn')?.addEventListener('click', () => CC_UTILS.downloadNote(note.id));
  document.getElementById('pdfSaveBtn')?.addEventListener('click', () => CC_UTILS.toggleSaveNote(note.id));

  renderPage();
}

function initVideosPage() {
  const grid = document.getElementById('videosGrid');
  const degFilter = document.getElementById('vidDegFilter');
  if (!grid) return;

  const render = () => {
    const deg = degFilter?.value || 'All';
    const list = CC_DATA.videos.filter(v => deg === 'All' || v.degree === deg);
    grid.innerHTML = list.map(v => `
      <div class="col-lg-3 col-md-6">
        ${CC_COMPONENTS.renderVideoCard(v)}
        <div class="mt-2 d-flex justify-content-between px-1">
          <a href="video-course.html?id=${v.id}" class="small fw-semibold text-primary">Course Details</a>
          <span class="small text-secondary"><i class="bi bi-eye me-1"></i>${v.views}</span>
        </div>
      </div>
    `).join('');
  };

  degFilter?.addEventListener('change', render);
  render();
}

function initVideoCoursePage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-full';
  const course = CC_DATA.videos.find(v => v.id === id) || CC_DATA.videos[0];
  const el = (sid) => document.getElementById(sid);

  if (el('courseTitle')) el('courseTitle').textContent = course.courseTitle;
  if (el('courseMeta')) el('courseMeta').textContent = `${course.meta} · Instructor: ${course.instructor} · Duration: ${course.duration} · ★ ${course.rating}`;
  if (el('courseThumb')) el('courseThumb').src = '../' + course.thumbnail;
  if (el('courseWatchBtn')) el('courseWatchBtn').href = `video-player.html?id=${course.id}`;

  const listEl = el('courseLessonsList');
  if (listEl) {
    listEl.innerHTML = course.lessons.map((l, i) => `
      <a href="video-player.html?id=${course.id}&lesson=${l.id}" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3">
        <div class="d-flex align-items-center gap-3">
          <span class="badge bg-primary-subtle text-primary rounded-pill">${i + 1}</span>
          <span class="fw-semibold">${CC_UTILS.escapeHtml(l.title)}</span>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="text-secondary small">${l.duration}</span>
          <span class="badge ${l.free ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}">${l.free ? 'Free' : 'Premium'}</span>
        </div>
      </a>
    `).join('');
  }
}

function initVideoPlayerPage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-full';
  const lessonParam = CC_UTILS.getQueryParam('lesson');
  const course = CC_DATA.videos.find(v => v.id === id) || CC_DATA.videos[0];
  let activeLesson = course.lessons.find(l => l.id === lessonParam) || course.lessons[0];

  const titleEl = document.getElementById('playerTitle');
  const metaEl = document.getElementById('playerMeta');
  const playlistEl = document.getElementById('playerPlaylist');
  const canvas = document.getElementById('lectureCanvas');
  const canvasWrap = document.getElementById('canvasPlayerWrap');
  const ytWrap = document.getElementById('youtubeEmbedWrap');
  const ytIframe = document.getElementById('youtubeIframe');
  const channelBtn = document.getElementById('channelLinkBtn');
  const playBtn = document.getElementById('playerPlayBtn');
  const seekBar = document.getElementById('playerSeek');
  const timeEl = document.getElementById('playerTime');

  if (channelBtn && CC_DATA.social?.youtubeChannelUrl) {
    channelBtn.href = CC_DATA.social.youtubeChannelUrl;
    channelBtn.classList.remove('d-none');
  }

  let playing = false;
  let progress = 12;
  let intervalId = null;

  const syncPlayerMode = () => {
    const ytId = activeLesson.youtubeId || course.youtubeId;
    if (ytId && ytWrap && ytIframe && canvasWrap) {
      if (playing) { clearInterval(intervalId); playing = false; }
      ytIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?rel=0`;
      ytWrap.classList.remove('d-none');
      canvasWrap.classList.add('d-none');
    } else if (ytWrap && ytIframe && canvasWrap) {
      ytIframe.src = '';
      ytWrap.classList.add('d-none');
      canvasWrap.classList.remove('d-none');
      drawFrame();
    }
  };

  const drawFrame = () => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(23, 73, 216, 0.22)';
    ctx.beginPath();
    ctx.arc(w * 0.85, h * 0.25, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#93C5FD';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText('CRAZYCODING STUDY HUB · HD LECTURE', 36, 48);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px Inter, sans-serif';
    ctx.fillText(course.courseTitle, 36, 95);

    ctx.fillStyle = '#C7D2FE';
    ctx.font = '500 18px Inter, sans-serif';
    ctx.fillText(activeLesson.title, 36, 132);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(36, 165, w - 72, 160);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '15px monospace';
    ctx.fillText('// Interactive Lecture Board', 54, 198);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(`Instructor: ${course.instructor}`, 54, 228);
    ctx.fillText(`Status: ${playing ? 'Playing Lecture...' : 'Paused'} (${progress}%)`, 54, 258);
    ctx.fillText(`Duration: ${activeLesson.duration}`, 54, 288);
  };

  const renderPlaylist = () => {
    if (titleEl) titleEl.textContent = activeLesson.title;
    if (metaEl) metaEl.textContent = `${course.courseTitle} · ${course.meta} · ${course.instructor}`;
    if (!playlistEl) return;
    playlistEl.innerHTML = course.lessons.map((l, idx) => `
      <button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center ${l.id === activeLesson.id ? 'active' : ''}" data-lesson="${l.id}">
        <div class="text-start">
          <div class="fw-semibold small">${idx + 1}. ${CC_UTILS.escapeHtml(l.title)}</div>
          <div style="font-size:0.72rem;opacity:0.8;">${l.duration}</div>
        </div>
        <i class="bi ${l.id === activeLesson.id ? 'bi-pause-circle-fill' : 'bi-play-circle'}"></i>
      </button>
    `).join('');

    playlistEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeLesson = course.lessons.find(l => l.id === btn.dataset.lesson) || activeLesson;
        progress = 0;
        if (seekBar) seekBar.value = 0;
        renderPlaylist();
        syncPlayerMode();
      });
    });
  };

  const togglePlay = () => {
    playing = !playing;
    if (playBtn) playBtn.innerHTML = playing ? '<i class="bi bi-pause-fill"></i> Pause' : '<i class="bi bi-play-fill"></i> Play';
    if (playing) {
      intervalId = setInterval(() => {
        progress = Math.min(100, progress + 1);
        if (seekBar) seekBar.value = progress;
        if (timeEl) timeEl.textContent = `${progress}% · ${activeLesson.duration}`;
        drawFrame();
        if (progress >= 100) togglePlay();
      }, 600);
    } else {
      clearInterval(intervalId);
    }
    drawFrame();
  };

  playBtn?.addEventListener('click', togglePlay);
  seekBar?.addEventListener('input', (e) => {
    progress = Number(e.target.value);
    if (timeEl) timeEl.textContent = `${progress}% · ${activeLesson.duration}`;
    drawFrame();
  });

  document.getElementById('markCompleteBtn')?.addEventListener('click', () => {
    const state = CC_UTILS.getState();
    state.courseProgress[course.id] = {
      title: course.overlayTitle,
      unit: activeLesson.title,
      percent: Math.min(100, (state.courseProgress[course.id]?.percent || 60) + 10)
    };
    CC_UTILS.saveState(state);
    CC_UTILS.showToast('Lecture progress saved to your Dashboard!', 'success');
  });

  renderPlaylist();
  syncPlayerMode();
}
