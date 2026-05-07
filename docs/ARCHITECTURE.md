# System Architecture

## Overview

The project follows a simple three-layer flow:

1. Presentation layer: HTML, CSS, JavaScript
2. Application layer: Node.js and Express server
3. Data layer: JSON file

## Flow of Data

1. User opens the web page.
2. Frontend sends a request to the backend.
3. Backend reads student data from `students.json`.
4. Backend analyzes scores and identifies weak topics.
5. Backend attaches matching learning resources.
6. Frontend displays the final recommendations.

## Main Components

### Frontend

Responsibilities:
- Show student dropdown
- Trigger analysis request
- Display summary and recommendations

### Backend

Responsibilities:
- Serve static frontend files
- Provide API endpoints
- Perform performance analysis
- Return structured recommendation data

### Data File

Responsibilities:
- Store sample student profiles
- Store topic scores
- Support simple read/write operations

## Why This Architecture Fits a College Project

- Easy to build and explain
- No advanced frontend framework required
- No complex database setup required
- Can be demonstrated locally on one machine
