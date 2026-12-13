/* ==========================================================================
   CrazyCoding Study Hub - Academics Pages (Universities, Degrees, Subjects)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.subpage;
  if (page === 'universities') initUniversitiesPage();
  if (page === 'university-details') initUniversityDetailsPage();
  if (page === 'degrees') initDegreesPage();
  if (page === 'degree-details') initDegreeDetailsPage();
  if (page === 'subjects') initSubjectsPage();
  if (page === 'subject-details') initSubjectDetailsPage();
});

function initUniversitiesPage() {
  const grid = document.getElementById('universitiesGrid');
  const searchInput = document.getElementById('univSearchInput');
  const typeFilter = document.getElementById('univTypeFilter');
  if (!grid) return;

  const render = () => {
    const q = (searchInput?.value || '').toLowerCase();
    const type = typeFilter?.value || 'All';
    const items = CC_DATA.universities.filter(u =>
      (type === 'All' || u.type === type) &&
      (!q || u.name.toLowerCase().includes(q) || u.shortName.toLowerCase().includes(q) || u.location.toLowerCase().includes(q))
    );

    if (!items.length) {
      grid.innerHTML = `<div class="col-12"><div class="cc-card p-5 text-center text-secondary">No universities matched your filter.</div></div>`;
      return;
    }

    grid.innerHTML = items.map(u => `
      <div class="col-lg-4 col-md-6">
        <div class="cc-card cc-card-hover p-4 h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex justify-content-between align-items-start mb-3">
              <div class="cc-degree-icon" style="width:48px;height:48px;font-size:1.4rem;"><i class="bi bi-building"></i></div>
              <span class="badge bg-light text-primary border">${CC_UTILS.escapeHtml(u.type)}</span>
            </div>
            <h3 class="h5 fw-bold mb-1">${CC_UTILS.escapeHtml(u.shortName)}</h3>
            <div class="text-secondary small mb-2"><i class="bi bi-geo-alt me-1"></i>${CC_UTILS.escapeHtml(u.location)}</div>
            <p class="text-secondary small mb-3">${CC_UTILS.escapeHtml(u.description)}</p>
          </div>
          <div>
            <div class="d-flex justify-content-between text-secondary small mb-3 pt-2 border-top">
              <span><i class="bi bi-people me-1 text-primary"></i>${u.studentsCount} Students</span>
              <span><i class="bi bi-file-earmark-text me-1 text-success"></i>${u.resourcesCount}+ Resources</span>
            </div>
            <a href="university-details.html?id=${u.id}" class="btn btn-cc-primary w-100">Explore University</a>
          </div>
        </div>
      </div>
    `).join('');
  };

  searchInput?.addEventListener('input', render);
  typeFilter?.addEventListener('change', render);
  render();
}

function initUniversityDetailsPage() {
  const id = CC_UTILS.getQueryParam('id') || 'aktu';
  const univ = CC_DATA.universities.find(u => u.id === id) || CC_DATA.universities[0];

  const titleEl = document.getElementById('univTitle');
  const metaEl = document.getElementById('univMeta');
  const descEl = document.getElementById('univDesc');
  const degreesEl = document.getElementById('univDegreesList');
  const notesEl = document.getElementById('univNotesList');

  if (titleEl) titleEl.textContent = univ.name;
  if (metaEl) metaEl.textContent = `${univ.location} · ${univ.type} · ${univ.studentsCount} Students · ★ ${univ.rating}`;
  if (descEl) descEl.textContent = univ.description;

  if (degreesEl) {
    const degs = CC_DATA.degrees.filter(d => univ.degrees.includes(d.id));
    degreesEl.innerHTML = degs.map(d => `
      <div class="col-md-3 col-6">
        <a href="degree-details.html?id=${d.id}" class="cc-degree-card h-100">
          <div class="cc-degree-icon"><i class="bi ${d.icon}"></i></div>
          <div class="cc-degree-name">${d.name}</div>
          <div class="cc-degree-sub">${d.subtitle}</div>
        </a>
      </div>
    `).join('');
  }

  if (notesEl) {
    const allRes = CC_UTILS.getAllResources();
    const relatedNotes = allRes.filter(n => (n.university || '').toLowerCase().includes(univ.shortName.toLowerCase()) || univ.degrees.some(d => (n.degree || '').toLowerCase().replace('.', '') === d)).slice(0, 12);
    const list = relatedNotes.length ? relatedNotes : allRes.slice(0, 4);
    notesEl.innerHTML = list.map(n => `<div class="col-md-6">${CC_COMPONENTS.renderNoteCard(n, false)}</div>`).join('');
  }
}

function initDegreesPage() {
  const grid = document.getElementById('allDegreesGrid');
  if (!grid) return;
  grid.innerHTML = CC_DATA.degrees.map(d => `
    <div class="col-lg-3 col-md-4 col-sm-6">
      <div class="cc-card cc-card-hover p-4 h-100 d-flex flex-column justify-content-between">
        <div>
          <div class="d-flex align-items-center gap-3 mb-3">
            <div class="cc-degree-icon" style="width:50px;height:50px;font-size:1.45rem;"><i class="bi ${d.icon}"></i></div>
            <div>
              <h3 class="h5 fw-bold mb-0">${d.name}</h3>
              <span class="text-secondary small">${d.subtitle}</span>
            </div>
          </div>
          <p class="small text-secondary mb-2">${d.fullName}</p>
          <div class="small text-dark fw-semibold mb-3"><i class="bi bi-clock me-1 text-primary"></i>${d.duration}</div>
          <div class="d-flex flex-wrap gap-1 mb-3">
            ${d.branches.map(b => `<span class="badge bg-light text-dark border">${b}</span>`).join('')}
          </div>
        </div>
        <a href="degree-details.html?id=${d.id}" class="btn btn-cc-outline w-100">View ${d.name} Subjects <i class="bi bi-arrow-right"></i></a>
      </div>
    </div>
  `).join('');
}

function initDegreeDetailsPage() {
  const id = CC_UTILS.getQueryParam('id') || 'btech';
  const deg = CC_DATA.degrees.find(d => d.id === id) || CC_DATA.degrees[0];

  const titleEl = document.getElementById('degTitle');
  const subEl = document.getElementById('degSub');
  const branchesEl = document.getElementById('degBranches');
  const subjectsEl = document.getElementById('degSubjectsGrid');

  if (titleEl) titleEl.textContent = `${deg.name} – ${deg.fullName}`;
  if (subEl) subEl.textContent = `${deg.subtitle} · ${deg.duration} · ${deg.subjectsCount} Subjects Available`;
  if (branchesEl) {
    branchesEl.innerHTML = deg.branches.map(b => `<span class="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill">${b}</span>`).join('');
  }

  if (subjectsEl) {
    const subs = CC_DATA.subjects.filter(s => s.degreeId === deg.id);
    const list = subs.length ? subs : CC_DATA.subjects.slice(0, 4);
    subjectsEl.innerHTML = list.map(s => `
      <div class="col-md-6">
        <div class="cc-card cc-card-hover p-4 h-100">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <span class="badge bg-light text-primary border">${s.code}</span>
            <span class="text-secondary small">${s.semester} · ${s.units} Units</span>
          </div>
          <h3 class="h5 fw-bold mb-1">${s.name}</h3>
          <p class="text-secondary small mb-3">${s.description}</p>
          <div class="d-flex justify-content-between align-items-center pt-2 border-top">
            <span class="small text-secondary">${s.notesCount} Notes · ${s.videosCount} Videos · ${s.testsCount} Tests</span>
            <a href="subject-details.html?id=${s.id}" class="btn btn-sm btn-cc-primary">Open Subject</a>
          </div>
        </div>
      </div>
    `).join('');
  }
}

function initSubjectsPage() {
  const grid = document.getElementById('subjectsGrid');
  const degFilter = document.getElementById('subDegFilter');
  const searchInput = document.getElementById('subSearchInput');
  if (!grid) return;

  const render = () => {
    const q = (searchInput?.value || '').toLowerCase();
    const deg = degFilter?.value || 'All';
    const list = CC_DATA.subjects.filter(s =>
      (deg === 'All' || s.degreeId === deg) &&
      (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
    );

    grid.innerHTML = list.map(s => `
      <div class="col-lg-4 col-md-6">
        <div class="cc-card cc-card-hover p-4 h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge bg-primary-subtle text-primary">${s.degree} · ${s.branch}</span>
              <span class="text-secondary small fw-semibold">${s.code}</span>
            </div>
            <h3 class="h5 fw-bold mb-1">${s.name}</h3>
            <p class="text-secondary small mb-3">${s.description}</p>
          </div>
          <div>
            <div class="d-flex gap-3 text-secondary small mb-3">
              <span><i class="bi bi-file-pdf text-danger me-1"></i>${s.notesCount} Notes</span>
              <span><i class="bi bi-play-circle text-primary me-1"></i>${s.videosCount} Videos</span>
              <span><i class="bi bi-ui-checks text-purple me-1"></i>${s.testsCount} Tests</span>
            </div>
            <a href="subject-details.html?id=${s.id}" class="btn btn-cc-outline w-100">View Syllabus &amp; Resources</a>
          </div>
        </div>
      </div>
    `).join('');
  };

  degFilter?.addEventListener('change', render);
  searchInput?.addEventListener('input', render);
  render();

  const syllabusGrid = document.getElementById('syllabusGrid');
  if (syllabusGrid && window.CC_CATALOG?.syllabus?.length) {
    syllabusGrid.innerHTML = window.CC_CATALOG.syllabus.map(item => `
      <div class="col-lg-3 col-md-6">
        <div class="cc-card cc-card-hover p-3 h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="badge bg-success-subtle text-success">${CC_UTILS.escapeHtml(item.degree)}</span>
              <span class="small text-secondary">${CC_UTILS.escapeHtml(item.year)}</span>
            </div>
            <h3 class="h6 fw-bold mb-2">${CC_UTILS.escapeHtml(item.title)}</h3>
          </div>
          <a href="${CC_UTILS.escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-cc-outline w-100 mt-2">
            <i class="bi bi-file-earmark-pdf-fill text-danger"></i> Open Syllabus PDF
          </a>
        </div>
      </div>
    `).join('');
  }
}

function initSubjectDetailsPage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa';
  const sub = CC_DATA.subjects.find(s => s.id === id) || CC_DATA.subjects[0];

  const titleEl = document.getElementById('subTitle');
  const metaEl = document.getElementById('subMeta');
  const descEl = document.getElementById('subDesc');
  const sylEl = document.getElementById('subSyllabusList');
  const notesEl = document.getElementById('subNotesList');
  const videosEl = document.getElementById('subVideosList');

  if (titleEl) titleEl.textContent = sub.name;
  if (metaEl) metaEl.textContent = `${sub.degree} · ${sub.branch} · ${sub.semester} · Code: ${sub.code}`;
  if (descEl) descEl.textContent = sub.description;

  if (sylEl) {
    sylEl.innerHTML = sub.syllabus.map((u, idx) => `
      <div class="list-group-item d-flex align-items-center justify-content-between py-3">
        <div>
          <span class="badge bg-primary-subtle text-primary me-2">Unit ${idx + 1}</span>
          <span class="fw-medium">${CC_UTILS.escapeHtml(u)}</span>
        </div>
        <a href="notes.html?q=${encodeURIComponent(sub.name)}" class="btn btn-sm btn-outline-primary">Notes</a>
      </div>
    `).join('');
  }

  if (notesEl) {
    const allRes = CC_UTILS.getAllResources();
    const subKey = (sub.title || '').toLowerCase();
    const notes = allRes.filter(n => n.subjectId === sub.id || (n.subject && subKey && n.subject.toLowerCase().includes(subKey))).slice(0, 12);
    const list = notes.length ? notes : allRes.slice(0, 2);
    notesEl.innerHTML = list.map(n => `<div class="col-md-6">${CC_COMPONENTS.renderNoteCard(n, false)}</div>`).join('');
  }

  if (videosEl) {
    const vids = CC_DATA.videos.filter(v => v.subjectId === sub.id);
    const list = vids.length ? vids : CC_DATA.videos.slice(0, 2);
    videosEl.innerHTML = list.map(v => `<div class="col-md-6">${CC_COMPONENTS.renderVideoCard(v)}</div>`).join('');
  }
}
