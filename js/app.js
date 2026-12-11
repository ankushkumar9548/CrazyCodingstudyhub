/* ==========================================================================
   CrazyCoding Study Hub - Global App & Homepage Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const activePage = document.body.dataset.page || 'home';
  CC_COMPONENTS.renderNavbar(activePage);
  CC_COMPONENTS.renderFooter();

  if (activePage === 'home') {
    initHomePage();
  }
});

function initHomePage() {
  const u = CC_UTILS;
  const state = u.getState();

  const heroInput = document.getElementById('heroSearchInput');
  const heroDropdown = document.getElementById('heroSearchDropdown');
  const heroForm = document.getElementById('heroSearchForm');
  if (heroInput && heroDropdown) {
    CC_SEARCH.attachLiveSearch(heroInput, heroDropdown);
  }
  if (heroForm && heroInput) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = heroInput.value.trim();
      if (!q) {
        u.showToast('Type a keyword to search universities, degrees, or notes.', 'info');
        return;
      }
      window.location.href = `pages/notes.html?q=${encodeURIComponent(q)}`;
    });
  }

  const degreesGrid = document.getElementById('homeDegreesGrid');
  if (degreesGrid) {
    degreesGrid.innerHTML = CC_DATA.degrees.map(d => `
      <a href="pages/degree-details.html?id=${d.id}" class="cc-degree-card">
        <div class="cc-degree-icon"><i class="bi ${d.icon}"></i></div>
        <div>
          <div class="cc-degree-name">${u.escapeHtml(d.name)}</div>
          <div class="cc-degree-sub">${u.escapeHtml(d.subtitle)}</div>
        </div>
      </a>
    `).join('');
  }

  const notesList = document.getElementById('homeNotesList');
  if (notesList) {
    const featuredNotes = CC_DATA.notes.slice(0, 3);
    notesList.innerHTML = featuredNotes.map(n => CC_COMPONENTS.renderNoteCard(n, true)).join('');
  }

  const videosGrid = document.getElementById('homeVideosGrid');
  if (videosGrid) {
    const featuredVideos = CC_DATA.videos.slice(0, 2);
    videosGrid.innerHTML = featuredVideos.map(v => CC_COMPONENTS.renderVideoCard(v)).join('');
  }

  const dashName = document.getElementById('dashStudentName');
  const dashAvatar = document.getElementById('dashStudentAvatar');
  if (dashName) dashName.textContent = `${state.user.name} 👋`;
  if (dashAvatar) dashAvatar.src = state.user.avatar || 'assets/images/student-avatar.jpg';

  const statCourses = document.getElementById('statCourses');
  const statDownloads = document.getElementById('statDownloads');
  const statSaved = document.getElementById('statSaved');
  const statTests = document.getElementById('statTests');
  if (statCourses) statCourses.textContent = state.stats.courses;
  if (statDownloads) statDownloads.textContent = state.stats.downloads;
  if (statSaved) statSaved.textContent = state.stats.savedNotesCount;
  if (statTests) statTests.textContent = state.stats.testsTaken;

  const dsaProg = state.courseProgress['dsa-full'] || { title: 'Data Structures', unit: 'Unit 1 – Introduction', percent: 60 };
  const clTitle = document.getElementById('clTitle');
  const clUnit = document.getElementById('clUnit');
  const clPercent = document.getElementById('clPercent');
  const clBar = document.getElementById('clBar');
  if (clTitle) clTitle.textContent = dsaProg.title;
  if (clUnit) clUnit.textContent = dsaProg.unit;
  if (clPercent) clPercent.textContent = `${dsaProg.percent}%`;
  if (clBar) clBar.style.width = `${dsaProg.percent}%`;
}
