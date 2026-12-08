/**
 * Online Examination System - Frontend Script
 * Handles: nav toggle, auth (register/login/logout), dashboards, exam taking, admin CRUD.
 */

const API = {
  async request(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      credentials: 'same-origin',
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.message || 'Request failed.');
      error.status = res.status;
      throw error;
    }
    return data;
  },
  get(url) {
    return this.request(url);
  },
  post(url, body) {
    return this.request(url, { method: 'POST', body: JSON.stringify(body) });
  },
  put(url, body) {
    return this.request(url, { method: 'PUT', body: JSON.stringify(body) });
  },
  del(url) {
    return this.request(url, { method: 'DELETE' });
  },
};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showMessage(el, text, type) {
  if (!el) return;
  el.className = 'alert alert-' + (type || 'info');
  el.textContent = text;
  el.style.display = 'block';
}

function hideMessage(el) {
  if (!el) return;
  el.style.display = 'none';
  el.textContent = '';
}

function setFieldError(input, message) {
  if (!input) return;
  const field = input.closest('.field');
  const error = field ? field.querySelector('.field-error') : null;
  if (error) error.textContent = message || '';
  input.classList.toggle('input-error', !!message);
}

function clearFieldError(input) {
  setFieldError(input, '');
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

async function getCurrentUser() {
  try {
    const data = await API.get('/api/auth/me');
    return data.user;
  } catch (e) {
    return null;
  }
}

async function logout() {
  try {
    await API.post('/api/auth/logout', {});
  } catch (e) {
    // ignore
  }
  window.location.href = '/login.html';
}

async function protectPage(role) {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = '/login.html?error=Please+log+in+first.';
    return null;
  }
  if (role && role !== 'any' && user.role !== role) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return null;
  }
  return user;
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* -----------------------------
   Shared UI
----------------------------- */
function initSharedUI() {
  const navToggle = $('navToggle');
  const siteNav = $('siteNav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      const isOpen = siteNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = $(targetId);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    });
  });

  document.querySelectorAll('[data-logout]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      logout();
    });
  });

  const pageMessage = $('pageMessage');
  if (pageMessage) {
    const err = getQueryParam('error');
    const ok = getQueryParam('success');
    if (err) showMessage(pageMessage, err, 'error');
    else if (ok) showMessage(pageMessage, ok, 'success');
  }
}

/* -----------------------------
   Home page
----------------------------- */
async function initHomePage() {
  const user = await getCurrentUser();
  if (!user) return;

  const navLogin = $('navLogin');
  const navRegister = $('navRegister');
  const heroActions = $('heroActions');
  const dashUrl = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
  const dashLabel = user.role === 'admin' ? 'Admin Dashboard' : 'My Dashboard';

  if (navLogin) {
    navLogin.textContent = dashLabel;
    navLogin.href = dashUrl;
  }
  if (navRegister) {
    navRegister.textContent = 'Logout';
    navRegister.href = '#';
    navRegister.classList.remove('btn', 'btn-small');
    navRegister.addEventListener('click', function (e) {
      e.preventDefault();
      logout();
    });
  }
  if (heroActions) {
    heroActions.innerHTML = '<a class="btn" href="' + dashUrl + '">Go to ' + dashLabel.toLowerCase() + '</a>';
  }
}

/* -----------------------------
   Register page
----------------------------- */
async function initRegisterPage() {
  const form = $('registerForm');
  if (!form) return;

  const user = await getCurrentUser();
  if (user) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return;
  }

  const fullName = $('fullName');
  const email = $('email');
  const password = $('password');
  const confirmPassword = $('confirmPassword');
  const terms = $('terms');
  const termsError = $('termsError');
  const pageMessage = $('pageMessage');
  const submitBtn = $('registerBtn');

  function validateName() {
    const v = fullName.value.trim();
    if (!v) { setFieldError(fullName, 'Full name is required.'); return false; }
    if (v.length < 3) { setFieldError(fullName, 'Name must be at least 3 characters.'); return false; }
    if (!/^[A-Za-z\s'.-]+$/.test(v)) { setFieldError(fullName, 'Name may contain letters, spaces, apostrophes and hyphens only.'); return false; }
    clearFieldError(fullName);
    return true;
  }
  function validateEmail() {
    const v = email.value.trim();
    if (!v) { setFieldError(email, 'Email address is required.'); return false; }
    if (!isValidEmail(v)) { setFieldError(email, 'Please enter a valid email address.'); return false; }
    clearFieldError(email);
    return true;
  }
  function validatePassword() {
    const v = password.value;
    if (!v) { setFieldError(password, 'Password is required.'); return false; }
    if (v.length < 8) { setFieldError(password, 'Password must be at least 8 characters long.'); return false; }
    if (!/[A-Z]/.test(v) || !/[a-z]/.test(v) || !/[0-9]/.test(v)) {
      setFieldError(password, 'Use at least one uppercase letter, one lowercase letter and one number.');
      return false;
    }
    clearFieldError(password);
    return true;
  }
  function validateConfirm() {
    const v = confirmPassword.value;
    if (!v) { setFieldError(confirmPassword, 'Please confirm your password.'); return false; }
    if (v !== password.value) { setFieldError(confirmPassword, 'Passwords do not match.'); return false; }
    clearFieldError(confirmPassword);
    return true;
  }
  function validateTerms() {
    if (!terms.checked) { termsError.textContent = 'You must agree before registering.'; return false; }
    termsError.textContent = '';
    return true;
  }

  fullName.addEventListener('blur', validateName);
  email.addEventListener('blur', validateEmail);
  password.addEventListener('blur', function () { validatePassword(); if (confirmPassword.value) validateConfirm(); });
  confirmPassword.addEventListener('blur', validateConfirm);

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideMessage(pageMessage);

    const ok = validateName() & validateEmail() & validatePassword() & validateConfirm() & validateTerms();
    if (!ok) {
      const first = form.querySelector('.input-error');
      if (first) first.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';
    try {
      const data = await API.post('/api/auth/register', {
        fullName: fullName.value.trim(),
        email: email.value.trim(),
        password: password.value,
      });
      showMessage(pageMessage, data.message || 'Registration successful.', 'success');
      form.reset();
      setTimeout(function () {
        window.location.href = '/login.html?success=Registration+successful.+Please+sign+in.';
      }, 900);
    } catch (err) {
      showMessage(pageMessage, err.message || 'Registration failed.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create account';
    }
  });
}

/* -----------------------------
   Login page
----------------------------- */
async function initLoginPage() {
  const form = $('loginForm');
  if (!form) return;

  const user = await getCurrentUser();
  if (user) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return;
  }

  const email = $('email');
  const password = $('password');
  const pageMessage = $('pageMessage');
  const submitBtn = $('loginBtn');

  function validateEmail() {
    const v = email.value.trim();
    if (!v) { setFieldError(email, 'Email address is required.'); return false; }
    if (!isValidEmail(v)) { setFieldError(email, 'Please enter a valid email address.'); return false; }
    clearFieldError(email);
    return true;
  }
  function validatePassword() {
    const v = password.value;
    if (!v) { setFieldError(password, 'Password is required.'); return false; }
    clearFieldError(password);
    return true;
  }

  email.addEventListener('blur', validateEmail);
  password.addEventListener('blur', validatePassword);

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideMessage(pageMessage);

    const ok = validateEmail() && validatePassword();
    if (!ok) {
      const first = form.querySelector('.input-error');
      if (first) first.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';
    try {
      const data = await API.post('/api/auth/login', {
        email: email.value.trim(),
        password: password.value,
      });
      const loggedIn = data.user;
      window.location.href = loggedIn.role === 'admin' ? '/admin.html' : '/dashboard.html';
    } catch (err) {
      showMessage(pageMessage, err.message || 'Login failed.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign in';
    }
  });
}/* -----------------------------
   Student dashboard
----------------------------- */
async function initDashboardPage() {
  const user = await protectPage('student');
  if (!user) return;

  $('welcomeTitle').textContent = 'Welcome, ' + user.fullName;
  $('welcomeText').textContent = 'Signed in as ' + user.email + '. Choose an exam when you are ready.';

  const pageMessage = $('pageMessage');
  const examsContainer = $('examsContainer');
  const resultsContainer = $('resultsContainer');

  async function loadExams() {
    try {
      const data = await API.get('/api/exams');
      const exams = data.exams || [];
      $('statExams').textContent = String(exams.length);

      if (exams.length === 0) {
        examsContainer.innerHTML = '<div class="empty-state"><p>No exams are available right now. Please check back later.</p></div>';
        return;
      }

      let html = '<table><thead><tr><th>Exam</th><th>Description</th><th>Duration</th><th>Questions</th><th>Action</th></tr></thead><tbody>';
      exams.forEach(function (exam) {
        html += '<tr>' +
          '<td><strong>' + escapeHtml(exam.title) + '</strong></td>' +
          '<td>' + escapeHtml(exam.description || '-') + '</td>' +
          '<td>' + Number(exam.duration_minutes) + ' min</td>' +
          '<td>' + Number(exam.question_count) + '</td>' +
          '<td><a class="btn btn-small" href="/exam.html?id=' + encodeURIComponent(exam.id) + '">Start exam</a></td>' +
          '</tr>';
      });
      html += '</tbody></table>';
      examsContainer.innerHTML = html;
    } catch (err) {
      examsContainer.innerHTML = '<p class="muted">Unable to load exams.</p>';
      showMessage(pageMessage, err.message || 'Failed to load exams.', 'error');
    }
  }

  async function loadResults() {
    try {
      const data = await API.get('/api/results/mine');
      const results = data.results || [];
      $('statCompleted').textContent = String(results.length);

      if (results.length > 0) {
        const avg = results.reduce(function (sum, r) { return sum + Number(r.percentage); }, 0) / results.length;
        $('statAverage').textContent = avg.toFixed(1) + '%';
      } else {
        $('statAverage').textContent = '-';
      }

      if (results.length === 0) {
        resultsContainer.innerHTML = '<div class="empty-state"><p>You have not taken any exams yet.</p></div>';
        return;
      }

      let html = '<table><thead><tr><th>Exam</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Date</th></tr></thead><tbody>';
      results.forEach(function (r) {
        const pass = ['A', 'B', 'C', 'D'].indexOf(r.grade) !== -1;
        html += '<tr>' +
          '<td>' + escapeHtml(r.exam_title) + '</td>' +
          '<td>' + Number(r.score) + ' / ' + Number(r.total_marks) + '</td>' +
          '<td>' + Number(r.percentage).toFixed(2) + '%</td>' +
          '<td><span class="badge ' + (pass ? 'badge-green' : 'badge-red') + '">' + escapeHtml(r.grade) + '</span></td>' +
          '<td>' + escapeHtml(formatDate(r.taken_at)) + '</td>' +
          '</tr>';
      });
      html += '</tbody></table>';
      resultsContainer.innerHTML = html;
    } catch (err) {
      resultsContainer.innerHTML = '<p class="muted">Unable to load results.</p>';
    }
  }

  await Promise.all([loadExams(), loadResults()]);
}

/* -----------------------------
   Exam page
----------------------------- */
async function initExamPage() {
  const user = await protectPage('student');
  if (!user) return;

  const examId = Number(getQueryParam('id'));
  const pageMessage = $('pageMessage');
  const examTitle = $('examTitle');
  const examMeta = $('examMeta');
  const examLayout = $('examLayout');
  const questionsContainer = $('questionsContainer');
  const examForm = $('examForm');
  const submitBtn = $('submitBtn');
  const timerDisplay = $('timerDisplay');
  const progressText = $('progressText');
  const totalText = $('totalText');
  const resultCard = $('resultCard');

  if (!Number.isInteger(examId) || examId <= 0) {
    showMessage(pageMessage, 'No exam was selected. Please go back to the dashboard.', 'error');
    examTitle.textContent = 'Exam not found';
    examMeta.textContent = '';
    return;
  }

  let exam = null;
  let questions = [];
  let remainingSeconds = 0;
  let timerHandle = null;
  let submitted = false;

  function updateProgress() {
    const answered = examForm.querySelectorAll('input[type="radio"]:checked').length;
    progressText.textContent = String(answered);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function startTimer() {
    timerDisplay.textContent = formatTime(remainingSeconds);
    timerHandle = setInterval(function () {
      remainingSeconds -= 1;
      if (remainingSeconds < 0) remainingSeconds = 0;
      timerDisplay.textContent = formatTime(remainingSeconds);
      timerDisplay.classList.toggle('warning', remainingSeconds <= 120 && remainingSeconds > 30);
      timerDisplay.classList.toggle('danger', remainingSeconds <= 30);
      if (remainingSeconds <= 0) {
        stopTimer();
        if (!submitted) {
          alert('Time is up. Your exam will be submitted now.');
          submitExam(true);
        }
      }
    }, 1000);
  }

  function renderQuestions() {
    totalText.textContent = String(questions.length);
    let html = '';
    questions.forEach(function (q, index) {
      const name = 'q_' + q.id;
      html += '<div class="question-block" data-question-id="' + q.id + '">' +
        '<p class="question-text"><span class="q-num">Q' + (index + 1) + '.</span> ' + escapeHtml(q.question_text) +
        ' <span class="muted" style="font-size:13px;">(' + Number(q.marks) + ' mark' + (Number(q.marks) === 1 ? '' : 's') + ')</span></p>' +
        ['A', 'B', 'C', 'D'].map(function (opt) {
          const text = q['option_' + opt.toLowerCase()];
          return '<label class="option-label">' +
            '<input type="radio" name="' + name + '" value="' + opt + '">' +
            '<span><strong>' + opt + '.</strong> ' + escapeHtml(text) + '</span>' +
            '</label>';
        }).join('') +
        '</div>';
    });
    questionsContainer.innerHTML = html;

    questionsContainer.querySelectorAll('input[type="radio"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        const group = radio.name;
        questionsContainer.querySelectorAll('input[name="' + group + '"]').forEach(function (r) {
          r.closest('.option-label').classList.toggle('selected', r.checked);
        });
        updateProgress();
      });
    });
    updateProgress();
  }

  async function submitExam(auto) {
    if (submitted) return;

    const answers = {};
    questions.forEach(function (q) {
      const checked = examForm.querySelector('input[name="q_' + q.id + '"]:checked');
      if (checked) answers[q.id] = checked.value;
    });

    if (!auto) {
      const unanswered = questions.length - Object.keys(answers).length;
      if (unanswered > 0) {
        const ok = confirm('You have ' + unanswered + ' unanswered question(s). Submit anyway?');
        if (!ok) return;
      }
    }

    submitted = true;
    stopTimer();
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    try {
      const data = await API.post('/api/results/submit', { exam_id: examId, answers: answers });
      const r = data.result;
      examLayout.style.display = 'none';
      resultCard.style.display = 'block';
      $('resultTitle').textContent = exam.title;
      $('resultScore').textContent = Number(r.percentage).toFixed(2) + '%';
      $('resultMarks').textContent = r.score + ' / ' + r.total_marks;
      $('resultPercent').textContent = Number(r.percentage).toFixed(2) + '%';
      $('resultGradeValue').textContent = r.grade;
      const pass = ['A', 'B', 'C', 'D'].indexOf(r.grade) !== -1;
      $('resultGrade').innerHTML = 'Grade: <span class="badge ' + (pass ? 'badge-green' : 'badge-red') + '" style="font-size:14px;">' + escapeHtml(r.grade) + '</span> ' +
        (pass ? '<span class="muted">(Pass)</span>' : '<span class="muted">(Fail)</span>');
      showMessage(pageMessage, 'Your exam was submitted successfully.', 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      submitted = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit exam';
      showMessage(pageMessage, err.message || 'Failed to submit exam.', 'error');
    }
  }

  examForm.addEventListener('submit', function (e) {
    e.preventDefault();
    submitExam(false);
  });

  window.addEventListener('beforeunload', function (e) {
    if (!submitted && questions.length > 0) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  try {
    const data = await API.get('/api/exams/' + examId);
    exam = data.exam;
    questions = data.questions || [];

    examTitle.textContent = exam.title;
    examMeta.textContent = (exam.description ? exam.description + ' - ' : '') + questions.length + ' question(s) - ' + Number(exam.duration_minutes) + ' minute(s)';

    if (questions.length === 0) {
      showMessage(pageMessage, 'This exam has no questions yet. Please contact the administrator.', 'info');
      return;
    }

    renderQuestions();
    remainingSeconds = Number(exam.duration_minutes) * 60;
    examLayout.style.display = 'grid';
    startTimer();
  } catch (err) {
    examTitle.textContent = 'Unable to load exam';
    examMeta.textContent = '';
    showMessage(pageMessage, err.message || 'Failed to load exam.', 'error');
  }
}
/* -----------------------------
   Admin dashboard
----------------------------- */
async function initAdminPage() {
  const user = await protectPage('admin');
  if (!user) return;

  $('welcomeTitle').textContent = 'Welcome, ' + user.fullName;
  $('welcomeText').textContent = 'Signed in as ' + user.email + '. Use this panel to manage the system.';

  const pageMessage = $('pageMessage');
  const examsContainer = $('examsContainer');
  const questionsContainer = $('questionsContainer');
  const questionExamFilter = $('questionExamFilter');
  const questionExamSelect = $('questionExam');

  let examsCache = [];
  let questionsCache = [];

  function openModal(modal) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal(modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function fillExamSelects() {
    const options = '<option value="">Select an exam</option>' + examsCache.map(function (e) {
      return '<option value="' + e.id + '">' + escapeHtml(e.title) + '</option>';
    }).join('');
    questionExamSelect.innerHTML = options;

    const currentFilter = questionExamFilter.value;
    questionExamFilter.innerHTML = '<option value="">All exams</option>' + examsCache.map(function (e) {
      return '<option value="' + e.id + '">' + escapeHtml(e.title) + '</option>';
    }).join('');
    questionExamFilter.value = currentFilter;
  }

  async function loadStats() {
    try {
      const data = await API.get('/api/results/summary/stats');
      $('statStudents').textContent = String(data.totalStudents ?? 0);
      $('statExams').textContent = String(data.totalExams ?? 0);
      $('statQuestions').textContent = String(data.totalQuestions ?? 0);
      $('statResults').textContent = String(data.totalResults ?? 0);
    } catch (e) {
      // ignore stats errors
    }
  }

  async function loadExams() {
    try {
      const data = await API.get('/api/exams');
      examsCache = data.exams || [];
      fillExamSelects();

      if (examsCache.length === 0) {
        examsContainer.innerHTML = '<div class="empty-state"><p>No exams yet. Create your first exam.</p></div>';
        return;
      }

      let html = '<table><thead><tr><th>Title</th><th>Description</th><th>Duration</th><th>Questions</th><th>Actions</th></tr></thead><tbody>';
      examsCache.forEach(function (exam) {
        html += '<tr>' +
          '<td><strong>' + escapeHtml(exam.title) + '</strong></td>' +
          '<td>' + escapeHtml(exam.description || '-') + '</td>' +
          '<td>' + Number(exam.duration_minutes) + ' min</td>' +
          '<td>' + Number(exam.question_count) + '</td>' +
          '<td class="table-actions">' +
            '<button class="btn btn-small btn-muted" data-edit-exam="' + exam.id + '">Edit</button>' +
            '<button class="btn btn-small btn-danger" data-delete-exam="' + exam.id + '">Delete</button>' +
          '</td>' +
          '</tr>';
      });
      html += '</tbody></table>';
      examsContainer.innerHTML = html;

      examsContainer.querySelectorAll('[data-edit-exam]').forEach(function (btn) {
        btn.addEventListener('click', function () { openEditExam(Number(btn.getAttribute('data-edit-exam'))); });
      });
      examsContainer.querySelectorAll('[data-delete-exam]').forEach(function (btn) {
        btn.addEventListener('click', function () { deleteExam(Number(btn.getAttribute('data-delete-exam'))); });
      });
    } catch (err) {
      examsContainer.innerHTML = '<p class="muted">Unable to load exams.</p>';
      showMessage(pageMessage, err.message || 'Failed to load exams.', 'error');
    }
  }

  async function loadQuestions() {
    try {
      const examId = questionExamFilter.value;
      const url = examId ? '/api/questions?exam_id=' + encodeURIComponent(examId) : '/api/questions';
      const data = await API.get(url);
      questionsCache = data.questions || [];

      if (questionsCache.length === 0) {
        questionsContainer.innerHTML = '<div class="empty-state"><p>No questions found. Add a question to an exam.</p></div>';
        return;
      }

      let html = '<table><thead><tr><th>Exam</th><th>Question</th><th>Correct</th><th>Marks</th><th>Actions</th></tr></thead><tbody>';
      questionsCache.forEach(function (q) {
        html += '<tr>' +
          '<td>' + escapeHtml(q.exam_title) + '</td>' +
          '<td>' + escapeHtml(q.question_text) + '</td>' +
          '<td><span class="badge badge-gray">' + escapeHtml(q.correct_option) + '</span></td>' +
          '<td>' + Number(q.marks) + '</td>' +
          '<td class="table-actions">' +
            '<button class="btn btn-small btn-muted" data-edit-question="' + q.id + '">Edit</button>' +
            '<button class="btn btn-small btn-danger" data-delete-question="' + q.id + '">Delete</button>' +
          '</td>' +
          '</tr>';
      });
      html += '</tbody></table>';
      questionsContainer.innerHTML = html;

      questionsContainer.querySelectorAll('[data-edit-question]').forEach(function (btn) {
        btn.addEventListener('click', function () { openEditQuestion(Number(btn.getAttribute('data-edit-question'))); });
      });
      questionsContainer.querySelectorAll('[data-delete-question]').forEach(function (btn) {
        btn.addEventListener('click', function () { deleteQuestion(Number(btn.getAttribute('data-delete-question'))); });
      });
    } catch (err) {
      questionsContainer.innerHTML = '<p class="muted">Unable to load questions.</p>';
    }
  }

  async function loadResults() {
    const resultsContainer = $('resultsContainer');
    if (!resultsContainer) return;
    try {
      const data = await API.get('/api/results');
      const results = data.results || [];
      if (results.length === 0) {
        resultsContainer.innerHTML = '<div class="empty-state"><p>No results have been submitted yet.</p></div>';
        return;
      }
      let html = '<table><thead><tr><th>Student</th><th>Exam</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Date</th><th>Action</th></tr></thead><tbody>';
      results.forEach(function (r) {
        const pass = ['A', 'B', 'C', 'D'].indexOf(r.grade) !== -1;
        html += '<tr>' +
          '<td>' + escapeHtml(r.full_name) + '<br><span class="muted" style="font-size:12px;">' + escapeHtml(r.email) + '</span></td>' +
          '<td>' + escapeHtml(r.exam_title) + '</td>' +
          '<td>' + Number(r.score) + ' / ' + Number(r.total_marks) + '</td>' +
          '<td>' + Number(r.percentage).toFixed(2) + '%</td>' +
          '<td><span class="badge ' + (pass ? 'badge-green' : 'badge-red') + '">' + escapeHtml(r.grade) + '</span></td>' +
          '<td>' + escapeHtml(formatDate(r.taken_at)) + '</td>' +
          '<td><button class="btn btn-small btn-danger" data-delete-result="' + r.id + '">Delete</button></td>' +
          '</tr>';
      });
      html += '</tbody></table>';
      resultsContainer.innerHTML = html;
      resultsContainer.querySelectorAll('[data-delete-result]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = btn.getAttribute('data-delete-result');
          if (!confirm('Delete this result? This cannot be undone.')) return;
          try {
            await API.del('/api/results/' + id);
            showMessage(pageMessage, 'Result deleted.', 'success');
            await Promise.all([loadResults(), loadStats()]);
          } catch (err) {
            showMessage(pageMessage, err.message || 'Failed to delete result.', 'error');
          }
        });
      });
    } catch (err) {
      resultsContainer.innerHTML = '<p class="muted">Unable to load results.</p>';
    }
  }

  // Exam modal
  const examModal = $('examModal');
  const examForm = $('examForm');
  const examModalMessage = $('examModalMessage');

  function resetExamForm() {
    $('examId').value = '';
    $('examTitleInput').value = '';
    $('examDescription').value = '';
    $('examDuration').value = '30';
    examForm.querySelectorAll('.field-error').forEach(function (el) { el.textContent = ''; });
    examForm.querySelectorAll('.input-error').forEach(function (el) { el.classList.remove('input-error'); });
    hideMessage(examModalMessage);
  }

  function openNewExam() {
    resetExamForm();
    $('examModalTitle').textContent = 'New exam';
    openModal(examModal);
  }

  function openEditExam(id) {
    const exam = examsCache.find(function (e) { return e.id === id; });
    if (!exam) return;
    resetExamForm();
    $('examModalTitle').textContent = 'Edit exam';
    $('examId').value = String(exam.id);
    $('examTitleInput').value = exam.title;
    $('examDescription').value = exam.description || '';
    $('examDuration').value = String(exam.duration_minutes);
    openModal(examModal);
  }

  async function deleteExam(id) {
    const exam = examsCache.find(function (e) { return e.id === id; });
    if (!confirm('Delete the exam "' + (exam ? exam.title : id) + '"? Its questions and results will also be removed.')) return;
    try {
      await API.del('/api/exams/' + id);
      showMessage(pageMessage, 'Exam deleted.', 'success');
      await Promise.all([loadExams(), loadQuestions(), loadResults(), loadStats()]);
    } catch (err) {
      showMessage(pageMessage, err.message || 'Failed to delete exam.', 'error');
    }
  }

  examForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideMessage(examModalMessage);

    const id = $('examId').value;
    const title = $('examTitleInput');
    const duration = $('examDuration');
    let ok = true;

    if (title.value.trim().length < 3) { setFieldError(title, 'Title must be at least 3 characters.'); ok = false; } else { clearFieldError(title); }
    const dur = Number(duration.value);
    if (!Number.isInteger(dur) || dur < 1 || dur > 300) { setFieldError(duration, 'Duration must be between 1 and 300 minutes.'); ok = false; } else { clearFieldError(duration); }
    if (!ok) return;

    const payload = {
      title: title.value.trim(),
      description: $('examDescription').value.trim(),
      duration_minutes: dur,
    };

    const btn = $('saveExamBtn');
    btn.disabled = true;
    try {
      if (id) {
        await API.put('/api/exams/' + id, payload);
        showMessage(pageMessage, 'Exam updated.', 'success');
      } else {
        await API.post('/api/exams', payload);
        showMessage(pageMessage, 'Exam created.', 'success');
      }
      closeModal(examModal);
      await Promise.all([loadExams(), loadStats()]);
    } catch (err) {
      showMessage(examModalMessage, err.message || 'Failed to save exam.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // Question modal
  const questionModal = $('questionModal');
  const questionForm = $('questionForm');
  const questionModalMessage = $('questionModalMessage');

  function resetQuestionForm() {
    $('questionId').value = '';
    $('questionExam').value = questionExamFilter.value || '';
    $('questionText').value = '';
    $('optionA').value = '';
    $('optionB').value = '';
    $('optionC').value = '';
    $('optionD').value = '';
    $('correctOption').value = '';
    $('questionMarks').value = '1';
    questionForm.querySelectorAll('.field-error').forEach(function (el) { el.textContent = ''; });
    questionForm.querySelectorAll('.input-error').forEach(function (el) { el.classList.remove('input-error'); });
    hideMessage(questionModalMessage);
  }

  function openNewQuestion() {
    if (examsCache.length === 0) {
      showMessage(pageMessage, 'Create an exam first before adding questions.', 'info');
      return;
    }
    resetQuestionForm();
    $('questionModalTitle').textContent = 'New question';
    openModal(questionModal);
  }

  function openEditQuestion(id) {
    const q = questionsCache.find(function (x) { return x.id === id; });
    if (!q) return;
    resetQuestionForm();
    $('questionModalTitle').textContent = 'Edit question';
    $('questionId').value = String(q.id);
    $('questionExam').value = String(q.exam_id);
    $('questionText').value = q.question_text;
    $('optionA').value = q.option_a;
    $('optionB').value = q.option_b;
    $('optionC').value = q.option_c;
    $('optionD').value = q.option_d;
    $('correctOption').value = q.correct_option;
    $('questionMarks').value = String(q.marks);
    openModal(questionModal);
  }

  async function deleteQuestion(id) {
    if (!confirm('Delete this question?')) return;
    try {
      await API.del('/api/questions/' + id);
      showMessage(pageMessage, 'Question deleted.', 'success');
      await Promise.all([loadQuestions(), loadExams(), loadStats()]);
    } catch (err) {
      showMessage(pageMessage, err.message || 'Failed to delete question.', 'error');
    }
  }

  questionForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideMessage(questionModalMessage);

    const id = $('questionId').value;
    const payload = {
      exam_id: Number($('questionExam').value),
      question_text: $('questionText').value.trim(),
      option_a: $('optionA').value.trim(),
      option_b: $('optionB').value.trim(),
      option_c: $('optionC').value.trim(),
      option_d: $('optionD').value.trim(),
      correct_option: $('correctOption').value,
      marks: Number($('questionMarks').value),
    };

    let ok = true;
    const examSel = $('questionExam');
    const qText = $('questionText');
    const oA = $('optionA');
    const oB = $('optionB');
    const oC = $('optionC');
    const oD = $('optionD');
    const corr = $('correctOption');
    const marks = $('questionMarks');

    if (!payload.exam_id) { setFieldError(examSel, 'Select an exam.'); ok = false; } else { clearFieldError(examSel); }
    if (payload.question_text.length < 5) { setFieldError(qText, 'Question text must be at least 5 characters.'); ok = false; } else { clearFieldError(qText); }
    [['A', oA], ['B', oB], ['C', oC], ['D', oD]].forEach(function (pair) {
      if (!pair[1].value.trim()) { setFieldError(pair[1], 'Option ' + pair[0] + ' is required.'); ok = false; } else { clearFieldError(pair[1]); }
    });
    const opts = [payload.option_a.toLowerCase(), payload.option_b.toLowerCase(), payload.option_c.toLowerCase(), payload.option_d.toLowerCase()].filter(Boolean);
    if (new Set(opts).size !== opts.length) { setFieldError(oA, 'Options must be different from each other.'); ok = false; }
    if (!['A', 'B', 'C', 'D'].includes(payload.correct_option)) { setFieldError(corr, 'Select the correct option.'); ok = false; } else { clearFieldError(corr); }
    if (!Number.isInteger(payload.marks) || payload.marks < 1 || payload.marks > 100) { setFieldError(marks, 'Marks must be between 1 and 100.'); ok = false; } else { clearFieldError(marks); }
    if (!ok) return;

    const btn = $('saveQuestionBtn');
    btn.disabled = true;
    try {
      if (id) {
        await API.put('/api/questions/' + id, payload);
        showMessage(pageMessage, 'Question updated.', 'success');
      } else {
        await API.post('/api/questions', payload);
        showMessage(pageMessage, 'Question added.', 'success');
      }
      closeModal(questionModal);
      await Promise.all([loadQuestions(), loadExams(), loadStats()]);
    } catch (err) {
      showMessage(questionModalMessage, err.message || 'Failed to save question.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // Wire up
  $('btnNewExam').addEventListener('click', openNewExam);
  $('btnNewQuestion').addEventListener('click', openNewQuestion);
  $('examModalClose').addEventListener('click', function () { closeModal(examModal); });
  $('cancelExamBtn').addEventListener('click', function () { closeModal(examModal); });
  $('questionModalClose').addEventListener('click', function () { closeModal(questionModal); });
  $('cancelQuestionBtn').addEventListener('click', function () { closeModal(questionModal); });
  questionExamFilter.addEventListener('change', loadQuestions);

  [examModal, questionModal].forEach(function (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal(modal);
    });
  });

  await loadExams();
  await Promise.all([loadQuestions(), loadResults(), loadStats()]);
}

/* -----------------------------
   Bootstrap
----------------------------- */
document.addEventListener('DOMContentLoaded', function () {
  initSharedUI();

  const page = document.body.dataset.page;
  if (page === 'home') initHomePage();
  if (page === 'register') initRegisterPage();
  if (page === 'login') initLoginPage();
  if (page === 'dashboard') initDashboardPage();
  if (page === 'exam') initExamPage();
  if (page === 'admin') initAdminPage();
});
