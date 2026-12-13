/**
 * CrazyCoding Study Hub - StuHive Study Tools
 * Implements:
 * 1. Study Planner & Exam Countdown (localStorage)
 * 2. AKTU / University SGPA & CGPA Calculator
 * 3. Community Notes Upload & Request Hub (localStorage + safe URL & XSS escaping)
 * 4. Hive Points & Study Streak Leaderboard
 */
(function () {
  const STORAGE_KEY = 'cc_stuhive_study_tools_v1';

  const GRADE_POINTS = [
    { label: 'O (Outstanding · 90–100%)', points: 10 },
    { label: 'A+ (Excellent · 80–89%)', points: 9 },
    { label: 'A (Very Good · 70–79%)', points: 8 },
    { label: 'B+ (Good · 60–69%)', points: 7 },
    { label: 'B (Above Average · 50–59%)', points: 6 },
    { label: 'C (Average · 45–49%)', points: 5 },
    { label: 'P (Pass · 40–44%)', points: 4 },
    { label: 'F (Fail · <40%)', points: 0 }
  ];

  const DEFAULT_DATA = {
    exams: [
      { id: 'ex-1', title: 'Data Structures End-Sem Exam', subject: 'B.Tech CSE · KCS-301', date: getFutureDate(14) },
      { id: 'ex-2', title: 'Operating Systems Unit Test', subject: 'B.Tech CSE · KCS-401', date: getFutureDate(6) }
    ],
    tasks: [
      { id: 'tk-1', title: 'Revise Trees, BST & AVL Rotations (Unit 3)', tag: 'DSA', done: true },
      { id: 'tk-2', title: 'Solve AKTU 2023-24 OS PYQ Paper', tag: 'OS', done: false },
      { id: 'tk-3', title: 'Practice SQL Normalization & BCNF problems', tag: 'DBMS', done: false }
    ],
    sgpaRows: [
      { id: 'sg-1', subject: 'Data Structures', credits: 4, grade: 9 },
      { id: 'sg-2', subject: 'Computer Organization', credits: 4, grade: 8 },
      { id: 'sg-3', subject: 'Discrete Structures', credits: 3, grade: 9 },
      { id: 'sg-4', subject: 'Technical Communication', credits: 2, grade: 10 },
      { id: 'sg-5', subject: 'DSA Lab', credits: 1, grade: 10 }
    ],
    communityPosts: [
      {
        id: 'cm-1',
        type: 'share',
        title: 'AKTU B.Tech 3rd Sem DSA Handwritten Short Notes',
        subject: 'Data Structures',
        author: 'Ankush Kumar',
        url: 'https://drive.google.com/',
        note: 'Covers Arrays, Linked Lists, Stacks, Queues & Trees with university PYQ highlights.',
        createdAt: 'Today'
      },
      {
        id: 'cm-2',
        type: 'request',
        title: 'Need DBMS Unit 4 Transaction & Concurrency Control Notes',
        subject: 'DBMS · B.Tech Sem 4',
        author: 'Riya Sharma',
        url: '',
        note: 'Looking for concise 2-mark + 10-mark AKTU solutions.',
        createdAt: 'Yesterday'
      }
    ]
  };

  function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  function loadToolsState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_DATA));
      const parsed = JSON.parse(raw);
      return {
        exams: Array.isArray(parsed.exams) ? parsed.exams : DEFAULT_DATA.exams,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_DATA.tasks,
        sgpaRows: Array.isArray(parsed.sgpaRows) && parsed.sgpaRows.length ? parsed.sgpaRows : DEFAULT_DATA.sgpaRows,
        communityPosts: Array.isArray(parsed.communityPosts) ? parsed.communityPosts : DEFAULT_DATA.communityPosts
      };
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  }

  function saveToolsState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }

  function isValidHttpUrl(value) {
    if (!value) return true;
    const trimmed = String(value).trim();
    return /^https?:\/\/.+/i.test(trimmed);
  }

  function daysRemaining(dateStr) {
    const target = new Date(dateStr + 'T00:00:00');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  }

  let toolsState = loadToolsState();

  function renderExams() {
    const list = document.getElementById('examCountdownList');
    if (!list) return;
    const esc = CC_UTILS.escapeHtml;
    if (!toolsState.exams.length) {
      list.innerHTML = '<div class="text-secondary small py-3 text-center">No exams added yet. Add your upcoming exam above!</div>';
      return;
    }
    list.innerHTML = toolsState.exams
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(ex => {
        const diff = daysRemaining(ex.date);
        const badgeText = diff > 0 ? `${diff} day${diff === 1 ? '' : 's'} left` : diff === 0 ? 'Today!' : `${Math.abs(diff)}d ago`;
        const badgeClass = diff <= 3 && diff >= 0 ? 'bg-danger-subtle text-danger' : diff < 0 ? 'bg-secondary-subtle text-secondary' : 'bg-primary-subtle text-primary';
        return `
          <div class="d-flex align-items-center justify-content-between gap-2 p-3 rounded-3 border mb-2" style="border-color: var(--cc-border) !important; background: rgba(255,255,255,0.02);">
            <div class="min-w-0">
              <div class="fw-bold small text-truncate">${esc(ex.title)}</div>
              <div class="text-secondary" style="font-size: 0.78rem;">${esc(ex.subject || 'University Exam')} · ${esc(ex.date)}</div>
            </div>
            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              <span class="badge ${badgeClass} rounded-pill px-2 py-1">${esc(badgeText)}</span>
              <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" data-del-exam="${esc(ex.id)}" aria-label="Delete exam">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
  }

  function renderTasks() {
    const list = document.getElementById('plannerTaskList');
    const summary = document.getElementById('plannerTaskSummary');
    if (!list) return;
    const esc = CC_UTILS.escapeHtml;
    const doneCount = toolsState.tasks.filter(t => t.done).length;
    if (summary) {
      summary.textContent = `${doneCount}/${toolsState.tasks.length} completed`;
    }
    if (!toolsState.tasks.length) {
      list.innerHTML = '<div class="text-secondary small py-3 text-center">No study tasks yet. Plan your next study session!</div>';
      return;
    }
    list.innerHTML = toolsState.tasks.map(tk => `
      <div class="d-flex align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 border mb-2" style="border-color: var(--cc-border) !important;">
        <label class="d-flex align-items-center gap-2 m-0 flex-grow-1 cursor-pointer" style="cursor:pointer;">
          <input type="checkbox" class="form-check-input mt-0" data-toggle-task="${esc(tk.id)}" ${tk.done ? 'checked' : ''}>
          <span class="small ${tk.done ? 'text-decoration-line-through text-secondary' : 'fw-medium'}">${esc(tk.title)}</span>
        </label>
        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <span class="badge bg-info-subtle text-info rounded-pill">${esc(tk.tag || 'Study')}</span>
          <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" data-del-task="${esc(tk.id)}" aria-label="Delete task">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>
    `).join('');
  }

  function renderSgpaRows() {
    const tbody = document.getElementById('sgpaRowsBody');
    const outSgpa = document.getElementById('sgpaValue');
    const outPct = document.getElementById('sgpaPercent');
    const outCredits = document.getElementById('sgpaCredits');
    if (!tbody) return;
    const esc = CC_UTILS.escapeHtml;

    tbody.innerHTML = toolsState.sgpaRows.map((row, idx) => `
      <tr>
        <td class="text-secondary small">${idx + 1}</td>
        <td>
          <input type="text" class="form-control form-control-sm" value="${esc(row.subject)}" data-sgpa-field="subject" data-sgpa-id="${esc(row.id)}" placeholder="Subject name">
        </td>
        <td style="max-width: 90px;">
          <input type="number" min="1" max="10" step="0.5" class="form-control form-control-sm" value="${esc(String(row.credits))}" data-sgpa-field="credits" data-sgpa-id="${esc(row.id)}">
        </td>
        <td>
          <select class="form-select form-select-sm" data-sgpa-field="grade" data-sgpa-id="${esc(row.id)}">
            ${GRADE_POINTS.map(g => `<option value="${g.points}" ${Number(row.grade) === g.points ? 'selected' : ''}>${esc(g.label)}</option>`).join('')}
          </select>
        </td>
        <td class="text-end">
          <button type="button" class="btn btn-sm btn-outline-danger" data-del-sgpa="${esc(row.id)}" aria-label="Remove row">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');

    let totalCredits = 0;
    let totalPoints = 0;
    toolsState.sgpaRows.forEach(r => {
      const c = Math.max(0, Number(r.credits) || 0);
      const g = Math.max(0, Number(r.grade) || 0);
      totalCredits += c;
      totalPoints += c * g;
    });
    const sgpa = totalCredits > 0 ? (totalPoints / totalCredits) : 0;
    const pct = sgpa > 0 ? Math.max(0, Math.min(100, (sgpa - 0.75) * 10)) : 0;
    if (outSgpa) outSgpa.textContent = sgpa.toFixed(2);
    if (outPct) outPct.textContent = pct.toFixed(1) + '%';
    if (outCredits) outCredits.textContent = String(totalCredits);
  }

  function renderCommunityPosts() {
    const feed = document.getElementById('communityHubFeed');
    if (!feed) return;
    const esc = CC_UTILS.escapeHtml;
    if (!toolsState.communityPosts.length) {
      feed.innerHTML = '<div class="text-secondary small py-3 text-center">No community posts yet. Share notes or post a request!</div>';
      return;
    }
    feed.innerHTML = toolsState.communityPosts.map(post => {
      const isShare = post.type === 'share';
      const safeUrl = isValidHttpUrl(post.url) ? post.url.trim() : '';
      return `
        <div class="p-3 rounded-3 border mb-2" style="border-color: var(--cc-border) !important; background: rgba(255,255,255,0.02);">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
            <div>
              <span class="badge ${isShare ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'} rounded-pill me-1">
                ${isShare ? '<i class="bi bi-cloud-upload me-1"></i>Shared Note' : '<i class="bi bi-question-circle me-1"></i>Note Request'}
              </span>
              <span class="badge bg-primary-subtle text-primary rounded-pill">${esc(post.subject)}</span>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" data-del-post="${esc(post.id)}" aria-label="Remove post">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <h4 class="h6 fw-bold mb-1">${esc(post.title)}</h4>
          ${post.note ? `<p class="small text-secondary mb-2">${esc(post.note)}</p>` : ''}
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 small">
            <span class="text-secondary"><i class="bi bi-person-circle me-1"></i>${esc(post.author || 'Student')} · ${esc(post.createdAt || 'Just now')}</span>
            ${safeUrl ? `<a href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary py-0 px-2"><i class="bi bi-box-arrow-up-right me-1"></i>Open Resource</a>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderLeaderboard() {
    const board = document.getElementById('hiveLeaderboardList');
    const myPointsEl = document.getElementById('myHivePoints');
    const myRankEl = document.getElementById('myHiveRank');
    if (!board) return;

    const appState = CC_UTILS.getState();
    const userName = (appState.user && appState.user.name) ? appState.user.name : 'Ankush Kumar';
    const completedTasks = toolsState.tasks.filter(t => t.done).length;
    const sharedCount = toolsState.communityPosts.filter(p => p.type === 'share').length;
    const stats = appState.stats || {};
    const myPoints =
      ((stats.downloads || 0) * 5) +
      ((stats.savedNotesCount || 0) * 3) +
      ((stats.testsTaken || 0) * 25) +
      (completedTasks * 20) +
      (sharedCount * 35);

    if (myPointsEl) myPointsEl.textContent = `${myPoints} XP`;

    const peers = [
      { name: userName, badge: 'You · Study Hub', xp: myPoints, streak: '14d', isMe: true },
      { name: 'Aarav Verma', badge: 'B.Tech CSE · Sem 5', xp: 640, streak: '19d', isMe: false },
      { name: 'Priya Nair', badge: 'BCA · Top Contributor', xp: 520, streak: '12d', isMe: false },
      { name: 'Rohan Gupta', badge: 'B.Tech ECE · Sem 4', xp: 410, streak: '9d', isMe: false },
      { name: 'Sneha Patel', badge: 'MCA · Quiz Master', xp: 350, streak: '7d', isMe: false }
    ].sort((a, b) => b.xp - a.xp);

    const myIndex = peers.findIndex(p => p.isMe);
    if (myRankEl) myRankEl.textContent = `#${myIndex + 1}`;

    const esc = CC_UTILS.escapeHtml;
    board.innerHTML = peers.map((p, idx) => `
      <div class="d-flex align-items-center justify-content-between p-2 px-3 rounded-3 border mb-2 ${p.isMe ? 'border-primary' : ''}" style="${p.isMe ? 'background: rgba(56, 189, 248, 0.08);' : 'border-color: var(--cc-border) !important;'}">
        <div class="d-flex align-items-center gap-3">
          <span class="badge ${idx === 0 ? 'bg-warning text-dark' : idx === 1 ? 'bg-secondary' : idx === 2 ? 'bg-info text-dark' : 'bg-dark border'} rounded-circle" style="width: 28px; height: 28px; display:inline-flex; align-items:center; justify-content:center;">${idx + 1}</span>
          <div>
            <div class="fw-bold small">${esc(p.name)} ${p.isMe ? '<span class="badge bg-primary ms-1">You</span>' : ''}</div>
            <div class="text-secondary" style="font-size: 0.76rem;">${esc(p.badge)} · <i class="bi bi-fire text-warning"></i> ${esc(p.streak)}</div>
          </div>
        </div>
        <span class="fw-bold text-primary small">${p.xp} XP</span>
      </div>
    `).join('');
  }

  function bindEvents() {
    const examForm = document.getElementById('examCountdownForm');
    if (examForm) {
      examForm.addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('examTitleInput').value.trim();
        const subject = document.getElementById('examSubjectInput').value.trim();
        const date = document.getElementById('examDateInput').value;
        if (!title || !date) return;
        toolsState.exams.push({ id: 'ex-' + Date.now(), title, subject, date });
        saveToolsState(toolsState);
        examForm.reset();
        renderExams();
        CC_UTILS.showToast('Exam countdown added!', 'success');
      });
    }

    const taskForm = document.getElementById('plannerTaskForm');
    if (taskForm) {
      taskForm.addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('taskTitleInput').value.trim();
        const tag = document.getElementById('taskTagInput').value.trim() || 'Study';
        if (!title) return;
        toolsState.tasks.unshift({ id: 'tk-' + Date.now(), title, tag, done: false });
        saveToolsState(toolsState);
        taskForm.reset();
        renderTasks();
        renderLeaderboard();
        CC_UTILS.showToast('Study task added!', 'success');
      });
    }

    const addSgpaBtn = document.getElementById('addSgpaRowBtn');
    if (addSgpaBtn) {
      addSgpaBtn.addEventListener('click', () => {
        toolsState.sgpaRows.push({
          id: 'sg-' + Date.now(),
          subject: `Subject ${toolsState.sgpaRows.length + 1}`,
          credits: 3,
          grade: 8
        });
        saveToolsState(toolsState);
        renderSgpaRows();
      });
    }

    const resetSgpaBtn = document.getElementById('resetSgpaBtn');
    if (resetSgpaBtn) {
      resetSgpaBtn.addEventListener('click', () => {
        toolsState.sgpaRows = JSON.parse(JSON.stringify(DEFAULT_DATA.sgpaRows));
        saveToolsState(toolsState);
        renderSgpaRows();
        CC_UTILS.showToast('SGPA calculator reset.', 'info');
      });
    }

    const sgpaBody = document.getElementById('sgpaRowsBody');
    if (sgpaBody) {
      sgpaBody.addEventListener('input', e => {
        const id = e.target.getAttribute('data-sgpa-id');
        const field = e.target.getAttribute('data-sgpa-field');
        if (!id || !field) return;
        const row = toolsState.sgpaRows.find(r => r.id === id);
        if (!row) return;
        row[field] = field === 'subject' ? e.target.value : Number(e.target.value);
        saveToolsState(toolsState);
        if (field !== 'subject') {
          let totalCredits = 0;
          let totalPoints = 0;
          toolsState.sgpaRows.forEach(r => {
            const c = Math.max(0, Number(r.credits) || 0);
            const g = Math.max(0, Number(r.grade) || 0);
            totalCredits += c;
            totalPoints += c * g;
          });
          const sgpa = totalCredits > 0 ? (totalPoints / totalCredits) : 0;
          const pct = sgpa > 0 ? Math.max(0, Math.min(100, (sgpa - 0.75) * 10)) : 0;
          document.getElementById('sgpaValue').textContent = sgpa.toFixed(2);
          document.getElementById('sgpaPercent').textContent = pct.toFixed(1) + '%';
          document.getElementById('sgpaCredits').textContent = String(totalCredits);
        }
      });
      sgpaBody.addEventListener('change', e => {
        if (e.target.tagName === 'SELECT') {
          e.target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }

    const communityForm = document.getElementById('communityHubForm');
    if (communityForm) {
      communityForm.addEventListener('submit', e => {
        e.preventDefault();
        const type = document.getElementById('communityTypeInput').value;
        const title = document.getElementById('communityTitleInput').value.trim();
        const subject = document.getElementById('communitySubjectInput').value.trim();
        const url = document.getElementById('communityUrlInput').value.trim();
        const note = document.getElementById('communityDescInput').value.trim();
        if (!title || !subject) return;
        if (url && !isValidHttpUrl(url)) {
          CC_UTILS.showToast('Please enter a valid http:// or https:// URL.', 'warning');
          return;
        }
        const appState = CC_UTILS.getState();
        const author = (appState.user && appState.user.name) ? appState.user.name : 'Ankush Kumar';
        toolsState.communityPosts.unshift({
          id: 'cm-' + Date.now(),
          type,
          title,
          subject,
          author,
          url,
          note,
          createdAt: 'Just now'
        });
        saveToolsState(toolsState);
        if (window.CC_SHEETS_API && window.CC_BACKEND_CONFIG?.isSheetsConfigured()) {
          window.CC_SHEETS_API.submitNoteRequest({
            requestType: type,
            title,
            subject,
            authorName: author,
            driveUrl: url,
            description: note
          }).catch(() => {});
        }
        communityForm.reset();
        renderCommunityPosts();
        renderLeaderboard();
        CC_UTILS.showToast(type === 'share' ? 'Note shared with community (+35 XP)!' : 'Note request posted!', 'success');
      });
    }

    document.addEventListener('click', e => {
      const delExam = e.target.closest('[data-del-exam]');
      if (delExam) {
        const id = delExam.getAttribute('data-del-exam');
        toolsState.exams = toolsState.exams.filter(x => x.id !== id);
        saveToolsState(toolsState);
        renderExams();
        return;
      }
      const delTask = e.target.closest('[data-del-task]');
      if (delTask) {
        const id = delTask.getAttribute('data-del-task');
        toolsState.tasks = toolsState.tasks.filter(x => x.id !== id);
        saveToolsState(toolsState);
        renderTasks();
        renderLeaderboard();
        return;
      }
      const delSgpa = e.target.closest('[data-del-sgpa]');
      if (delSgpa) {
        const id = delSgpa.getAttribute('data-del-sgpa');
        if (toolsState.sgpaRows.length <= 1) {
          CC_UTILS.showToast('Keep at least one subject row.', 'warning');
          return;
        }
        toolsState.sgpaRows = toolsState.sgpaRows.filter(x => x.id !== id);
        saveToolsState(toolsState);
        renderSgpaRows();
        return;
      }
      const delPost = e.target.closest('[data-del-post]');
      if (delPost) {
        const id = delPost.getAttribute('data-del-post');
        toolsState.communityPosts = toolsState.communityPosts.filter(x => x.id !== id);
        saveToolsState(toolsState);
        renderCommunityPosts();
        renderLeaderboard();
      }
    });

    document.addEventListener('change', e => {
      const toggle = e.target.closest('[data-toggle-task]');
      if (toggle) {
        const id = toggle.getAttribute('data-toggle-task');
        const task = toolsState.tasks.find(t => t.id === id);
        if (task) {
          task.done = toggle.checked;
          saveToolsState(toolsState);
          renderTasks();
          renderLeaderboard();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderExams();
    renderTasks();
    renderSgpaRows();
    renderCommunityPosts();
    renderLeaderboard();
    bindEvents();
  });
})();
