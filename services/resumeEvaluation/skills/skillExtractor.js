/**
 * Section-Aware Skill Extractor & Verifier
 *
 * Detects technical and professional competencies, identifies their exact resume section,
 * and classifies them into 4 verification categories:
 * 1. Work Experience Proven
 * 2. Project Proven
 * 3. Explicitly Listed
 * 4. Inferred / Unverified
 */

const SKILL_CATALOG = [
  // Languages
  { name: "JavaScript", aliases: ["javascript", "es6", "es2020"] },
  { name: "TypeScript", aliases: ["typescript"] },
  { name: "Python", aliases: ["python", "python3"] },
  { name: "Java", aliases: ["java", "core java"] },
  { name: "C++", aliases: ["c\\+\\+"] },
  { name: "C#", aliases: ["c#", "csharp"] },
  { name: "Go", aliases: ["golang", "go language"] },
  { name: "Rust", aliases: ["rust"] },
  { name: "PHP", aliases: ["php"] },
  { name: "Ruby", aliases: ["ruby"] },
  { name: "SQL", aliases: ["sql", "rdbms"] },
  { name: "HTML5", aliases: ["html", "html5"] },
  { name: "CSS3", aliases: ["css", "css3"] },
  { name: "Sass", aliases: ["sass", "scss"] },

  // Frontend
  { name: "React", aliases: ["react", "react\\.js", "reactjs"] },
  { name: "Next.js", aliases: ["next\\.js", "nextjs"] },
  { name: "Redux", aliases: ["redux", "redux toolkit"] },
  { name: "Zustand", aliases: ["zustand"] },
  { name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { name: "Bootstrap", aliases: ["bootstrap"] },
  { name: "Material UI", aliases: ["material ui", "mui"] },
  { name: "Shadcn UI", aliases: ["shadcn", "shadcn/ui"] },
  { name: "Framer Motion", aliases: ["framer motion"] },
  { name: "Vue.js", aliases: ["vue", "vue\\.js", "vuejs"] },
  { name: "Angular", aliases: ["angular", "angularjs"] },
  { name: "Vite", aliases: ["vite"] },
  { name: "Webpack", aliases: ["webpack"] },

  // Backend & APIs
  { name: "Node.js", aliases: ["node", "node\\.js", "nodejs"] },
  { name: "Express", aliases: ["express", "express\\.js", "expressjs"] },
  { name: "NestJS", aliases: ["nestjs", "nest\\.js"] },
  { name: "FastAPI", aliases: ["fastapi"] },
  { name: "Django", aliases: ["django"] },
  { name: "Flask", aliases: ["flask"] },
  { name: "Spring Boot", aliases: ["spring boot"] },
  { name: "GraphQL", aliases: ["graphql"] },
  { name: "REST API", aliases: ["rest api", "restful api", "restful", "rest apis"] },
  { name: "WebSockets", aliases: ["websockets", "websocket", "socket\\.io"] },
  { name: "Microservices", aliases: ["microservices", "microservice architecture"] },
  { name: "Kafka", aliases: ["kafka", "apache kafka"] },
  { name: "RabbitMQ", aliases: ["rabbitmq"] },
  { name: "JWT", aliases: ["jwt", "json web token"] },
  { name: "OAuth", aliases: ["oauth", "oauth2"] },
  { name: "Multer", aliases: ["multer"] },
  { name: "Zod", aliases: ["zod"] },
  { name: "Prisma", aliases: ["prisma"] },
  { name: "Mongoose", aliases: ["mongoose"] },

  // Databases & Caching
  { name: "MongoDB", aliases: ["mongodb", "mongo"] },
  { name: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { name: "MySQL", aliases: ["mysql"] },
  { name: "SQLite", aliases: ["sqlite"] },
  { name: "Redis", aliases: ["redis", "redis cache"] },
  { name: "Firebase", aliases: ["firebase", "firestore"] },
  { name: "Supabase", aliases: ["supabase"] },

  // AI / ML / GenAI
  { name: "Google Gemini API", aliases: ["gemini", "gemini api", "google genai", "genai sdk"] },
  { name: "OpenAI API", aliases: ["openai", "gpt-4", "chatgpt api"] },
  { name: "LangChain", aliases: ["langchain"] },
  { name: "RAG", aliases: ["rag", "retrieval-augmented generation"] },
  { name: "Prompt Engineering", aliases: ["prompt engineering"] },
  { name: "Vector Databases", aliases: ["pinecone", "chroma", "chromadb", "weaviate", "pgvector", "qdrant"] },
  { name: "TensorFlow", aliases: ["tensorflow"] },
  { name: "PyTorch", aliases: ["pytorch"] },

  // Cloud, DevOps & Containers
  { name: "Docker", aliases: ["docker", "containerization"] },
  { name: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { name: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "ecs"] },
  { name: "Azure", aliases: ["azure", "microsoft azure"] },
  { name: "GCP", aliases: ["gcp", "google cloud platform", "google cloud"] },
  { name: "Vercel", aliases: ["vercel"] },
  { name: "Netlify", aliases: ["netlify"] },
  { name: "Render", aliases: ["render"] },
  { name: "Nginx", aliases: ["nginx"] },
  { name: "CI/CD", aliases: ["ci/cd", "ci-cd", "github actions", "gitlab ci", "jenkins"] },
  { name: "Linux", aliases: ["linux", "bash", "unix"] },

  // Testing & Tooling
  { name: "Git", aliases: ["git", "github", "gitlab"] },
  { name: "Jest", aliases: ["jest", "unit test", "unit testing"] },
  { name: "Vitest", aliases: ["vitest"] },
  { name: "Cypress", aliases: ["cypress", "e2e testing"] },
  { name: "Playwright", aliases: ["playwright"] },
  { name: "Postman", aliases: ["postman"] },
  { name: "Figma", aliases: ["figma"] },
  { name: "Agile", aliases: ["agile", "scrum", "sprints"] }
];

/**
 * Splits resume text into distinct functional sections using header boundaries.
 */
function segmentResumeSections(text = "") {
  const sections = {
    summary: "",
    skills: "",
    experience: "",
    projects: "",
    education: "",
    certifications: "",
    other: ""
  };

  if (!text) return sections;

  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  let currentSection = "other";

  const headerRegexes = [
    { section: "summary", regex: /^(professional\s+summary|executive\s+summary|summary|profile|about\s+me|career\s+summary|career\s+objective|objective)\s*:?\s*$/i },
    { section: "skills", regex: /^(technical\s+skills|skills\s*&?\s*tools|core\s+competencies|skills|technologies|tech\s+stack|key\s+skills)\s*:?\s*$/i },
    { section: "experience", regex: /^(work\s+experience|professional\s+experience|experience|employment\s+history|internships?|career\s+history)\s*:?\s*$/i },
    { section: "projects", regex: /^(technical\s+projects|academic\s+projects|personal\s+projects|key\s+projects|featured\s+projects|projects)\s*:?\s*$/i },
    { section: "education", regex: /^(education|academic\s+background|academic\s+qualifications|qualifications)\s*:?\s*$/i },
    { section: "certifications", regex: /^(certifications?|licenses\s*&?\s*certifications?|courses?\s*&?\s*certifications?)\s*:?\s*$/i }
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.length <= 50) {
      let matched = false;
      for (const hr of headerRegexes) {
        if (hr.regex.test(trimmed)) {
          currentSection = hr.section;
          matched = true;
          break;
        }
      }
      if (matched) continue;
    }

    sections[currentSection] += "\n" + trimmed;
  }

  return sections;
}

/**
 * Extracts skills with 4-tier verification status and traceable evidence.
 */
function extractSectionAwareSkills(rawText = "", extraSkillsList = []) {
  const sections = segmentResumeSections(rawText);
  const detectedSkillsDetailed = [];
  const seenNames = new Set();

  const evaluateSkillEntry = (name, aliases) => {
    const key = name.toLowerCase();
    if (seenNames.has(key)) return;

    const locations = [];
    let workSnippet = "";
    let projectSnippet = "";
    let otherSnippet = "";

    for (const alias of aliases) {
      let pattern;
      try {
        pattern = new RegExp(`(?:^|[^a-zA-Z0-9])${alias}(?:$|[^a-zA-Z0-9])`, "i");
      } catch {
        continue;
      }

      if (pattern.test(sections.skills) && !locations.includes("Skills Section")) {
        locations.push("Skills Section");
      }

      if (pattern.test(sections.experience)) {
        if (!locations.includes("Work Experience")) locations.push("Work Experience");
        if (!workSnippet) {
          const matchLine = sections.experience.split("\n").find((l) => pattern.test(l));
          if (matchLine) workSnippet = matchLine.trim();
        }
      }

      if (pattern.test(sections.projects)) {
        if (!locations.includes("Projects")) locations.push("Projects");
        if (!projectSnippet) {
          const matchLine = sections.projects.split("\n").find((l) => pattern.test(l));
          if (matchLine) projectSnippet = matchLine.trim();
        }
      }

      if (pattern.test(sections.summary) && !locations.includes("Professional Summary")) {
        locations.push("Professional Summary");
        if (!otherSnippet) otherSnippet = "Mentioned in Professional Summary";
      }

      if (pattern.test(sections.education) && !locations.includes("Education")) {
        locations.push("Education");
        if (!otherSnippet) otherSnippet = "Mentioned in Education";
      }
    }

    if (locations.length === 0) return;
    seenNames.add(key);

    const inWork = locations.includes("Work Experience");
    const inProjects = locations.includes("Projects");
    const inSkills = locations.includes("Skills Section");

    let verificationStatus = "Inferred / Unverified";
    let type = "Inferred / Unverified";
    let evidence = otherSnippet || `Detected in ${locations.join(", ")}.`;

    if (inWork) {
      verificationStatus = "Work Experience Proven";
      type = "Work Experience Proven";
      evidence = workSnippet || "Demonstrated in Work Experience.";
    } else if (inProjects) {
      verificationStatus = "Project Proven";
      type = "Project Proven";
      evidence = projectSnippet || "Demonstrated in Projects.";
    } else if (inSkills) {
      verificationStatus = "Explicitly Listed";
      type = "Explicitly Listed";
      evidence = "Listed in Skills section (not yet demonstrated in Experience or Projects).";
    }

    detectedSkillsDetailed.push({
      name,
      locations,
      resumeSection: locations[0],
      primarySection: locations[0],
      verificationStatus,
      type,
      inSkillsSection: inSkills,
      inWorkExperience: inWork,
      inProjects,
      evidenceSource: locations.join(", "),
      evidence
    });
  };

  for (const skill of SKILL_CATALOG) {
    evaluateSkillEntry(skill.name, skill.aliases);
  }

  // Also verify any custom skills parsed from the Skills section that aren't in SKILL_CATALOG
  for (const extra of extraSkillsList || []) {
    if (!extra || typeof extra !== "string") continue;
    const escaped = extra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    evaluateSkillEntry(extra, [escaped]);
  }

  return {
    skillNames: detectedSkillsDetailed.map((s) => s.name),
    detectedSkillsDetailed,
    workProvenSkills: detectedSkillsDetailed.filter((s) => s.verificationStatus === "Work Experience Proven"),
    projectProvenSkills: detectedSkillsDetailed.filter((s) => s.verificationStatus === "Project Proven"),
    explicitSkills: detectedSkillsDetailed.filter((s) => s.verificationStatus === "Explicitly Listed" || s.inSkillsSection),
    contextualSkills: detectedSkillsDetailed.filter((s) => s.inWorkExperience || s.inProjects),
    inferredSkills: detectedSkillsDetailed.filter((s) => s.verificationStatus === "Inferred / Unverified")
  };
}

module.exports = {
  extractSectionAwareSkills,
  segmentResumeSections,
  SKILL_CATALOG
};
