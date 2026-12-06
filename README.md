# JobSphere Frontend (`Job_board`)

![Frontend CI](https://github.com/dnyandeoShekade/Job_board/actions/workflows/ci.yml/badge.svg?branch=master)

Next.js 16 + React 19 + Tailwind CSS v4 frontend for the **JobSphere** AI Job Portal & Career Intelligence Platform.

**Live Deployment:** https://job-board-two-blush.vercel.app/

## Features
- **Job Portal UI**: Browse/filter jobs, role-based dashboards (`User`, `Recruiter`, `Admin`), and application tracking.
- **AI Resume Analyzer UI (`/resume-analyzer`)**:
  - **Prompt Security & Integrity Shield** (`SecurityAuditCard.js`)
  - **10-Pillar ATS Readability Audit** with extracted parser evidence (`AtsComplianceCard.js`)
  - **Deterministic 100-Point Score Breakdown** with deductions & improvement steps (`ScoreBreakdownCard.js`)
  - **Evidence-Based Bullet Rewrites** with up to 3 alternatives & no-op filtering (`BulletComparisonCard.js`)
  - **4-Tier Skills Verification Matrix**, **Verified Summary**, **Structured Recommendations**, and **Categorized Clarifying Questions** (`FrameworksFeedbackCard.js`)
- **AI Skill Gap Intelligence**: Interactive SVG progress gauges, filterable competency cards, and learning roadmaps.

## Running Locally

```bash
npm install
# Set NEXT_PUBLIC_API_URL=http://localhost:5000/api in .env.local
npm run dev
```

Open `http://localhost:3000`.
