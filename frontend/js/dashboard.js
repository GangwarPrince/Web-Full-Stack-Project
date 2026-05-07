/**
 * dashboard.js — Main Dashboard Logic
 * Runs only on dashboard.html.
 */

const userAvatar = document.getElementById('userAvatar');
const userNameLabel = document.getElementById('userNameLabel');
const userRoleLabel = document.getElementById('userRoleLabel');
const logoutButton = document.getElementById('logoutButton');
const connectionBadge = document.getElementById('connectionBadge');
const userInfoToggle = document.getElementById('userInfoToggle');
const profileDropdown = document.getElementById('profileDropdown');

const marksFileInput = document.getElementById('marksFileInput');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const uploadButton = document.getElementById('uploadButton');
const uploadProgress = document.getElementById('uploadProgress');
const uploadProgressBar = document.getElementById('uploadProgressBar');
const statusMessage = document.getElementById('statusMessage');

const summaryContent = document.getElementById('summaryContent');
const weakTopicsContent = document.getElementById('weakTopicsContent');
const resourcesContent = document.getElementById('resourcesContent');

const quickStats = document.getElementById('quickStats');
const qsOverall = document.getElementById('qsOverall');
const qsStrong = document.getElementById('qsStrong');
const qsWeak = document.getElementById('qsWeak');

const profileBranch = document.getElementById('profileBranch');
const profileSemester = document.getElementById('profileSemester');
const profileSubjects = document.getElementById('profileSubjects');
const saveProfileButton = document.getElementById('saveProfileButton');

const manualSubject = document.getElementById('manualSubject');
const manualScore = document.getElementById('manualScore');
const saveManualMarkButton = document.getElementById('saveManualMarkButton');
const manualStatusMessage = document.getElementById('manualStatusMessage');

const performanceChartContent = document.getElementById('performanceChartContent');
const heatmapContent = document.getElementById('heatmapContent');
const progressTrackingContent = document.getElementById('progressTrackingContent');

const friendEmail = document.getElementById('friendEmail');
const addFriendButton = document.getElementById('addFriendButton');
const friendsList = document.getElementById('friendsList');
const friendStatusMessage = document.getElementById('friendStatusMessage');

const compareFriendSelect = document.getElementById('compareFriendSelect');
const compareButton = document.getElementById('compareButton');
const compareResult = document.getElementById('compareResult');

const leaderboardContent = document.getElementById('leaderboardContent');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function sanitizeHttpUrl(url) {
  const text = String(url || '').trim();
  if (/^https?:\/\//i.test(text)) {
    return text;
  }

  return '#';
}

function toSearchUrl(queryText) {
  const query = String(queryText || '').trim();
  if (!query) {
    return '#';
  }

  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function refreshLucideIcons() {
  if (globalThis.lucide && typeof globalThis.lucide.createIcons === 'function') {
    globalThis.lucide.createIcons();
  }
}

function getPerformanceTag(scoreOrStrength) {
  if (typeof scoreOrStrength === 'string') {
    if (/strong/i.test(scoreOrStrength)) return { label: 'On Track', className: 'strong' };
    if (/weak/i.test(scoreOrStrength)) return { label: 'Needs Improvement', className: 'weak' };
    return { label: 'Watchlist', className: 'medium' };
  }

  const value = Number(scoreOrStrength || 0);
  if (value >= 70) return { label: 'On Track', className: 'strong' };
  if (value >= 50) return { label: 'Watchlist', className: 'medium' };
  return { label: 'Needs Improvement', className: 'weak' };
}

function renderSuggestionAccordion(items) {
  if (!items.length) {
    resourcesContent.innerHTML = '<p class="empty-state">No extra suggestions needed right now — great scores!</p>';
    return;
  }

  resourcesContent.innerHTML = `<div class="suggestions-accordion">${items
    .map((item, index) => {
      const tag = getPerformanceTag(item.tagValue);
      const safeLinks = (item.links || []).map((link) => ({
        title: escapeHtml(link.title || link.url || 'Read Resource'),
        url: sanitizeHttpUrl(link.url)
      }));

      return `
        <details class="accordion-item" ${index === 0 ? 'open' : ''}>
          <summary>
            <span class="accordion-summary-left">
              <strong>${escapeHtml(item.subject)}</strong>
              <span class="performance-tag ${tag.className}">${tag.label}</span>
            </span>
            <span class="accordion-arrow">▾</span>
          </summary>
          <div class="accordion-content">
            <div>
              <h4 class="accordion-block-title"><i data-lucide="sparkles"></i> Suggestions</h4>
              <ul class="accordion-list">${(item.suggestions || []).map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}</ul>
            </div>
            <div>
              <h4 class="accordion-block-title"><i data-lucide="book-open"></i> What to Read</h4>
              <div class="chip-row">${safeLinks
                .map((link) => `<a class="action-chip" href="${link.url}" target="_blank" rel="noopener noreferrer">${link.title}<i data-lucide="arrow-up-right"></i></a>`)
                .join('')}</div>
            </div>
          </div>
        </details>
      `;
    })
    .join('')}</div>`;

  refreshLucideIcons();
}

function getBadgeClass(status) {
  if (status === 'Weak') return 'badge badge-weak';
  if (status === 'Needs Improvement') return 'badge badge-medium';
  return 'badge badge-strong';
}

function getStrengthClass(strength) {
  if (strength === 'Strong') return 'strong';
  if (strength === 'Weak') return 'weak';
  return 'average';
}

function getTrendCardClass(trend) {
  if (trend === 'improving') return 'strong';
  if (trend === 'declining') return 'weak';
  return 'average';
}

function getScoreBadge(score) {
  if (score < 50) return 'badge-weak';
  if (score < 70) return 'badge-medium';
  return 'badge-strong';
}

async function getJson(url) {
  const response = await fetch(url);
  if (response.status === 401) {
    globalThis.location.replace('/');
    throw new Error('Login required.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Request failed.');
  }

  return payload;
}

async function postJson(url, body, method = 'POST') {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (response.status === 401) {
    globalThis.location.replace('/');
    throw new Error('Login required.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Request failed.');
  }

  return payload;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.className = isError ? 'form-message error mt-0' : 'form-message mt-0';
}

function setManualStatus(message, isError = false) {
  if (!manualStatusMessage) {
    return;
  }

  manualStatusMessage.textContent = message;
  manualStatusMessage.className = isError ? 'form-message error mt-0' : 'form-message mt-0';
}

function setFriendStatus(message, isError = false) {
  if (!friendStatusMessage) {
    return;
  }

  friendStatusMessage.textContent = message;
  friendStatusMessage.className = isError ? 'form-message error mt-0' : 'form-message mt-0';
}

function setUploadProgress(percentage) {
  const clamped = Math.min(Math.max(Number(percentage || 0), 0), 100);
  uploadProgress.classList.remove('hidden');
  uploadProgressBar.style.width = `${clamped}%`;
  uploadProgressBar.textContent = `${Math.round(clamped)}%`;
}

function hideUploadProgress() {
  uploadProgress.classList.add('hidden');
  uploadProgressBar.style.width = '0%';
  uploadProgressBar.textContent = '0%';
}

function showQuickStats(overall, strong, weak) {
  qsOverall.textContent = `${overall}%`;
  qsStrong.textContent = strong;
  qsWeak.textContent = weak;
  quickStats.classList.remove('hidden');
}

function closeProfileDropdown() {
  profileDropdown.classList.add('hidden');
  userInfoToggle.setAttribute('aria-expanded', 'false');
}

function toggleProfileDropdown() {
  const willOpen = profileDropdown.classList.contains('hidden');
  profileDropdown.classList.toggle('hidden');
  userInfoToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function renderUserBar(user) {
  const initial = String(user.name || '?')[0].toUpperCase();
  userAvatar.textContent = initial;
  userNameLabel.textContent = user.name;
  userRoleLabel.textContent = user.role;
}

function renderProfile(profile) {
  profileBranch.value = profile.branch || '';
  profileSemester.value = profile.semester || '';
  profileSubjects.value = (profile.subjects || []).join(', ');
}

function renderSummaryFromDashboard(data) {
  summaryContent.innerHTML = `
    <table class="subject-table">
      <tbody>
        <tr><td>Overall Score</td><td><strong>${data.overallAverage}%</strong></td></tr>
        <tr><td>Subjects Tracked</td><td><strong>${data.subjectsCount}</strong></td></tr>
        <tr><td>Strong Subjects</td><td><strong>${data.strongSubjects.length}</strong></td></tr>
        <tr><td>Weak Subjects</td><td><strong>${data.weakSubjects.length}</strong></td></tr>
      </tbody>
    </table>
  `;

  showQuickStats(data.overallAverage, data.strongSubjects.length, data.weakSubjects.length);
}

function renderPerformanceChart(data) {
  if (!data.chartData.length) {
    performanceChartContent.innerHTML = '<p class="empty-state">No marks yet. Add manual marks or upload Excel to build charts.</p>';
    return;
  }

  const buildSparkline = (latest, average) => {
    const values = [average, (average + latest) / 2, latest];
    const min = Math.min(...values, 0);
    const max = Math.max(...values, 100);
    const span = max - min || 1;
    const points = values
      .map((value, index) => {
        const x = (index / (values.length - 1)) * 100;
        const y = 22 - ((value - min) / span) * 20;
        return `${x},${y}`;
      })
      .join(' ');

    return `
      <svg class="sparkline-svg" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
        <polyline class="sparkline-track" points="0,12 100,12"></polyline>
        <polyline class="sparkline-line" points="${points}"></polyline>
      </svg>
    `;
  };

  performanceChartContent.innerHTML = data.chartData
    .map((item) => `
      <div class="sparkline-row">
        <strong>${escapeHtml(item.subject)}</strong>
        ${buildSparkline(item.latest, item.average)}
        <span>${item.latest}% / ${item.average}%</span>
      </div>
    `)
    .join('');
}

function renderHeatmap(data) {
  if (!data.heatmap.length) {
    heatmapContent.innerHTML = '<p class="empty-state">Heatmap requires marks data.</p>';
    return;
  }

  heatmapContent.innerHTML = `
    <table class="subject-table">
      <thead><tr><th>Subject</th><th>Band</th><th>Score</th></tr></thead>
      <tbody>
        ${data.heatmap
          .map((item) => `<tr><td>${escapeHtml(item.subject)}</td><td>${escapeHtml(item.band)}</td><td>${item.score}%</td></tr>`)
          .join('')}
      </tbody>
    </table>
  `;
}

function renderProgress(data) {
  if (!data.progress.length) {
    weakTopicsContent.innerHTML = '<p class="empty-state">No subject trend available yet.</p>';
    progressTrackingContent.innerHTML = '<p class="empty-state">Progress timeline will appear after marks are added.</p>';
    return;
  }

  weakTopicsContent.innerHTML = `
    <table class="subject-table">
      <thead>
        <tr>
          <th>Subject</th>
          <th>Latest</th>
          <th>Trend</th>
          <th>Attempts</th>
        </tr>
      </thead>
      <tbody>
        ${data.progress
          .map((subject) => {
            let statusClass = 'weak';
            if (subject.latestScore >= 70) {
              statusClass = 'strong';
            } else if (subject.latestScore >= 50) {
              statusClass = 'average';
            }
            return `
              <tr>
                <td>${escapeHtml(subject.subject)}</td>
                <td>${subject.latestScore}%</td>
                <td><span class="subject-status ${statusClass}">${escapeHtml(subject.trend)} (${subject.change}%)</span></td>
                <td>${subject.samples}</td>
              </tr>
            `;
          })
          .join('')}
      </tbody>
    </table>
  `;

  progressTrackingContent.innerHTML = data.timeline.length
    ? `<div class="vertical-timeline">${data.timeline
      .slice()
      .reverse()
      .slice(0, 15)
      .map((item) => `<div class="timeline-node"><strong>${escapeHtml(item.subject)}</strong> ${item.score}% • ${escapeHtml(item.source)} • ${new Date(item.examDate).toLocaleDateString()}</div>`)
      .join('')}</div>`
    : '<p class="empty-state">No timeline available.</p>';
}

function renderUploadSuggestions(analysis) {
  const items = analysis.subjects.filter((subject) => (
    subject.suggestions.length
    || subject.recommendedTopics.length
    || (Array.isArray(subject.recommendedReading) && subject.recommendedReading.length)
  ));

  renderSuggestionAccordion(items.map((subject) => ({
    subject: subject.name,
    tagValue: subject.strength,
    suggestions: [...subject.suggestions, ...subject.recommendedTopics],
    links: (subject.recommendedReading || []).map((item) => ({
      title: item.source ? `${item.title || item.url} (${item.source})` : (item.title || item.url),
      url: item.url
    }))
  })));
}

function renderResources(analysis) {
  if (!analysis.weakTopics.length) {
    resourcesContent.innerHTML = '<p class="empty-state">No extra resources needed right now — great work!</p>';
    return;
  }

  renderSuggestionAccordion(analysis.weakTopics.map((topic) => ({
    subject: topic.topic,
    tagValue: topic.status,
    suggestions: topic.recommendations.practiceProblems || [],
    links: [
      ...(topic.recommendations.tutorials || []).map((item) => ({ title: item, url: toSearchUrl(item) })),
      ...(topic.recommendations.articles || []).map((item) => ({ title: item, url: toSearchUrl(item) }))
    ]
  })));
}

function buildWebSuggestionsForSubject(subjectName) {
  const subject = String(subjectName || '');

  if (/(program|coding|computer|javascript|java|python|c\+\+|web\s*dev)/i.test(subject)) {
    return [
      { title: 'W3Schools: JavaScript Tutorial', url: 'https://www.w3schools.com/js/' },
      { title: 'MDN: JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
      { title: 'freeCodeCamp: JavaScript Algorithms and Data Structures', url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/' }
    ];
  }

  if (/(dbms|database|sql|mysql|oracle|nosql)/i.test(subject)) {
    return [
      { title: 'W3Schools: SQL Tutorial', url: 'https://www.w3schools.com/sql/' },
      { title: 'Khan Academy: Intro to SQL', url: 'https://www.khanacademy.org/computing/computer-programming/sql' },
      { title: 'GeeksforGeeks: DBMS Tutorial', url: 'https://www.geeksforgeeks.org/dbms/' }
    ];
  }

  if (/(network|cn|computer\s*network)/i.test(subject)) {
    return [
      { title: 'Cisco: Networking Basics', url: 'https://skillsforall.com/course/networking-basics' },
      { title: 'Cloudflare: What is Networking?', url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-computer-network/' },
      { title: 'freeCodeCamp: Computer Networking Course', url: 'https://www.freecodecamp.org/news/computer-networking-full-course/' }
    ];
  }

  if (/(math|algebra|calculus|statistics|probability)/i.test(subject)) {
    return [
      { title: 'Khan Academy: Math Courses', url: 'https://www.khanacademy.org/math' },
      { title: "Paul's Online Math Notes", url: 'https://tutorial.math.lamar.edu/' },
      { title: 'Math is Fun: Algebra', url: 'https://www.mathsisfun.com/algebra/' }
    ];
  }

  return [
    { title: 'Coursera: Learning How to Learn', url: 'https://www.coursera.org/learn/learning-how-to-learn' },
    { title: 'Khan Academy: Study and Test Strategies', url: 'https://www.khanacademy.org/college-careers-more/learnstorm-growth-mindset-activities-us' },
    { title: 'GeeksforGeeks: How to Improve Problem Solving Skills', url: 'https://www.geeksforgeeks.org/how-to-improve-problem-solving-skills/' }
  ];
}

function renderOverviewSuggestions(data) {
  const weakOrMedium = (data.progress || []).filter((subject) => subject.latestScore < 70);

  renderSuggestionAccordion(weakOrMedium.map((subject) => {
    const links = buildWebSuggestionsForSubject(subject.subject);
    const actionTip = subject.latestScore < 50
      ? 'Focus on basics first, then solve easy-to-medium problems daily.'
      : 'Revise weak chapters and practice topic-wise questions 3 times a week.';

    return {
      subject: subject.subject,
      tagValue: subject.latestScore,
      suggestions: [
        actionTip,
        'Track progress weekly and target at least +5% improvement.'
      ],
      links
    };
  }));
}

async function refreshOverview() {
  const overview = await getJson('/api/dashboard/overview');
  renderSummaryFromDashboard(overview);
  renderPerformanceChart(overview);
  renderHeatmap(overview);
  renderProgress(overview);
  renderOverviewSuggestions(overview);
}

async function loadProfile() {
  const data = await getJson('/api/profile');
  renderProfile(data.profile || {});
}

function renderFriends(friends) {
  if (!friends.length) {
    friendsList.innerHTML = '<p class="empty-state">No friends added yet.</p>';
    compareFriendSelect.innerHTML = '<option value="">Select a friend</option>';
    return;
  }

  friendsList.innerHTML = friends
    .map((friend) => `
      <div class="friend-item">
        <div class="friend-pill">
          <span class="friend-avatar">${escapeHtml(String(friend.name || '?').split(' ').map((part) => part[0] || '').join('').slice(0, 2).toUpperCase())}</span>
          <div class="friend-meta">
            <strong>${escapeHtml(friend.name)}</strong>
            <span>${escapeHtml(friend.email)}</span>
          </div>
        </div>
        <div class="friend-actions">
          <button class="btn-remove-friend remove-friend-btn" data-friend-id="${escapeHtml(friend.id)}" type="button" aria-label="Remove ${escapeHtml(friend.name)}">✕</button>
        </div>
      </div>
    `)
    .join('');

  compareFriendSelect.innerHTML = '<option value="">Select a friend</option>';
  friends.forEach((friend) => {
    const option = document.createElement('option');
    option.value = friend.id;
    option.textContent = `${friend.name} (${friend.email})`;
    compareFriendSelect.appendChild(option);
  });
}

function renderLeaderboard(leaderboard) {
  if (!leaderboard.length) {
    leaderboardContent.innerHTML = '<p class="empty-state">Leaderboard will appear when you and your friends have marks.</p>';
    return;
  }

  leaderboardContent.innerHTML = `
    <table class="leaderboard-table">
      <thead><tr><th>Rank</th><th>Name</th><th>Average</th><th>Weak Subjects</th><th>Entries</th></tr></thead>
      <tbody>${leaderboard.map((row) => `<tr><td>#${row.rank}</td><td>${escapeHtml(row.name)}</td><td>${row.average}%</td><td>${row.weakSubjects}</td><td>${row.entries}</td></tr>`).join('')}</tbody>
    </table>
  `;
}

async function loadSocialData() {
  const [{ friends }, { leaderboard }] = await Promise.all([
    getJson('/api/friends'),
    getJson('/api/social/leaderboard')
  ]);

  renderFriends(friends || []);
  renderLeaderboard(leaderboard || []);
}

async function checkConnection() {
  try {
    const data = await getJson('/api/health');
    if (data.status === 'ok' && data.mongo === true) {
      connectionBadge.textContent = '🟢 MongoDB Connected';
      connectionBadge.className = 'nav-badge connected';
    } else {
      connectionBadge.textContent = '🟡 No MongoDB';
      connectionBadge.className = 'nav-badge';
    }
  } catch {
    connectionBadge.textContent = '🔴 Offline';
    connectionBadge.className = 'nav-badge disconnected';
  }
}

function uploadMarksFile(file) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const request = new XMLHttpRequest();
    request.open('POST', '/upload-marks');

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      setUploadProgress((event.loaded / event.total) * 100);
    };

    request.onerror = () => reject(new Error('Network error while uploading file.'));

    request.onload = () => {
      try {
        const payload = JSON.parse(request.responseText || '{}');
        if (request.status === 401) {
          globalThis.location.replace('/');
          return;
        }

        if (request.status >= 200 && request.status < 300) {
          resolve(payload);
          return;
        }

        reject(new Error(payload.message || 'Upload failed.'));
      } catch {
        reject(new Error('Invalid server response while uploading file.'));
      }
    };

    request.send(formData);
  });
}

async function handleMarksUpload() {
  const file = marksFileInput.files[0];
  if (!file) {
    setStatus('Please choose an Excel file first.', true);
    return;
  }

  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    setStatus('Invalid file type. Please upload only .xlsx or .xls files.', true);
    return;
  }

  setStatus('Uploading and analysing Excel file...');
  setUploadProgress(0);
  uploadButton.disabled = true;

  try {
    const analysis = await uploadMarksFile(file);
    setUploadProgress(100);
    const skipped = analysis.metadata?.totalMalformedRows || 0;
    const note = skipped ? ` (${skipped} malformed row(s) skipped)` : '';
    setStatus(`${analysis.message || 'Upload completed.'}${note}`);
    await refreshOverview();
    renderUploadSuggestions(analysis);
    await loadSocialData();
  } catch (error) {
    setStatus(error.message || 'Unable to upload and analyse file.', true);
  } finally {
    uploadButton.disabled = false;
    setTimeout(hideUploadProgress, 800);
  }
}

async function saveProfile() {
  const subjects = profileSubjects.value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const payload = {
    branch: profileBranch.value.trim(),
    semester: profileSemester.value ? Number(profileSemester.value) : null,
    subjects
  };

  await postJson('/api/profile', payload, 'PUT');
  setStatus('Profile updated successfully.');
}

async function saveManualMarks() {
  const payload = {
    subject: manualSubject.value.trim(),
    score: Number(manualScore.value),
    examDate: new Date().toISOString(),
    semester: profileSemester.value ? Number(profileSemester.value) : null
  };

  await postJson('/api/marks/manual', payload, 'POST');
  manualSubject.value = '';
  manualScore.value = '';
  setManualStatus('Manual marks added successfully.');
  await refreshOverview();
  await loadSocialData();
}

async function removeFriend(friendId) {
  if (!friendId) {
    setFriendStatus('Invalid friend selected.', true);
    return;
  }

  await postJson(`/api/friends/${friendId}`, {}, 'DELETE');
  compareResult.innerHTML = '<p class="empty-state">Comparison details will appear here.</p>';
  setFriendStatus('Friend removed successfully. Leaderboard updated.');
  await loadSocialData();
}

async function addFriend() {
  const email = friendEmail.value.trim();
  if (!email) {
    setFriendStatus('Friend email is required.', true);
    return;
  }

  await postJson('/api/friends/add', { email }, 'POST');
  friendEmail.value = '';
  setFriendStatus('Friend added successfully.');
  await loadSocialData();
}

async function compareFriend() {
  const friendId = compareFriendSelect.value;
  if (!friendId) {
    setStatus('Select a friend to compare.', true);
    return;
  }

  const data = await getJson(`/api/social/compare/${friendId}`);
  let leadText = 'You and your friend are tied.';
  if (data.difference > 0) {
    leadText = `You are ahead by ${data.difference} points.`;
  } else if (data.difference < 0) {
    leadText = `You are behind by ${Math.abs(data.difference)} points.`;
  }

  compareResult.innerHTML = `
    <div class="compare-card">
      <p><strong>You:</strong> ${escapeHtml(data.me.name)} (${data.me.average}%)</p>
      <p><strong>Friend:</strong> ${escapeHtml(data.friend.name)} (${data.friend.average}%)</p>
      <p>${leadText}</p>
    </div>
  `;
}

async function initDashboard() {
  try {
    const { user } = await getJson('/api/auth/me');
    renderUserBar(user);
    await checkConnection();
    await loadProfile();
    await refreshOverview();
    await loadSocialData();
    setStatus('Dashboard ready.');
  } catch (error) {
    if (error.message !== 'Login required.') {
      setStatus(error.message || 'Unable to initialize dashboard.', true);
    }
  }
}

logoutButton.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // no-op
  }
  globalThis.location.replace('/');
});

marksFileInput.addEventListener('change', () => {
  const file = marksFileInput.files[0];
  fileNameDisplay.textContent = file ? file.name : 'Choose .xlsx or .xls file';
  uploadButton.disabled = !file;
});

uploadButton.addEventListener('click', handleMarksUpload);

saveProfileButton.addEventListener('click', async () => {
  try {
    await saveProfile();
  } catch (error) {
    setStatus(error.message || 'Unable to save profile.', true);
  }
});

saveManualMarkButton.addEventListener('click', async () => {
  try {
    await saveManualMarks();
  } catch (error) {
    setManualStatus(error.message || 'Unable to save manual mark.', true);
  }
});

addFriendButton.addEventListener('click', async () => {
  try {
    await addFriend();
  } catch (error) {
    setFriendStatus(error.message || 'Unable to add friend.', true);
  }
});

compareButton.addEventListener('click', async () => {
  try {
    await compareFriend();
  } catch (error) {
    setStatus(error.message || 'Unable to compare with friend.', true);
  }
});

friendsList.addEventListener('click', async (event) => {
  const button = event.target.closest('.remove-friend-btn');
  if (!button) return;

  try {
    await removeFriend(button.dataset.friendId);
  } catch (error) {
    setFriendStatus(error.message || 'Unable to remove friend.', true);
  }
});

userInfoToggle.addEventListener('click', () => {
  toggleProfileDropdown();
});

userInfoToggle.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggleProfileDropdown();
  }
});

document.addEventListener('click', (event) => {
  if (!profileDropdown.contains(event.target) && !userInfoToggle.contains(event.target)) {
    closeProfileDropdown();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeProfileDropdown();
  }
});

initDashboard();
