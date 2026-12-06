# JobSphere Backend (`job-portal-server`)

![Backend CI](https://github.com/dnyandeoShekade/Job_board/actions/workflows/ci.yml/badge.svg?branch=restore-working-version)

Express 5 + MongoDB + Google Gemini SDK backend powering the **JobSphere** Job Portal, Career Intelligence, and AI Resume Analyzer.

## Core Modules
- **REST APIs**: Auth (`/api/auth`), Jobs (`/api/jobs`), Applications (`/api/applications`), Dashboard (`/api/dashboard`), Resume Analyzer (`/api/resume`), and Career Intelligence (`/api/career-intelligence`).
- **AI Resume Evaluation Pipeline (`services/resumeEvaluation/`)**:
  1. `parser/resumeParser.js` — Pre-processes PDF text (inline bullets, wrapped lines, ALL-CAPS headings) and classifies content into 7 categories.
  2. `security/promptSecurityScanner.js` — Detects and quarantines prompt injection attempts.
  3. `skills/skillExtractor.js` — Detects 80+ skills and classifies them into *Work Experience Proven*, *Project Proven*, *Explicitly Listed*, or *Inferred / Unverified*.
  4. `frameworks/` — Evaluates STAR, CAR, XYZ, Action+Task+Result, Candidate Tier, and 10-Pillar ATS Readability (`PASS` / `WARN` / `FAIL`).
  5. `scoring/scoringEngine.js` — Deterministic 100-point Resume Quality Score + separate 100-point Job Match Score.
  6. `feedback/feedbackGenerator.js` — Honest bullet rewrites, verified 2–4 line summary, deduplicated clarifying questions, and conditional structured recommendations.
  7. `schema/evaluationSchema.js` — Strict payload validation before MongoDB persistence.

## Running Locally

```bash
npm install
# Set PORT=5000, MONGO_URI, JWT_SECRET, GEMINI_API_KEY in .env
npm start
```

## Running Tests

```bash
node --test tests/resumeEvaluation.test.js tests/enhancedAudits.test.js tests/comprehensiveScenarios.test.js
```
