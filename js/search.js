/* ==========================================================================
   CrazyCoding Study Hub - Global Search Engine
   ========================================================================== */

window.CC_SEARCH = (function () {
  function queryAll(term, categoryFilter = 'All') {
    const q = (term || '').trim().toLowerCase();
    const data = window.CC_DATA;
    if (!data) return [];
    const results = [];

    if (categoryFilter === 'All' || categoryFilter === 'Universities') {
      data.universities.forEach(u => {
        if (!q || u.name.toLowerCase().includes(q) || u.shortName.toLowerCase().includes(q) || u.location.toLowerCase().includes(q)) {
          results.push({ category: 'Universities', title: u.shortName, subtitle: `${u.name} · ${u.location}`, url: `pages/university-details.html?id=${u.id}`, icon: 'bi-building' });
        }
      });
    }
    if (categoryFilter === 'All' || categoryFilter === 'Degrees') {
      data.degrees.forEach(d => {
        if (!q || d.name.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q) || d.fullName.toLowerCase().includes(q)) {
          results.push({ category: 'Degrees', title: `${d.name} – ${d.subtitle}`, subtitle: d.fullName, url: `pages/degree-details.html?id=${d.id}`, icon: d.icon });
        }
      });
    }
    if (categoryFilter === 'All' || categoryFilter === 'Subjects') {
      data.subjects.forEach(s => {
        if (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.degree.toLowerCase().includes(q)) {
          results.push({ category: 'Subjects', title: s.name, subtitle: `${s.degree} · ${s.branch} · ${s.semester} (${s.code})`, url: `pages/subject-details.html?id=${s.id}`, icon: 'bi-journal-code' });
        }
      });
    }
    if (categoryFilter === 'All' || categoryFilter === 'Notes' || categoryFilter === 'PDFs' || categoryFilter === 'PYQ Papers') {
      const combinedNotes = [
        ...(data.notes || []),
        ...(window.CC_CATALOG?.notesAndQuantum || []),
        ...(window.CC_SCHOOL_NOTES || []),
        ...(window.CC_EXTRA_RESOURCES || []),
        ...(window.CC_GITHUB_NOTES || []),
        ...(window.CC_ACADEMICARK_NOTES || []),
        ...(window.CC_STUHIVE_NOTES || [])
      ];
      combinedNotes.forEach(n => {
        const isPyq = n.type === 'PYQ';
        if (categoryFilter === 'PYQ Papers' && !isPyq) return;
        if (!q || n.title.toLowerCase().includes(q) || (n.subject || '').toLowerCase().includes(q) || (n.degree || '').toLowerCase().includes(q) || (n.type || '').toLowerCase().includes(q)) {
          results.push({ category: isPyq ? 'PYQ Papers' : (n.type === 'Quantum' ? 'Quantum PDFs' : 'Notes'), title: n.title, subtitle: `${n.meta} · ${n.size || 'PDF'} · Free`, url: `pages/note-details.html?id=${n.id}`, icon: 'bi-file-earmark-pdf-fill text-danger' });
        }
      });
      if (categoryFilter !== 'PYQ Papers') {
        (window.CC_CATALOG?.syllabus || []).forEach(s => {
          if (!q || s.title.toLowerCase().includes(q) || s.degree.toLowerCase().includes(q) || (s.year || '').toLowerCase().includes(q)) {
            results.push({ category: 'Syllabus', title: s.title, subtitle: `${s.degree} · ${s.year}`, url: 'pages/subjects.html#syllabusGrid', icon: 'bi-journal-bookmark-fill text-success' });
          }
        });
      }
    }
    if (categoryFilter === 'All' || categoryFilter === 'Video Lectures') {
      data.videos.forEach(v => {
        if (!q || v.title.toLowerCase().includes(q) || v.courseTitle.toLowerCase().includes(q) || v.degree.toLowerCase().includes(q)) {
          results.push({ category: 'Video Lectures', title: v.courseTitle, subtitle: `${v.meta} · ${v.duration}`, url: `pages/video-player.html?id=${v.id}`, icon: 'bi-play-circle-fill text-primary' });
        }
      });
    }
    if (categoryFilter === 'All' || categoryFilter === 'MCQ Tests') {
      data.tests.forEach(t => {
        if (!q || t.title.toLowerCase().includes(q) || t.degree.toLowerCase().includes(q)) {
          results.push({ category: 'MCQ Tests', title: t.title, subtitle: `${t.schedule} · ${t.questions.length} Qs`, url: `pages/test-instructions.html?id=${t.id}`, icon: 'bi-ui-checks-grid text-purple' });
        }
      });
    }
    return results;
  }

  function attachLiveSearch(inputEl, dropdownEl) {
    if (!inputEl || !dropdownEl) return;
    let timer = null;
    const render = (val) => {
      const q = val.trim();
      if (!q) { dropdownEl.classList.remove('show'); dropdownEl.innerHTML = ''; return; }
      dropdownEl.classList.add('show');
      dropdownEl.innerHTML = `<div class="p-3 text-center text-secondary small"><span class="spinner-border spinner-border-sm me-2"></span>Searching Study Library...</div>`;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const matches = queryAll(q).slice(0, 8);
        if (!matches.length) {
          dropdownEl.innerHTML = `<div class="p-3 text-center"><div class="text-secondary small fw-semibold">No results found for "${CC_UTILS.escapeHtml(q)}"</div></div>`;
          return;
        }
        dropdownEl.innerHTML = matches.map(m => `
          <a href="${CC_UTILS.resolveUrl(m.url)}" class="cc-search-item">
            <div class="d-flex align-items-center gap-2 min-width-0">
              <i class="bi ${m.icon} fs-6"></i>
              <div class="text-truncate">
                <div class="fw-semibold text-dark" style="font-size:0.84rem;">${CC_UTILS.escapeHtml(m.title)}</div>
                <div class="text-secondary text-truncate" style="font-size:0.73rem;">${CC_UTILS.escapeHtml(m.subtitle)}</div>
              </div>
            </div>
            <span class="cc-search-cat-pill">${CC_UTILS.escapeHtml(m.category)}</span>
          </a>
        `).join('');
      }, 140);
    };

    inputEl.addEventListener('input', (e) => render(e.target.value));
    inputEl.addEventListener('focus', (e) => { if (e.target.value.trim()) render(e.target.value); });
    document.addEventListener('click', (e) => {
      if (!dropdownEl.contains(e.target) && e.target !== inputEl) dropdownEl.classList.remove('show');
    });
  }

  return { queryAll, attachLiveSearch };
})();
