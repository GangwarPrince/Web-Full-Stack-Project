/**
 * auth.js — Login / Register
 * Runs only on index.html (the auth page).
 * On successful login → redirects to /dashboard.html
 */

// ── DOM references ─────────────────────────────────────────────
const tabLogin      = document.getElementById('tabLogin');
const tabRegister   = document.getElementById('tabRegister');
const formLogin     = document.getElementById('formLogin');
const formRegister  = document.getElementById('formRegister');
const loginMessage    = document.getElementById('loginMessage');
const registerMessage = document.getElementById('registerMessage');

const loginEmail    = document.getElementById('loginEmail');
const loginPassword = document.getElementById('loginPassword');

const regName     = document.getElementById('regName');
const regEmail    = document.getElementById('regEmail');
const regPassword = document.getElementById('regPassword');
const regBranch   = document.getElementById('regBranch');
const regSemester = document.getElementById('regSemester');
const regSubjects = document.getElementById('regSubjects');

// ── Helpers ────────────────────────────────────────────────────

function showMessage(el, text, isError = false) {
  el.textContent = text;
  el.className = `form-message ${isError ? 'error' : 'success'}`;
}

function clearMessage(el) {
  el.textContent = '';
  el.className = 'form-message';
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

function setButtonLoading(btn, loading) {
  btn.disabled = loading;
  btn.dataset.originalText ??= btn.textContent;
  btn.textContent = loading ? 'Please wait…' : btn.dataset.originalText;
}

// ── Tab switching ──────────────────────────────────────────────

function showTab(active) {
  const isLogin = active === 'login';
  tabLogin.classList.toggle('active', isLogin);
  tabRegister.classList.toggle('active', !isLogin);
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  formLogin.classList.toggle('hidden', !isLogin);
  formRegister.classList.toggle('hidden', isLogin);
  clearMessage(loginMessage);
  clearMessage(registerMessage);
}

tabLogin.addEventListener('click', () => showTab('login'));
tabRegister.addEventListener('click', () => showTab('register'));

// ── Login ──────────────────────────────────────────────────────

formLogin.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(loginMessage);

  const email    = loginEmail.value.trim();
  const password = loginPassword.value;

  if (!email || !password) {
    showMessage(loginMessage, 'Email and password are required.', true);
    return;
  }

  const btn = document.getElementById('loginSubmit');
  setButtonLoading(btn, true);

  try {
    await postJson('/api/auth/login', { email, password });
    showMessage(loginMessage, 'Login successful. Redirecting…');
    globalThis.location.href = '/dashboard.html';
  } catch (error) {
    showMessage(loginMessage, error.message, true);
    loginPassword.value = '';
  } finally {
    setButtonLoading(btn, false);
  }
});

// ── Register ───────────────────────────────────────────────────

formRegister.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(registerMessage);

  const name     = regName.value.trim();
  const email    = regEmail.value.trim();
  const password = regPassword.value;
  const branch   = regBranch.value.trim();
  const semester = regSemester.value.trim();
  const subjects = regSubjects.value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (!name || !email || !password) {
    showMessage(registerMessage, 'All fields are required.', true);
    return;
  }

  if (password.length < 6) {
    showMessage(registerMessage, 'Password must be at least 6 characters.', true);
    return;
  }

  const btn = document.getElementById('registerSubmit');
  setButtonLoading(btn, true);

  try {
    const data = await postJson('/api/auth/register', {
      name,
      email,
      password,
      branch,
      semester: semester ? Number(semester) : null,
      subjects
    });
    showMessage(registerMessage, `${data.message} You can now login.`);
    regName.value = '';
    regEmail.value = '';
    regPassword.value = '';
    regBranch.value = '';
    regSemester.value = '';
    regSubjects.value = '';
    // Auto-switch to login tab after successful registration
    setTimeout(() => showTab('login'), 1400);
  } catch (error) {
    showMessage(registerMessage, error.message, true);
    regPassword.value = '';
  } finally {
    setButtonLoading(btn, false);
  }
});

// Login page is always shown first — no auto-redirect on load.
