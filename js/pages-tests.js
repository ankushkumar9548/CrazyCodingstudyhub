/* ==========================================================================
   CrazyCoding Study Hub - MCQ Tests, Instructions, Live Exam & Results
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.subpage;
  if (page === 'tests') initTestsPage();
  if (page === 'test-instructions') initTestInstructionsPage();
  if (page === 'test-interface') initTestInterfacePage();
  if (page === 'results') initResultsPage();
});

function initTestsPage() {
  const grid = document.getElementById('testsGrid');
  if (!grid) return;

  grid.innerHTML = CC_DATA.tests.map(t => `
    <div class="col-lg-6">
      <div class="cc-card cc-card-hover p-4 h-100 d-flex flex-column justify-content-between">
        <div>
          <div class="d-flex justify-content-between align-items-start mb-2">
            <span class="badge bg-primary-subtle text-primary">${CC_UTILS.escapeHtml(t.degree)}</span>
            <span class="${t.access === 'Free' ? 'badge-free' : 'badge-premium'}">${t.access}</span>
          </div>
          <h3 class="h5 fw-bold mb-1">${CC_UTILS.escapeHtml(t.title)}</h3>
          <div class="text-secondary small mb-3">${CC_UTILS.escapeHtml(t.schedule)}</div>
          <div class="d-flex flex-wrap gap-3 small text-dark mb-3">
            <span><i class="bi bi-question-circle text-primary me-1"></i>${t.questions.length} Questions</span>
            <span><i class="bi bi-clock text-purple me-1"></i>${t.durationMinutes} Mins</span>
            <span><i class="bi bi-award text-success me-1"></i>${t.totalMarks} Marks</span>
            <span><i class="bi bi-bar-chart text-warning me-1"></i>${t.difficulty}</span>
          </div>
        </div>
        <a href="test-instructions.html?id=${t.id}" class="btn btn-cc-purple w-100">View Instructions &amp; Start</a>
      </div>
    </div>
  `).join('');
}

function initTestInstructionsPage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-quiz-1';
  const test = CC_DATA.tests.find(t => t.id === id) || CC_DATA.tests[0];
  const el = (sid) => document.getElementById(sid);

  if (el('instTitle')) el('instTitle').textContent = test.title;
  if (el('instMeta')) el('instMeta').textContent = `${test.schedule} · ${test.questions.length} Questions · ${test.durationMinutes} Minutes · ${test.totalMarks} Marks`;
  if (el('startTestBtn')) el('startTestBtn').href = `test-interface.html?id=${test.id}`;
}

function initTestInterfacePage() {
  const id = CC_UTILS.getQueryParam('id') || 'dsa-quiz-1';
  const test = CC_DATA.tests.find(t => t.id === id) || CC_DATA.tests[0];

  const titleEl = document.getElementById('examTitle');
  const timerEl = document.getElementById('examTimer');
  const qNumEl = document.getElementById('qNumber');
  const qTextEl = document.getElementById('qText');
  const optionsEl = document.getElementById('qOptions');
  const paletteEl = document.getElementById('qPalette');

  if (titleEl) titleEl.textContent = test.title;

  let current = 0;
  const answers = new Array(test.questions.length).fill(null);
  const marked = new Array(test.questions.length).fill(false);
  let secondsLeft = test.durationMinutes * 60;

  const submitExam = () => {
    clearInterval(timerInterval);
    let correctCount = 0;
    test.questions.forEach((q, i) => {
      if (answers[i] === q.answer) correctCount++;
    });
    const marksPerQ = test.totalMarks / test.questions.length;
    const score = Math.round(correctCount * marksPerQ);
    const accuracy = Math.round((correctCount / test.questions.length) * 100);

    const state = CC_UTILS.getState();
    state.stats.testsTaken += 1;
    state.testHistory.unshift({
      testId: test.id,
      title: test.title,
      score,
      total: test.totalMarks,
      correctCount,
      totalQuestions: test.questions.length,
      answers,
      accuracy,
      date: new Date().toISOString().slice(0, 10)
    });
    CC_UTILS.saveState(state);
    window.location.href = `results.html?id=${test.id}`;
  };

  const timerInterval = setInterval(() => {
    secondsLeft--;
    if (secondsLeft <= 0) { submitExam(); return; }
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    if (timerEl) timerEl.textContent = `${mins}:${secs}`;
  }, 1000);

  const renderPalette = () => {
    if (!paletteEl) return;
    paletteEl.innerHTML = test.questions.map((_, i) => {
      let cls = 'btn-outline-secondary';
      if (i === current) cls = 'btn-primary';
      else if (marked[i]) cls = 'btn-warning';
      else if (answers[i] !== null) cls = 'btn-success';
      return `<button type="button" class="btn btn-sm ${cls} fw-bold" style="width:38px;height:38px;" data-idx="${i}">${i + 1}</button>`;
    }).join('');

    paletteEl.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => { current = Number(b.dataset.idx); renderQuestion(); });
    });
  };

  const renderQuestion = () => {
    const q = test.questions[current];
    if (qNumEl) qNumEl.textContent = `Question ${current + 1} of ${test.questions.length}`;
    if (qTextEl) qTextEl.textContent = q.q;
    if (optionsEl) {
      optionsEl.innerHTML = q.options.map((opt, idx) => `
        <label class="d-flex align-items-center gap-3 p-3 rounded-3 border ${answers[current] === idx ? 'border-primary bg-primary-subtle' : 'bg-white'}" style="cursor:pointer;">
          <input type="radio" name="mcqOpt" value="${idx}" ${answers[current] === idx ? 'checked' : ''} class="form-check-input mt-0">
          <span class="fw-medium">${CC_UTILS.escapeHtml(opt)}</span>
        </label>
      `).join('');

      optionsEl.querySelectorAll('input').forEach(inp => {
        inp.addEventListener('change', (e) => { answers[current] = Number(e.target.value); renderQuestion(); });
      });
    }
    renderPalette();
  };

  document.getElementById('prevQBtn')?.addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); } });
  document.getElementById('nextQBtn')?.addEventListener('click', () => { if (current < test.questions.length - 1) { current++; renderQuestion(); } });
  document.getElementById('markReviewBtn')?.addEventListener('click', () => { marked[current] = !marked[current]; renderPalette(); });
  document.getElementById('clearAnsBtn')?.addEventListener('click', () => { answers[current] = null; renderQuestion(); });
  document.getElementById('submitExamBtn')?.addEventListener('click', submitExam);

  renderQuestion();
}

function initResultsPage() {
  const state = CC_UTILS.getState();
  const id = CC_UTILS.getQueryParam('id');
  const latest = (id && state.testHistory.find(h => h.testId === id)) || state.testHistory[0];
  const el = (sid) => document.getElementById(sid);
  if (!latest) return;

  const test = CC_DATA.tests.find(t => t.id === latest.testId) || CC_DATA.tests[0];
  if (el('resTitle')) el('resTitle').textContent = latest.title;
  if (el('resScore')) el('resScore').textContent = `${latest.score} / ${latest.total}`;
  if (el('resAccuracy')) el('resAccuracy').textContent = `${latest.accuracy}%`;
  if (el('resDate')) el('resDate').textContent = latest.date;

  const reviewEl = el('resReviewList');
  if (reviewEl && test) {
    reviewEl.innerHTML = test.questions.map((q, i) => {
      const userAns = latest.answers ? latest.answers[i] : q.answer;
      const isCorrect = userAns === q.answer;
      return `
        <div class="p-3 rounded-3 border mb-3 ${isCorrect ? 'border-success-subtle bg-success-subtle bg-opacity-10' : 'border-danger-subtle bg-danger-subtle bg-opacity-10'}">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
            <strong class="small">Q${i + 1}. ${CC_UTILS.escapeHtml(q.q)}</strong>
            <span class="badge ${isCorrect ? 'bg-success' : 'bg-danger'}">${isCorrect ? 'Correct' : 'Incorrect'}</span>
          </div>
          <div class="small text-dark mb-1">Your Answer: <strong>${userAns !== null && userAns !== undefined ? CC_UTILS.escapeHtml(q.options[userAns]) : 'Not Attempted'}</strong></div>
          <div class="small text-success mb-1">Correct Answer: <strong>${CC_UTILS.escapeHtml(q.options[q.answer])}</strong></div>
          <div class="small text-secondary">${CC_UTILS.escapeHtml(q.explanation)}</div>
        </div>
      `;
    }).join('');
  }
}
