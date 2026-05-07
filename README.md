# StuTrainer

StuTrainer is a simple college project platform that analyzes student marks, identifies weak academic topics, and recommends tutorials, articles, and practice problems.

## Features

- View a list of students
- Analyze past academic results
- Detect weak and average-performing topics
- Recommend learning resources automatically
- Add new topic scores through the backend API

## Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js with Express
- Data Storage: JSON file

## Folder Structure

```text
stuTrainer/
|-- data/
|   `-- students.json
|-- docs/
|-- public/
|   |-- index.html
|   |-- script.js
|   `-- styles.css
|-- package.json
|-- README.md
`-- server.js
```

## How It Works

1. The frontend loads student names from the backend.
2. The user selects a student and clicks analyze.
3. The backend reads previous results from the JSON file.
4. Scores below 70 are treated as weak or improvement areas.
5. The server returns recommended tutorials, articles, and practice problems for those topics.

## Local Setup

1. Install Node.js from https://nodejs.org.
2. Open a terminal in the project folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open http://localhost:3000 in the browser.

If port 3000 is already in use, run the app on another port:

- PowerShell: `$env:PORT=4000; npm start`
- Command Prompt: `set PORT=4000 && npm start`

## API Endpoints

- `GET /api/health`
- `GET /api/students`
- `GET /api/students/:id/analysis`
- `POST /api/students/:id/results`

Detailed documentation is available in the [docs](docs).
