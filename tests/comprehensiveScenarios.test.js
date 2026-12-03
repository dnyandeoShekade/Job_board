const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateResume } = require("../services/resumeEvaluation/resumeEvaluationEngine");
const { parseRawResumeText, CONTENT_CATEGORIES } = require("../services/resumeEvaluation/parser/resumeParser");

test("Comprehensive AI Resume Analyzer Scenarios (7 Required Cases)", async (t) => {
  await t.test("Scenario 1: Resume containing only skills and contact details never rewrites contact info or leaks it into summary", () => {
    const resume = `
      Alex Rivera
      alex.rivera@example.com | +1 555-234-5678 | Bangalore, India | Open to immediate relocation

      TECHNICAL SKILLS
      Languages: JavaScript, TypeScript, Python
      Frameworks: React, Node.js, Express
    `;
    const result = evaluateResume(resume);

    // Contact info & career preference must NEVER appear in improvedExperience
    const allRewrittenOriginals = result.improvedExperience.map((b) => b.originalText.toLowerCase()).join(" ");
    assert.ok(!allRewrittenOriginals.includes("alex.rivera@example.com"), "Contact email must never be rewritten as a bullet");
    assert.ok(!allRewrittenOriginals.includes("555-234-5678"), "Phone number must never be rewritten as a bullet");
    assert.ok(!allRewrittenOriginals.includes("relocation"), "Career preference must never be rewritten as a bullet");

    // Professional summary must NOT contain contact info or career preferences
    assert.ok(!result.improvedSummary.includes("alex.rivera@example.com"), "Summary must not leak email");
    assert.ok(!result.improvedSummary.includes("555-234-5678"), "Summary must not leak phone");
    assert.ok(!/open to|relocation/i.test(result.improvedSummary), "Summary must not include job availability");
  });

  await t.test("Scenario 2: Resume with work experience without measurable achievements generates non-duplicate clarifying questions and no fabricated metrics", () => {
    const resume = `
      Priya Sharma
      priya@example.com | 555-987-6543 | linkedin.com/in/priyasharma

      PROFESSIONAL SUMMARY
      Backend developer building REST APIs with Node.js and PostgreSQL.

      WORK EXPERIENCE
      Software Developer | FinTech Corp | 01/2023 - Present
      • Responsible for maintaining internal user authentication services using Node.js and JWT.
      • Worked on migrating legacy database queries to PostgreSQL.

      TECHNICAL SKILLS
      Node.js, Express, PostgreSQL, JWT, Docker
    `;
    const result = evaluateResume(resume);

    // Should have real rewrites where originalText !== improvedText
    for (const item of result.improvedExperience) {
      assert.notEqual(
        item.originalText.trim().toLowerCase(),
        item.improvedText.trim().toLowerCase(),
        "Must never emit identical original and improved text"
      );
      assert.ok(!/optimizing system performance/i.test(item.improvedText), "Must never invent canned performance claims");
    }

    // Clarifying questions must be unique (no 5x duplicate generic text)
    const qTexts = result.additionalQuestions.map((q) => q.question);
    assert.equal(new Set(qTexts).size, qTexts.length, "Clarifying questions must not duplicate");
  });

  await t.test("Scenario 3: Resume containing 3 distinct projects detects all 3 projects and marks project skills as Project Proven", () => {
    const resume = `
      Rohan Verma
      rohan@example.com | 555-111-2222 | linkedin.com/in/rohanverma | github.com/rohanverma

      PROFESSIONAL SUMMARY
      Full-Stack Developer experienced with React, Next.js, Node.js, and MongoDB.

      PROJECTS
      1. AI Job Portal | Next.js, Node.js, MongoDB | GitHub
      • Engineered role-based authentication with JWT and automated PDF parsing via Multer, achieving 96/100 Lighthouse performance.
      • Integrated Google Gemini API with Zod schema validation for structured skill gap analysis.

      2. Real-Time Chat Platform | React, Express, WebSockets, Redis
      • Built low-latency messaging rooms handling 500+ concurrent WebSocket connections.

      3. Cloud Expense Tracker | TypeScript, PostgreSQL, Docker
      • Developed REST API endpoints with automated Jest unit tests and Docker Compose deployment.

      TECHNICAL SKILLS
      React, Next.js, TypeScript, Node.js, Express, MongoDB, PostgreSQL, Redis, Docker, WebSockets, JWT, Jest

      EDUCATION
      B.Tech in Computer Science | State University (2024)
    `;
    const result = evaluateResume(resume);

    assert.equal(result.projectAnalysis.length, 3, `Expected 3 projects detected, got ${result.projectAnalysis.length}`);
    assert.equal(result.scoreBreakdown.projects.score, 15, "3 projects should earn full 15/15 projects score");

    // Verify Project Proven skills vs Work Experience Proven
    const redisSkill = result.detectedSkillsDetailed.find((s) => s.name === "Redis");
    assert.ok(redisSkill, "Redis should be detected");
    assert.equal(redisSkill.verificationStatus, "Project Proven", "Redis in Projects must be Project Proven, not Work Experience Proven");
  });

  await t.test("Scenario 4: Resume with missing LinkedIn marks ATS Contact check as WARN (never PASS)", () => {
    const resume = `
      Sam Lee
      sam.lee@example.com | 555-444-3333

      TECHNICAL SKILLS
      JavaScript, React, Node.js, HTML5, CSS3

      EDUCATION
      B.S. Computer Science (2023)
    `;
    const result = evaluateResume(resume);
    const contactCriterion = result.atsReadability.criteriaResults.find((c) => c.criterion.includes("Contact Information"));
    assert.ok(contactCriterion);
    assert.notEqual(contactCriterion.status, "PASS", "Contact check must NOT be PASS when LinkedIn is missing");
    assert.equal(contactCriterion.status, "WARN");
    assert.ok(contactCriterion.suggestedCorrection, "Should provide suggestedCorrection when WARN");
  });

  await t.test("Scenario 5: Skills listed only in Skills section are marked Explicitly Listed, never Project Proven", () => {
    const resume = `
      Maya Patel
      maya@example.com | 555-777-8888 | linkedin.com/in/mayapatel

      TECHNICAL SKILLS
      Kubernetes, GraphQL, React, Node.js

      PROJECTS
      Task App | React, Node.js
      • Built a task management web app using React and Node.js.
    `;
    const result = evaluateResume(resume);
    const k8s = result.detectedSkillsDetailed.find((s) => s.name === "Kubernetes");
    assert.ok(k8s);
    assert.equal(k8s.verificationStatus, "Explicitly Listed");
    assert.equal(k8s.inProjects, false);
    assert.equal(k8s.inWorkExperience, false);
  });

  await t.test("Scenario 6: Unreadable / minimal text is handled safely by parser and ATS text extraction check", () => {
    const parsed = parseRawResumeText("   ");
    assert.equal(parsed.workExperience.length, 0);
    assert.equal(parsed.projects.length, 0);
    const cls = CONTENT_CATEGORIES.CONTACT;
    assert.ok(cls);
  });

  await t.test("Scenario 7: Resume with valid measurable achievements (~30%, 40%, 60%, 96/100, 5+ clients) detects metrics and avoids contradictory recommendations", () => {
    const resume = `
      Dnyandeo Shekade
      dnyandeo@example.com | +91 9876543210 | linkedin.com/in/dnyandeo | github.com/dnyandeo

      PROFESSIONAL SUMMARY
      Full-Stack Developer with 2+ years of experience building scalable MERN and Next.js applications.

      TECHNICAL SKILLS
      Frontend: React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML5, CSS3, Redux, Framer Motion
      Backend: Node.js, Express, MongoDB, PostgreSQL, REST API, JWT, Zod, Multer, WebSockets
      Tools & Cloud: Docker, AWS, Git, CI/CD, Vercel, Jest, Postman, Linux

      WORK EXPERIENCE
      Full-Stack Developer | TechStudio | 01/2023 - Present
      • Architected full-stack web applications for 5+ clients using Next.js and Node.js, reducing page load times by ~40%.
      • Optimized MongoDB aggregation pipelines and Redis caching, improving API response latency by 60%.
      • Implemented automated CI/CD workflows and responsive UI systems, boosting deployment reliability by 30%.

      PROJECTS
      1. AI Job Portal | Next.js, Express, MongoDB, Google Gemini API
      • Built an AI Resume Analyzer and Skill Gap dashboard achieving 96/100 Lighthouse performance score.
      2. E-Commerce Platform | React, Node.js, PostgreSQL
      • Engineered checkout and inventory APIs serving 1000+ test transactions.
      3. Task Collaboration Suite | TypeScript, WebSockets, Docker
      • Developed real-time board sync with WebSockets and Dockerized deployment.

      EDUCATION
      B.Tech in Computer Science | University (2022)
    `;
    const result = evaluateResume(resume);

    // Must detect all 3 projects & high metrics
    assert.equal(result.projectAnalysis.length, 3);
    assert.ok(result.scoreBreakdown.achievements.score >= 8, `Expected high achievements score >= 8, got ${result.scoreBreakdown.achievements.score}`);
    assert.ok(result.detectedSkills.length >= 20, `Expected 20+ skills, got ${result.detectedSkills.length}`);
    assert.ok(result.atsReadability.extractedParserEvidence.extractedHeadings.includes("Professional Summary"));
    assert.ok(result.atsReadability.extractedParserEvidence.extractedHeadings.includes("Work Experience"));

    // Recommendations must NOT contradict the resume (must NOT tell candidate to add a second project or add metrics when 4+ exist)
    const recText = result.improvementSuggestions.map((r) => (typeof r === "string" ? r : `${r.section} ${r.problem} ${r.recommendation}`)).join(" ");
    assert.ok(!/add a second project/i.test(recText), "Must not suggest adding a second project when 3 exist");
    assert.ok(!/only \d+ bullet\(s\) include concrete quantitative metrics/i.test(recText), "Must not claim metrics are missing when 4+ quantified bullets exist");
  });
});
