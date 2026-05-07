const xlsx = require('xlsx');

const REQUIRED_COLUMNS = {
  subjectCode: ['subject code', 'subjectcode'],
  subjectName: ['subject name', 'subjectname'],
  type: ['type'],
  marks: ['marks'],
  weightage: ['weightage', 'weight']
};

const TYPE_SUGGESTIONS = [
  {
    test: (type) => /end\s*term|theory|final/i.test(type),
    message: 'Focus on theory concepts and solve past papers regularly.'
  },
  {
    test: (type) => /continuous\s*assessment|internal|assignment|quiz/i.test(type),
    message: 'Improve assignments and internal tests through weekly revision.'
  },
  {
    test: (type) => /practical|lab|coding/i.test(type),
    message: 'Practice hands-on coding or lab exercises to build confidence.'
  },
  {
    test: (type) => /attendance/i.test(type),
    message: 'Improve attendance to gain easy marks and stay consistent.'
  },
  {
    test: (type) => /mid\s*term/i.test(type),
    message: 'Strengthen fundamentals and revise chapter summaries before tests.'
  }
];

const SUBJECT_RESOURCE_RULES = [
  {
    test: (subject) => /(program|coding|computer|javascript|java|python|c\+\+|web\s*dev)/i.test(subject),
    resources: [
      {
        title: 'W3Schools: JavaScript Tutorial',
        url: 'https://www.w3schools.com/js/',
        source: 'W3Schools'
      },
      {
        title: 'MDN: JavaScript Guide',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
        source: 'MDN Web Docs'
      },
      {
        title: 'freeCodeCamp: JavaScript Algorithms and Data Structures',
        url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/',
        source: 'freeCodeCamp'
      }
    ]
  },
  {
    test: (subject) => /(dbms|database|sql|mysql|oracle|nosql)/i.test(subject),
    resources: [
      {
        title: 'W3Schools: SQL Tutorial',
        url: 'https://www.w3schools.com/sql/',
        source: 'W3Schools'
      },
      {
        title: 'Khan Academy: Intro to SQL',
        url: 'https://www.khanacademy.org/computing/computer-programming/sql',
        source: 'Khan Academy'
      },
      {
        title: 'GeeksforGeeks: DBMS Tutorial',
        url: 'https://www.geeksforgeeks.org/dbms/',
        source: 'GeeksforGeeks'
      }
    ]
  },
  {
    test: (subject) => /(network|cn|computer\s*network)/i.test(subject),
    resources: [
      {
        title: 'Cisco: Networking Basics',
        url: 'https://skillsforall.com/course/networking-basics',
        source: 'Cisco Skills for All'
      },
      {
        title: 'Cloudflare: What is Networking?',
        url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-computer-network/',
        source: 'Cloudflare Learning Center'
      },
      {
        title: 'freeCodeCamp: Computer Networking Course',
        url: 'https://www.freecodecamp.org/news/computer-networking-full-course/',
        source: 'freeCodeCamp'
      }
    ]
  },
  {
    test: (subject) => /(math|algebra|calculus|statistics|probability)/i.test(subject),
    resources: [
      {
        title: 'Khan Academy: Math Courses',
        url: 'https://www.khanacademy.org/math',
        source: 'Khan Academy'
      },
      {
        title: 'Paul\'s Online Math Notes',
        url: 'https://tutorial.math.lamar.edu/',
        source: 'Paul\'s Online Notes'
      },
      {
        title: 'Math is Fun: Algebra',
        url: 'https://www.mathsisfun.com/algebra/',
        source: 'Math is Fun'
      }
    ]
  }
];

const GENERIC_READING_RESOURCES = [
  {
    title: 'Coursera: Learning How to Learn',
    url: 'https://www.coursera.org/learn/learning-how-to-learn',
    source: 'Coursera'
  },
  {
    title: 'Khan Academy: Study and Test Strategies',
    url: 'https://www.khanacademy.org/college-careers-more/learnstorm-growth-mindset-activities-us',
    source: 'Khan Academy'
  },
  {
    title: 'GeeksforGeeks: How to Improve Problem Solving Skills',
    url: 'https://www.geeksforgeeks.org/how-to-improve-problem-solving-skills/',
    source: 'GeeksforGeeks'
  }
];

class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.details = details;
  }
}

function normalizeHeader(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replaceAll(/[_\-\s]+/g, '');
}

function round(value) {
  return Number(value.toFixed(2));
}

function parseRatio(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return null;
  }

  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    if (rawValue < 0) {
      return null;
    }

    return {
      obtained: rawValue,
      total: 100,
      percentage: Math.min((rawValue / 100) * 100, 100)
    };
  }

  const cleaned = String(rawValue).trim();

  const ratioPattern = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/;
  const ratioMatch = ratioPattern.exec(cleaned);
  if (!ratioMatch) {
    return null;
  }

  const obtained = Number(ratioMatch[1]);
  const total = Number(ratioMatch[2]);

  if (!Number.isFinite(obtained) || !Number.isFinite(total) || total <= 0 || obtained < 0) {
    return null;
  }

  return {
    obtained,
    total,
    percentage: Math.min((obtained / total) * 100, 100)
  };
}

function resolveColumnMap(headers) {
  // Map user-provided header variants (case/spacing tolerant) to required fields.
  const normalizedHeaders = headers.map((header) => ({
    original: header,
    normalized: normalizeHeader(header)
  }));

  const columnMap = {};
  const missing = [];

  for (const [key, aliases] of Object.entries(REQUIRED_COLUMNS)) {
    const match = normalizedHeaders.find((entry) => aliases.includes(entry.normalized));
    if (!match) {
      missing.push(key);
      continue;
    }

    columnMap[key] = match.original;
  }

  if (missing.length) {
    throw new ValidationError('Missing required column(s) in Excel file.', missing);
  }

  return columnMap;
}

function buildSuggestions(typeBreakdown, subjectPercentage) {
  const suggestionSet = new Set();

  typeBreakdown.forEach((entry) => {
    if (entry.marksPercentage >= 50 && entry.weightedPercentage >= 40) {
      return;
    }

    const mapping = TYPE_SUGGESTIONS.find((candidate) => candidate.test(entry.type));
    if (mapping) {
      suggestionSet.add(mapping.message);
    }
  });

  if (subjectPercentage < 40) {
    suggestionSet.add('Create a weekly study plan and prioritize fundamental concepts.');
  }

  if (subjectPercentage >= 70) {
    suggestionSet.add('Maintain consistency and attempt advanced problems to stay ahead.');
  }

  if (!suggestionSet.size) {
    suggestionSet.add('Keep practicing regularly to retain your current performance level.');
  }

  return Array.from(suggestionSet);
}

function buildTopicRecommendations(typeBreakdown) {
  const topics = new Set();

  typeBreakdown.forEach((entry) => {
    if (/end\s*term|theory/i.test(entry.type)) {
      topics.add('Concept revision and previous year theory papers');
    }

    if (/continuous\s*assessment|internal|assignment|quiz/i.test(entry.type)) {
      topics.add('Assignment strategy and chapter-wise short tests');
    }

    if (/practical|lab|coding/i.test(entry.type)) {
      topics.add('Hands-on lab sessions and coding drills');
    }

    if (/attendance/i.test(entry.type)) {
      topics.add('Attendance planning and classroom participation');
    }
  });

  if (!topics.size) {
    topics.add('Focused revision based on weakest assessment components');
  }

  return Array.from(topics);
}

function buildReadingRecommendations(subjectName, strength, weakAreas) {
  const directMatch = SUBJECT_RESOURCE_RULES.find((rule) => rule.test(subjectName));
  const resources = [];

  if (directMatch) {
    resources.push(...directMatch.resources);
  }

  if (/practical|lab|coding/i.test(weakAreas.join(' '))) {
    resources.push({
      title: 'W3Schools: Hands-on Practice Projects',
      url: 'https://www.w3schools.com/where_to_start.asp',
      source: 'W3Schools'
    });
  }

  if (!resources.length || strength !== 'Strong') {
    resources.push(...GENERIC_READING_RESOURCES);
  }

  // Deduplicate by URL and limit cards to keep UI focused.
  return Array.from(new Map(resources.map((resource) => [resource.url, resource])).values()).slice(0, 4);
}

function parseRowsFromWorkbook(buffer) {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new ValidationError('The uploaded Excel file does not contain any worksheet.');
  }

  const worksheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(worksheet, { defval: '', raw: false });

  if (!rows.length) {
    throw new ValidationError('The uploaded Excel file is empty.');
  }

  const headers = Object.keys(rows[0]);
  const columnMap = resolveColumnMap(headers);

  const normalizedRows = [];
  const malformedRows = [];

  rows.forEach((row, index) => {
    const sourceLine = index + 2;
    const subjectCode = String(row[columnMap.subjectCode] || '').trim();
    const subjectName = String(row[columnMap.subjectName] || '').trim();
    const type = String(row[columnMap.type] || '').trim();
    const marksRaw = row[columnMap.marks];
    const weightageRaw = row[columnMap.weightage];

    const isCompletelyEmpty = !subjectCode && !subjectName && !type && !String(marksRaw || '').trim() && !String(weightageRaw || '').trim();
    if (isCompletelyEmpty) {
      return;
    }

    const marksRatio = parseRatio(marksRaw);
    const weightageRatio = parseRatio(weightageRaw);

    if (!subjectName || !type || !marksRatio || !weightageRatio) {
      malformedRows.push({
        row: sourceLine,
        subjectName: subjectName || null,
        reason: 'Invalid or missing Subject Name, Type, Marks (x/y), or Weightage (x/y).'
      });
      return;
    }

    normalizedRows.push({
      subjectCode: subjectCode || 'N/A',
      subjectName,
      type,
      marksObtained: marksRatio.obtained,
      marksTotal: marksRatio.total,
      marksPercentage: marksRatio.percentage,
      weightObtained: weightageRatio.obtained,
      weightTotal: weightageRatio.total,
      weightedPercentage: weightageRatio.percentage
    });
  });

  if (!normalizedRows.length) {
    throw new ValidationError('No valid rows were found in the uploaded file.', malformedRows);
  }

  return { rows: normalizedRows, malformedRows };
}

function analyzeRows(rows) {
  // Group all assessment rows by subject to compute subject-wise rollups.
  const bySubject = new Map();

  rows.forEach((row) => {
    const key = row.subjectName.toLowerCase();

    if (!bySubject.has(key)) {
      bySubject.set(key, {
        name: row.subjectName,
        code: row.subjectCode,
        totalMarksObtained: 0,
        totalMarks: 0,
        totalWeightObtained: 0,
        totalWeight: 0,
        typeBreakdown: []
      });
    }

    const subject = bySubject.get(key);
    subject.totalMarksObtained += row.marksObtained;
    subject.totalMarks += row.marksTotal;
    subject.totalWeightObtained += row.weightObtained;
    subject.totalWeight += row.weightTotal;
    subject.typeBreakdown.push({
      type: row.type,
      marksPercentage: round(row.marksPercentage),
      weightedPercentage: round(row.weightedPercentage)
    });
  });

  const subjects = Array.from(bySubject.values()).map((subject) => {
    const marksPercentage = subject.totalMarks > 0 ? (subject.totalMarksObtained / subject.totalMarks) * 100 : 0;
    const weightedPercentage = subject.totalWeight > 0 ? (subject.totalWeightObtained / subject.totalWeight) * 100 : 0;
    const combinedScore = (marksPercentage + weightedPercentage) / 2;

    let strength = 'Average';
    if (combinedScore > 70) {
      strength = 'Strong';
    } else if (combinedScore < 40 || weightedPercentage < 35) {
      strength = 'Weak';
    }

    const suggestions = buildSuggestions(subject.typeBreakdown, combinedScore);
    const recommendedTopics = buildTopicRecommendations(subject.typeBreakdown);
    const weakAreas = subject.typeBreakdown
      .filter((item) => item.marksPercentage < 40 || item.weightedPercentage < 35)
      .map((item) => item.type);
    const recommendedReading = buildReadingRecommendations(subject.name, strength, weakAreas);

    return {
      name: subject.name,
      code: subject.code,
      percentage: round(combinedScore),
      marksPercentage: round(marksPercentage),
      weightedPercentage: round(weightedPercentage),
      strength,
      suggestions,
      recommendedTopics,
      recommendedReading,
      weakAreas,
      typeBreakdown: subject.typeBreakdown
    };
  });

  subjects.sort((a, b) => a.percentage - b.percentage);

  const totalWeightObtained = rows.reduce((sum, row) => sum + row.weightObtained, 0);
  const totalWeight = rows.reduce((sum, row) => sum + row.weightTotal, 0);
  const overallPercentage = totalWeight > 0
    ? (totalWeightObtained / totalWeight) * 100
    : subjects.reduce((sum, subject) => sum + subject.percentage, 0) / subjects.length;

  const weakSubjects = subjects.filter((subject) => subject.strength === 'Weak').map((subject) => subject.name);
  const strongSubjects = subjects.filter((subject) => subject.strength === 'Strong').map((subject) => subject.name);

  return {
    overallPercentage: round(overallPercentage),
    subjects,
    weakSubjects,
    strongSubjects,
    totalSubjects: subjects.length
  };
}

function analyzeMarksWorkbook(buffer) {
  const { rows, malformedRows } = parseRowsFromWorkbook(buffer);
  const analysis = analyzeRows(rows);

  return {
    ...analysis,
    parsedRows: rows,
    metadata: {
      totalValidRows: rows.length,
      totalMalformedRows: malformedRows.length,
      malformedRows
    }
  };
}

module.exports = {
  analyzeMarksWorkbook,
  ValidationError
};
