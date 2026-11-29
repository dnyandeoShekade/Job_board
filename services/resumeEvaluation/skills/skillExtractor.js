/**
 * Section-Aware Skill Extractor
 * 
 * Accurately detects technical and professional competencies, identifies their exact
 * section location (Skills, Experience, Projects, Summary, Education), and distinguishes
 * between explicitly listed skills and contextually demonstrated competencies.
 */

const SKILL_CATALOG = [
  // Languages
  { name: "JavaScript", aliases: ["javascript", "js", "es6", "es2020"] },
  { name: "TypeScript", aliases: ["typescript", "ts"] },
  { name: "Python", aliases: ["python", "python3"] },
  { name: "Java", aliases: ["java", "core java"] },
  { name: "C++", aliases: ["c\\+\\+"] },
  { name: "C#", aliases: ["c#", "\\.net", "csharp"] },
  { name: "Go", aliases: ["golang", "go language"] },
  { name: "Rust", aliases: ["rust"] },
  { name: "SQL", aliases: ["sql", "rdbms"] },
  { name: "HTML5", aliases: ["html", "html5"] },
  { name: "CSS3", aliases: ["css", "css3"] },

  // Frontend
  { name: "React", aliases: ["react", "react\\.js", "reactjs"] },
  { name: "Next.js", aliases: ["next\\.js", "nextjs"] },
  { name: "Redux", aliases: ["redux", "redux toolkit"] },
  { name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss"] },
  { name: "Vue.js", aliases: ["vue", "vue\\.js", "vuejs"] },
  { name: "Angular", aliases: ["angular", "angularjs"] },

  // Backend & APIs
  { name: "Node.js", aliases: ["node", "node\\.js", "nodejs"] },
  { name: "Express", aliases: ["express", "express\\.js", "expressjs"] },
  { name: "GraphQL", aliases: ["graphql"] },
  { name: "REST API", aliases: ["rest api", "restful api", "restful", "rest apis"] },
  { name: "Microservices", aliases: ["microservices", "microservice architecture"] },
  { name: "Kafka", aliases: ["kafka", "apache kafka"] },
  { name: "RabbitMQ", aliases: ["rabbitmq"] },

  // Databases & Caching
  { name: "MongoDB", aliases: ["mongodb", "mongo"] },
  { name: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { name: "MySQL", aliases: ["mysql"] },
  { name: "Redis", aliases: ["redis", "redis cache"] },

  // Cloud, DevOps & Containers
  { name: "Docker", aliases: ["docker", "containerization"] },
  { name: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { name: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "ecs"] },
  { name: "Azure", aliases: ["azure", "microsoft azure"] },
  { name: "GCP", aliases: ["gcp", "google cloud platform", "google cloud"] },
  { name: "CI/CD", aliases: ["ci/cd", "ci-cd", "github actions", "gitlab ci", "jenkins"] },
  { name: "Linux", aliases: ["linux", "bash", "unix"] },

  // Testing & Tooling
  { name: "Git", aliases: ["git", "github", "gitlab"] },
  { name: "Jest", aliases: ["jest", "unit test", "unit testing"] },
  { name: "Cypress", aliases: ["cypress", "e2e testing"] },
  { name: "Agile", aliases: ["agile", "scrum", "sprints"] }
];

/**
 * Splits resume text into distinct functional sections using regex header boundaries.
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

  // Patterns indicating section starts
  const lines = text.split("\n");
  let currentSection = "summary";

  const headerRegexes = [
    { section: "summary", regex: /^(professional\s+)?summary|profile|about\s+me/i },
    { section: "skills", regex: /^(technical\s+)?skills|technologies|core\s+competencies/i },
    { section: "experience", regex: /^(work\s+|professional\s+)?experience|employment(\s+history)?/i },
    { section: "projects", regex: /^(technical\s+|academic\s+|personal\s+)?projects/i },
    { section: "education", regex: /^education|academic\s+background/i },
    { section: "certifications", regex: /^certifications|licenses/i }
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check if line looks like a header (short line, uppercase or matches keyword)
    if (trimmed.length < 40) {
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
 * Extracts skills and identifies where each skill is located and whether it's explicit or in-context.
 */
function extractSectionAwareSkills(rawText = "") {
  const sections = segmentResumeSections(rawText);
  const detectedSkillsDetailed = [];
  const skillNames = [];

  for (const skill of SKILL_CATALOG) {
    const locations = [];
    let evidenceSnippet = "";

    for (const alias of skill.aliases) {
      const pattern = new RegExp(`\\b${alias}\\b`, "i");

      // Check Skills section
      if (pattern.test(sections.skills)) {
        if (!locations.includes("Skills Section")) locations.push("Skills Section");
      }

      // Check Work Experience section
      if (pattern.test(sections.experience)) {
        if (!locations.includes("Work Experience")) locations.push("Work Experience");
        if (!evidenceSnippet) {
          const matchLine = sections.experience.split("\n").find((l) => pattern.test(l));
          if (matchLine) evidenceSnippet = matchLine.trim();
        }
      }

      // Check Projects section
      if (pattern.test(sections.projects)) {
        if (!locations.includes("Projects")) locations.push("Projects");
        if (!evidenceSnippet) {
          const matchLine = sections.projects.split("\n").find((l) => pattern.test(l));
          if (matchLine) evidenceSnippet = matchLine.trim();
        }
      }

      // Check Education or Summary
      if (pattern.test(sections.summary) && !locations.includes("Professional Summary")) {
        locations.push("Professional Summary");
      }
      if (pattern.test(sections.education) && !locations.includes("Education")) {
        locations.push("Education");
      }
    }

    if (locations.length > 0) {
      skillNames.push(skill.name);

      const hasExplicit = locations.includes("Skills Section");
      const hasPractical = locations.includes("Work Experience") || locations.includes("Projects");

      let type = "Explicit";
      if (hasExplicit && hasPractical) {
        type = "Explicit & Project-Verified";
      } else if (!hasExplicit && hasPractical) {
        type = "Contextual (In-Experience)";
      } else if (hasExplicit && !hasPractical) {
        type = "Explicit (Skills List Only)";
      }

      detectedSkillsDetailed.push({
        name: skill.name,
        locations,
        primarySection: locations[0],
        type, // "Explicit & Project-Verified" | "Contextual (In-Experience)" | "Explicit (Skills List Only)"
        evidence: evidenceSnippet || `Detected in ${locations.join(", ")}.`
      });
    }
  }

  return {
    skillNames,
    detectedSkillsDetailed,
    explicitSkills: detectedSkillsDetailed.filter((s) => s.type.includes("Explicit")),
    contextualSkills: detectedSkillsDetailed.filter((s) => s.type.includes("Contextual"))
  };
}

module.exports = {
  extractSectionAwareSkills,
  segmentResumeSections,
  SKILL_CATALOG
};
