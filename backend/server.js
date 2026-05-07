const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const fs = require('node:fs');
const multer = require('multer');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { connectToMongo, mongoose } = require('./services/mongo');
const UploadRecord = require('./models/UploadRecord');
const User = require('./models/User');
const MarkEntry = require('./models/MarkEntry');
const { analyzeMarksWorkbook, ValidationError } = require('./services/excelUploadAnalyzer');

const app = express();
const PORT = process.env.PORT || 5200;
const databasePath = path.join(__dirname, 'data', 'students.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'stutrainer-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 12
    }
  })
);

app.use((req, res, next) => {
  req.currentUser = req.session?.user || null;
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const acceptedMimeTypes = new Set([
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]);

    if (!['.xls', '.xlsx'].includes(ext) || !acceptedMimeTypes.has(file.mimetype)) {
      return cb(new ValidationError('Only .xls or .xlsx files are allowed.'));
    }

    return cb(null, true);
  }
});

function loadStudents() {
  const raw = fs.readFileSync(databasePath, 'utf-8');
  return JSON.parse(raw);
}

function saveStudents(students) {
  fs.writeFileSync(databasePath, JSON.stringify(students, null, 2));
}

function buildRecommendations(topic) {
  const resourceLibrary = {
    Algebra: {
      tutorials: [
        'Khan Academy: Linear equations and algebra basics',
        'GeeksforGeeks: Algebra formulas and examples'
      ],
      articles: [
        'Math Is Fun: Algebra introduction',
        'Cuemath: Algebra concepts for beginners'
      ],
      practiceProblems: [
        'Solve 10 linear equations of increasing difficulty',
        'Practice simplifying algebraic expressions'
      ]
    },
    Calculus: {
      tutorials: [
        'Khan Academy: Limits and derivatives',
        'YouTube: Basic calculus for beginners'
      ],
      articles: [
        'Paul\'s Online Notes: Calculus 1 review',
        'Byju\'s: Introduction to differentiation'
      ],
      practiceProblems: [
        'Differentiate 15 basic functions',
        'Practice limit evaluation worksheets'
      ]
    },
    Programming: {
      tutorials: [
        'JavaScript.info: Fundamentals',
        'freeCodeCamp: Algorithms and basic data structures'
      ],
      articles: [
        'MDN: JavaScript guide',
        'GeeksforGeeks: Programming basics for students'
      ],
      practiceProblems: [
        'Write 5 small programs using loops and conditions',
        'Solve beginner problems on HackerRank'
      ]
    },
    Database: {
      tutorials: [
        'W3Schools: SQL tutorial',
        'Khan Academy: Intro to SQL'
      ],
      articles: [
        'GeeksforGeeks: DBMS basics',
        'Guru99: SQL commands overview'
      ],
      practiceProblems: [
        'Write SELECT, UPDATE, and JOIN queries',
        'Normalize 3 example tables'
      ]
    },
    Networking: {
      tutorials: [
        'Cisco Networking Basics overview',
        'freeCodeCamp: Computer networking course'
      ],
      articles: [
        'Cloudflare Learning Center: Networking basics',
        'GeeksforGeeks: Computer network fundamentals'
      ],
      practiceProblems: [
        'Classify 10 protocols by layer',
        'Answer subnetting worksheet questions'
      ]
    }
  };

  return resourceLibrary[topic] || {
    tutorials: ['General tutorial on the topic'],
    articles: ['General article explaining the topic'],
    practiceProblems: ['Solve standard textbook problems for this topic']
  };
}

function analyzeStudent(student) {
  const topicSummaries = student.results.map((result) => {
    let status = 'Strong';
    if (result.score < 50) {
      status = 'Weak';
    } else if (result.score < 70) {
      status = 'Needs Improvement';
    }

    return {
      topic: result.topic,
      score: result.score,
      status,
      recommendations: buildRecommendations(result.topic)
    };
  });

  const weakTopics = topicSummaries.filter((topic) => topic.score < 70);
  const averageScore = student.results.reduce((sum, result) => sum + result.score, 0) / student.results.length;

  return {
    studentId: student.id,
    name: student.name,
    department: student.department,
    semester: student.semester,
    averageScore: Number(averageScore.toFixed(2)),
    weakTopics,
    allTopics: topicSummaries,
    message: weakTopics.length
      ? 'Recommendations generated based on weaker academic topics.'
      : 'Student is performing well in all tracked topics.'
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeUser(user) {
  const normalizedSubjects = Array.isArray(user.subjects)
    ? user.subjects.filter(Boolean)
    : [];

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    profile: {
      branch: user.branch || '',
      semester: user.semester || null,
      subjects: normalizedSubjects
    }
  };
}

function toObjectId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }

  return mongoose.Types.ObjectId.createFromHexString(String(id));
}

function sanitizeSubjects(subjectsInput) {
  if (!Array.isArray(subjectsInput)) {
    return [];
  }

  return [...new Set(subjectsInput
    .map((item) => String(item || '').trim())
    .filter(Boolean))];
}

function scoreBand(score) {
  if (score < 50) return 'weak';
  if (score < 70) return 'medium';
  return 'strong';
}

function progressState(delta) {
  if (delta > 0) return 'improving';
  if (delta < 0) return 'declining';
  return 'steady';
}

async function getUserOr404(userId, res) {
  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({ message: 'User not found.' });
    return null;
  }

  return user;
}

async function computeDashboardData(userId) {
  const entries = await MarkEntry.find({ userId }).sort({ examDate: 1, createdAt: 1 }).lean();
  const bySubject = new Map();

  entries.forEach((entry) => {
    const subjectName = String(entry.subject || '').trim();
    if (!subjectName) return;

    if (!bySubject.has(subjectName)) {
      bySubject.set(subjectName, []);
    }

    bySubject.get(subjectName).push(entry);
  });

  const subjectSummaries = [];
  const chartData = [];
  const heatmap = [];
  let totalLatest = 0;

  bySubject.forEach((subjectEntries, subject) => {
    const latest = subjectEntries[subjectEntries.length - 1];
    const previous = subjectEntries.length > 1 ? subjectEntries[subjectEntries.length - 2] : null;
    const change = previous ? Number((latest.score - previous.score).toFixed(2)) : 0;

    totalLatest += latest.score;

    subjectSummaries.push({
      subject,
      latestScore: latest.score,
      previousScore: previous ? previous.score : null,
      change,
      trend: progressState(change),
      samples: subjectEntries.length
    });

    chartData.push({
      subject,
      latest: latest.score,
      average: Number((subjectEntries.reduce((sum, item) => sum + item.score, 0) / subjectEntries.length).toFixed(2))
    });

    heatmap.push({ subject, band: scoreBand(latest.score), score: latest.score });
  });

  subjectSummaries.sort((a, b) => a.subject.localeCompare(b.subject));
  chartData.sort((a, b) => a.subject.localeCompare(b.subject));
  heatmap.sort((a, b) => a.subject.localeCompare(b.subject));

  const weakSubjects = heatmap.filter((item) => item.band === 'weak').map((item) => item.subject);
  const strongSubjects = heatmap.filter((item) => item.band === 'strong').map((item) => item.subject);

  const progressTimeline = entries.map((entry) => ({
    id: String(entry._id),
    subject: entry.subject,
    score: entry.score,
    source: entry.source,
    examDate: entry.examDate,
    semester: entry.semester || null
  }));

  const overallAverage = subjectSummaries.length
    ? Number((totalLatest / subjectSummaries.length).toFixed(2))
    : 0;

  return {
    entriesCount: entries.length,
    subjectsCount: subjectSummaries.length,
    overallAverage,
    strongSubjects,
    weakSubjects,
    chartData,
    heatmap,
    progress: subjectSummaries,
    timeline: progressTimeline
  };
}

async function ensureMongoAvailable(res) {
  const hasMongo = await connectToMongo();
  if (!hasMongo) {
    res.status(503).json({ message: 'MongoDB is not available. Please configure MONGODB_URI.' });
    return false;
  }

  return true;
}

function requireAuth(req, res, next) {
  if (!req.currentUser) {
    return res.status(401).json({ message: 'Login required.' });
  }

  return next();
}

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

app.get('/api/health', (req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  res.json({ status: 'ok', mongo: mongoReady });
});

app.post('/api/auth/register', asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const { name, email, password, branch, semester, subjects } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Invalid email format.' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password should be at least 6 characters long.' });
  }

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    return res.status(409).json({ message: 'Email is already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const semesterValue = Number(semester);
  const safeSemester = Number.isFinite(semesterValue) && semesterValue >= 1 && semesterValue <= 12
    ? semesterValue
    : undefined;

  const user = await User.create({
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    passwordHash,
    role: 'student',
    branch: String(branch || '').trim(),
    semester: safeSemester,
    subjects: sanitizeSubjects(subjects)
  });

  return res.status(201).json({
    message: 'User account created successfully.',
    user: sanitizeUser(user)
  });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const isPasswordValid = await bcrypt.compare(String(password), user.passwordHash);
  if (!isPasswordValid) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const sessionUser = sanitizeUser(user);
  req.session.user = sessionUser;

  return res.json({
    message: 'Login successful.',
    user: sessionUser
  });
}));

app.post('/api/auth/logout', requireAuth, (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ message: 'Unable to logout at the moment.' });
    }

    return res.json({ message: 'Logged out successfully.' });
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.currentUser) {
    return res.status(401).json({ message: 'Not authenticated.' });
  }

  return res.json({ user: req.currentUser });
});

app.get('/api/profile', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const user = await getUserOr404(userId, res);
  if (!user) return;

  return res.json({ profile: sanitizeUser(user).profile });
}));

app.put('/api/profile', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const { branch, semester, subjects } = req.body;
  const user = await getUserOr404(userId, res);
  if (!user) return;

  const semesterValue = Number(semester);
  if (semester !== undefined && semester !== null && semester !== '' && (!Number.isFinite(semesterValue) || semesterValue < 1 || semesterValue > 12)) {
    return res.status(400).json({ message: 'Semester must be between 1 and 12.' });
  }

  user.branch = String(branch || '').trim();
  user.semester = semester === undefined || semester === null || semester === ''
    ? undefined
    : semesterValue;
  user.subjects = sanitizeSubjects(subjects);
  await user.save();

  req.session.user = sanitizeUser(user);

  return res.json({
    message: 'Profile updated successfully.',
    profile: req.session.user.profile
  });
}));

app.post('/api/marks/manual', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const { subject, score, examDate, semester } = req.body;
  const parsedScore = Number(score);
  const parsedSemester = Number(semester);

  if (!subject || !String(subject).trim()) {
    return res.status(400).json({ message: 'Subject is required.' });
  }

  if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100) {
    return res.status(400).json({ message: 'Score must be between 0 and 100.' });
  }

  if (semester !== undefined && semester !== null && semester !== '' && (!Number.isFinite(parsedSemester) || parsedSemester < 1 || parsedSemester > 12)) {
    return res.status(400).json({ message: 'Semester must be between 1 and 12 when provided.' });
  }

  const entry = await MarkEntry.create({
    userId,
    subject: String(subject).trim(),
    score: Number(parsedScore.toFixed(2)),
    examDate: examDate ? new Date(examDate) : new Date(),
    source: 'manual',
    semester: semester === undefined || semester === null || semester === '' ? undefined : parsedSemester
  });

  const user = await User.findById(userId);
  if (user) {
    const existingSubjects = sanitizeSubjects(user.subjects || []);
    if (!existingSubjects.includes(entry.subject)) {
      user.subjects = [...existingSubjects, entry.subject];
      await user.save();
      req.session.user = sanitizeUser(user);
    }
  }

  return res.status(201).json({
    message: 'Manual marks saved successfully.',
    entry: {
      id: String(entry._id),
      subject: entry.subject,
      score: entry.score,
      examDate: entry.examDate,
      semester: entry.semester || null,
      source: entry.source
    }
  });
}));

app.get('/api/dashboard/overview', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const dashboard = await computeDashboardData(userId);
  return res.json(dashboard);
}));

app.get('/api/friends', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const user = await User.findById(userId).populate('friends', 'name email branch semester');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json({
    friends: (user.friends || []).map((friend) => ({
      id: String(friend._id),
      name: friend.name,
      email: friend.email,
      branch: friend.branch || '',
      semester: friend.semester || null
    }))
  });
}));

app.post('/api/friends/add', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const email = String(req.body?.email || '').toLowerCase().trim();
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Valid friend email is required.' });
  }

  const [user, friend] = await Promise.all([
    User.findById(userId),
    User.findOne({ email })
  ]);

  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  if (!friend) {
    return res.status(404).json({ message: 'No student account found with this email.' });
  }

  if (String(friend._id) === String(userId)) {
    return res.status(400).json({ message: 'You cannot add yourself as a friend.' });
  }

  const friendId = String(friend._id);
  const userFriendIds = (user.friends || []).map(String);

  if (userFriendIds.includes(friendId)) {
    return res.status(409).json({ message: 'Friend already added.' });
  }

  user.friends.push(friend._id);
  await user.save();

  const reverseFriendIds = (friend.friends || []).map(String);
  if (!reverseFriendIds.includes(String(userId))) {
    friend.friends.push(user._id);
    await friend.save();
  }

  return res.status(201).json({
    message: 'Friend added successfully.',
    friend: {
      id: friendId,
      name: friend.name,
      email: friend.email,
      branch: friend.branch || '',
      semester: friend.semester || null
    }
  });
}));

app.delete('/api/friends/:friendId', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  const friendId = toObjectId(req.params.friendId);

  if (!userId || !friendId) {
    return res.status(400).json({ message: 'Invalid user id.' });
  }

  const [user, friend] = await Promise.all([
    User.findById(userId),
    User.findById(friendId)
  ]);

  if (!user || !friend) {
    return res.status(404).json({ message: 'Friend not found.' });
  }

  const isFriend = (user.friends || []).some((id) => String(id) === String(friendId));
  if (!isFriend) {
    return res.status(404).json({ message: 'This user is not in your friend list.' });
  }

  user.friends = (user.friends || []).filter((id) => String(id) !== String(friendId));
  friend.friends = (friend.friends || []).filter((id) => String(id) !== String(userId));

  await Promise.all([user.save(), friend.save()]);

  return res.json({ message: 'Friend removed successfully.' });
}));

app.get('/api/social/compare/:friendId', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  const friendId = toObjectId(req.params.friendId);

  if (!userId || !friendId) {
    return res.status(400).json({ message: 'Invalid user id.' });
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  const isFriend = (user.friends || []).some((id) => String(id) === String(friendId));
  if (!isFriend) {
    return res.status(403).json({ message: 'You can only compare with your friends.' });
  }

  const [friend, myDashboard, friendDashboard] = await Promise.all([
    User.findById(friendId).select('name email branch semester').lean(),
    computeDashboardData(userId),
    computeDashboardData(friendId)
  ]);

  if (!friend) {
    return res.status(404).json({ message: 'Friend not found.' });
  }

  return res.json({
    me: {
      id: String(userId),
      name: req.currentUser.name,
      average: myDashboard.overallAverage,
      subjectsCount: myDashboard.subjectsCount
    },
    friend: {
      id: String(friend._id),
      name: friend.name,
      average: friendDashboard.overallAverage,
      subjectsCount: friendDashboard.subjectsCount,
      branch: friend.branch || '',
      semester: friend.semester || null
    },
    difference: Number((myDashboard.overallAverage - friendDashboard.overallAverage).toFixed(2))
  });
}));

app.get('/api/social/leaderboard', requireAuth, asyncHandler(async (req, res) => {
  if (!(await ensureMongoAvailable(res))) {
    return;
  }

  const userId = toObjectId(req.currentUser.id);
  if (!userId) {
    return res.status(400).json({ message: 'Invalid session user.' });
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  const participantIds = [String(userId), ...(user.friends || []).map(String)];
  const uniqueParticipantIds = [...new Set(participantIds)]
    .map((id) => toObjectId(id))
    .filter(Boolean);

  const participants = await User.find({ _id: { $in: uniqueParticipantIds } })
    .select('name branch semester')
    .lean();

  const leaderboardRows = await Promise.all(participants.map(async (participant) => {
    const stats = await computeDashboardData(participant._id);
    return {
      userId: String(participant._id),
      name: participant.name,
      branch: participant.branch || '',
      semester: participant.semester || null,
      average: stats.overallAverage,
      weakSubjects: stats.weakSubjects.length,
      entries: stats.entriesCount
    };
  }));

  leaderboardRows.sort((a, b) => {
    if (b.average !== a.average) return b.average - a.average;
    return a.weakSubjects - b.weakSubjects;
  });

  return res.json({
    leaderboard: leaderboardRows.map((item, index) => ({
      rank: index + 1,
      ...item
    }))
  });
}));

app.get('/api/students', (req, res) => {
  const students = loadStudents();
  const summary = students.map((student) => ({
    id: student.id,
    name: student.name,
    department: student.department,
    semester: student.semester
  }));
  res.json(summary);
});

app.get('/api/students/:id/analysis', (req, res) => {
  const students = loadStudents();
  const student = students.find((entry) => entry.id === req.params.id);

  if (!student) {
    return res.status(404).json({ message: 'Student not found.' });
  }

  return res.json(analyzeStudent(student));
});

app.post('/api/students/:id/results', (req, res) => {
  const { topic, score } = req.body;

  if (!topic || typeof score !== 'number') {
    return res.status(400).json({ message: 'Topic and numeric score are required.' });
  }

  const students = loadStudents();
  const studentIndex = students.findIndex((entry) => entry.id === req.params.id);

  if (studentIndex === -1) {
    return res.status(404).json({ message: 'Student not found.' });
  }

  students[studentIndex].results.push({ topic, score });
  saveStudents(students);

  return res.status(201).json({
    message: 'Result added successfully.',
    analysis: analyzeStudent(students[studentIndex])
  });
});

app.post('/upload-marks', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Excel file is required with form field name "file".' });
  }

  try {
    const analysis = analyzeMarksWorkbook(req.file.buffer);
    let storedInMongo = false;
    let uploadId = null;

    const hasMongo = await connectToMongo();

    if (hasMongo) {
      const userId = toObjectId(req.currentUser.id);

      const record = await UploadRecord.create({
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        uploadedBy: {
          userId: req.currentUser.id,
          name: req.currentUser.name,
          email: req.currentUser.email,
          role: req.currentUser.role
        },
        overallPercentage: analysis.overallPercentage,
        weakSubjects: analysis.weakSubjects,
        strongSubjects: analysis.strongSubjects,
        subjects: analysis.subjects,
        rawMarks: analysis.parsedRows.map((row) => ({
          subjectCode: row.subjectCode,
          subjectName: row.subjectName,
          type: row.type,
          marksObtained: row.marksObtained,
          marksTotal: row.marksTotal,
          weightObtained: row.weightObtained,
          weightTotal: row.weightTotal
        })),
        metadata: analysis.metadata
      });

      storedInMongo = true;
      uploadId = record._id;

      if (userId) {
        await Promise.all(analysis.subjects.map((subject) => MarkEntry.create({
          userId,
          subject: subject.name,
          score: Number(subject.percentage.toFixed(2)),
          source: 'excel'
        })));

        const user = await User.findById(userId);
        if (user) {
          user.subjects = sanitizeSubjects([...(user.subjects || []), ...analysis.subjects.map((subject) => subject.name)]);
          await user.save();
          req.session.user = sanitizeUser(user);
        }
      }
    }

    const { parsedRows, ...response } = analysis;

    return res.json({
      ...response,
      storedInMongo,
      uploadId,
      message: storedInMongo
        ? 'Marks uploaded, analyzed, and stored in MongoDB successfully.'
        : 'Marks uploaded and analyzed. MongoDB storage is unavailable, so data was not persisted.'
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(error.statusCode).json({
        message: error.message,
        details: error.details || []
      });
    }

    return res.status(500).json({
      message: 'Unable to process uploaded Excel file.',
      error: error.message
    });
  }
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 5 MB.' });
    }

    return res.status(400).json({ message: error.message });
  }

  if (error instanceof ValidationError) {
    return res.status(error.statusCode).json({
      message: error.message,
      details: error.details || []
    });
  }

  console.error('Unhandled server error:', error);
  return res.status(500).json({ message: 'Internal server error.' });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`StuTrainer backend running at http://localhost:${PORT}`);
});

connectToMongo();

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Run on a different port, for example: $env:PORT=5300; npm start`);
    process.exit(1);
  }

  throw error;
});
