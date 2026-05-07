# API Documentation

## Base URL

```text
http://localhost:3000
```

## 1. Health Check

### Request

```http
GET /api/health
```

### Response

```json
{
  "status": "ok"
}
```

## 2. Get All Students

### Request

```http
GET /api/students
```

### Response

```json
[
  {
    "id": "S101",
    "name": "Aarav Sharma",
    "department": "Computer Science",
    "semester": 4
  }
]
```

## 3. Get Student Analysis

### Request

```http
GET /api/students/:id/analysis
```

Example:

```http
GET /api/students/S101/analysis
```

### Response

```json
{
  "studentId": "S101",
  "name": "Aarav Sharma",
  "department": "Computer Science",
  "semester": 4,
  "averageScore": 59.25,
  "weakTopics": [
    {
      "topic": "Database",
      "score": 52,
      "status": "Needs Improvement",
      "recommendations": {
        "tutorials": ["..."],
        "articles": ["..."],
        "practiceProblems": ["..."]
      }
    }
  ],
  "allTopics": [],
  "message": "Recommendations generated based on weaker academic topics."
}
```

## 4. Add Student Result

### Request

```http
POST /api/students/:id/results
Content-Type: application/json
```

### Body

```json
{
  "topic": "Calculus",
  "score": 63
}
```

### Success Response

```json
{
  "message": "Result added successfully.",
  "analysis": {}
}
```

### Error Cases

- Student not found: `404`
- Missing topic or score: `400`
