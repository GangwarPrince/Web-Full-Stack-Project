# Testing Guide

## Objective

Verify that the project works correctly before demonstration.

## Functional Test Cases

### Test Case 1: Server health
- Input: Open `/api/health`
- Expected result: JSON response with status `ok`

### Test Case 2: Student list
- Input: Open the application
- Expected result: Student dropdown is populated

### Test Case 3: Student analysis
- Input: Select a student and click analyze
- Expected result: Summary, weak topics, and recommendations appear

### Test Case 4: Invalid student
- Input: Call `/api/students/INVALID/analysis`
- Expected result: `404` response with error message

### Test Case 5: Add a new result
- Input: POST a new topic score using the API
- Expected result: Result is added and analysis updates

## Non-Functional Checks

- Page loads within a few seconds locally
- Layout works on desktop and mobile
- Code is readable for viva and submission

## Manual Demo Checklist

- Start the server
- Open the homepage
- Select each sample student
- Explain weak topic detection
- Explain recommendation generation
- Show API endpoint example
