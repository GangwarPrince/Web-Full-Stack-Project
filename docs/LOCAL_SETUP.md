# Local Setup Guide

## Prerequisites

- Node.js installed on your machine
- VS Code or any code editor
- Web browser such as Chrome or Edge

## Steps to Run Locally

1. Open terminal in the project folder.
2. Run:

```bash
npm install
```

3. Start the server:

```bash
npm start
```

4. Open the browser and visit:

```text
http://localhost:3000
```

## What You Should See

- A student selection dropdown
- Analyze button
- Summary panel
- Weak topics panel
- Recommended resources section

## Sample Testing Steps

1. Select student `S101`.
2. Click `Analyze Performance`.
3. Verify that Algebra, Database, and Networking appear as weak topics.
4. Check that tutorials, articles, and practice problems are shown.

## If Something Fails

- If `npm install` fails, verify Node.js installation.
- If the page does not load, make sure the server is running.
- If port 3000 is busy, run with another port:

```bash
$env:PORT=4000
npm start
```

Then open `http://localhost:4000`.

If you use Command Prompt instead of PowerShell, use:

```bash
set PORT=4000
npm start
```
