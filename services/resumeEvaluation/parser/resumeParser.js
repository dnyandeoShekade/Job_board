/**
 * Resume Content Classifier & Section-Aware PDF Text Parser
 *
 * Pre-processes raw PDF text (handling inline bullets, wrapped lines, ALL-CAPS headings),
 * segments the resume into canonical sections, classifies every extracted line into one of
 * 7 content types, and produces structured data without mixing contact info, titles, or
 * career preferences into experience/project bullets.
 */

const { SKILL_CATALOG } = require("../skills/skillExtractor");

const CONTENT_CATEGORIES = {
  ACHIEVEMENT: "Professional Achievement",
  RESPONSIBILITY: "Work Responsibility",
  PROJECT: "Project Description",
  SKILLS: "Technical Skills",
  CONTACT: "Contact Information",
  CAREER_PREFERENCE: "Career Preference",
  EDUCATION_CERT: "Education and Certification"
};

const SECTION_HEADER_PATTERNS = [
  { key: "summary", label: "Professional Summary", regex: /^(professional\s+summary|executive\s+summary|summary|profile|about\s+me|career\s+summary|career\s+objective|objective)\s*:?\s*$/i },
  { key: "skills", label: "Technical Skills", regex: /^(technical\s+skills|skills\s*&?\s*tools|core\s+competencies|skills|technologies|tech\s+stack|key\s+skills)\s*:?\s*$/i },
  { key: "experience", label: "Work Experience", regex: /^(work\s+experience|professional\s+experience|experience|employment\s+history|internships?|career\s+history)\s*:?\s*$/i },
  { key: "projects", label: "Projects", regex: /^(technical\s+projects|academic\s+projects|personal\s+projects|key\s+projects|featured\s+projects|projects)\s*:?\s*$/i },
  { key: "education", label: "Education", regex: /^(education|academic\s+background|academic\s+qualifications|qualifications)\s*:?\s*$/i },
  { key: "certifications", label: "Certifications", regex: /^(certifications?|licenses\s*&?\s*certifications?|courses?\s*&?\s*certifications?)\s*:?\s*$/i },
  { key: "achievements", label: "Achievements", regex: /^(achievements?|awards?\s*&?\s*honors?|honors?|accomplishments?)\s*:?\s*$/i }
];

const CONTACT_PATTERN = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|linkedin\.com\/in\/|github\.com\/)/i;
const CAREER_PREF_PATTERN = /\b(looking\s+for|seeking\s+(a\s+)?(role|position|opportunity)|open\s+to\s+(work|relocat|opportunit)|immediate\s+joiner|notice\s+period|available\s+immediately|desired\s+(role|salary)|relocation)\b/i;
const EDUCATION_PATTERN = /\b(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|m\.?sc|b\.?c\.?a|m\.?c\.?a|bachelor|master|ph\.?d|diploma|university|college|institute\s+of\s+technology|cgpa|gpa|certified|certification)\b/i;
const METRIC_PATTERN = /(\b\d+(\.\d+)?\s*%|\$\s*\d+|\b\d+\s*\+\s*(clients|users|projects|apis|endpoints|services|components|ms|k|m)?\b|\b\d+(\.\d+)?x\b|\b\d+\s*\/\s*100\b|\b\d+\s*(ms|seconds?|secs?|mins?|minutes?|hours?|hrs?|days?|requests?|req\/s|rps|users?|clients?)\b)/i;
const DATE_RANGE_PATTERN = /\b((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|(19|20)\d{2})\s*[-–—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|(19|20)\d{2}|present|current|now)\b/i;

/**
 * Pre-processes raw PDF text so inline bullets and wrapped lines are cleanly separated.
 * @param {string} rawText
 * @returns {string[]}
 */
function preprocessPdfText(rawText = "") {
  if (!rawText || typeof rawText !== "string") return [];

  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    // Split inline bullets that PDF parsers often join on the same line
    .replace(/([^\n])\s+([•▪◦●])\s+/g, "$1\n$2 ");

  const rawLines = normalized.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);

  // Reconstruct wrapped bullet lines
  const merged = [];
  for (const line of rawLines) {
    const isBullet = /^[•▪◦●\-\*]\s+/.test(line);
    const isHeader = SECTION_HEADER_PATTERNS.some((p) => p.regex.test(line));

    if (
      merged.length > 0 &&
      !isBullet &&
      !isHeader &&
      /^[•▪◦●\-\*]\s+/.test(merged[merged.length - 1]) &&
      !DATE_RANGE_PATTERN.test(line) &&
      !CONTACT_PATTERN.test(line) &&
      /^[a-z(\[]/.test(line)
    ) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${line}`;
    } else {
      merged.push(line);
    }
  }

  return merged;
}

/**
 * Strips leading bullet marker from a line.
 */
function stripBulletMarker(line = "") {
  return line.replace(/^[•▪◦●\-\*]+\s*/, "").trim();
}

/**
 * Detects whether a line is a role/company/date or project title header rather than a bullet.
 */
function isHeaderOrTitleLine(line = "", section = "") {
  const clean = stripBulletMarker(line);
  if (!clean) return false;

  // Explicit bullet marker is usually a description unless it has a date range and is short
  const hasBulletMarker = /^[•▪◦●\-\*]\s+/.test(line);
  if (!hasBulletMarker && DATE_RANGE_PATTERN.test(clean) && clean.length < 110) {
    return true;
  }

  if (section === "projects" && !hasBulletMarker) {
    // Project title lines often contain '|', '—', 'GitHub', 'Live', or are short Title Case lines without ending period
    if (/(\||—|github\.com|vercel\.app|netlify\.app|live\s+demo)/i.test(clean) && clean.length < 120) {
      return true;
    }
    if (clean.length < 70 && !/[.!?]$/.test(clean) && !/^(built|developed|engineered|created|implemented|designed|architected|integrated|led|optimized|reduced|improved)\b/i.test(clean)) {
      return true;
    }
  }

  if (section === "experience" && !hasBulletMarker) {
    if (clean.length < 85 && !/[.!?]$/.test(clean) && (DATE_RANGE_PATTERN.test(clean) || /\|/.test(clean) || /\b(intern|developer|engineer|architect|manager|analyst|lead|consultant|designer)\b/i.test(clean))) {
      return true;
    }
  }

  return false;
}

/**
 * Classifies a single content line into one of the 7 canonical categories.
 * @param {string} line
 * @param {string} section
 * @returns {string}
 */
function classifyContentLine(line = "", section = "other") {
  const clean = stripBulletMarker(line);

  if (CONTACT_PATTERN.test(clean) && clean.length < 140) {
    return CONTENT_CATEGORIES.CONTACT;
  }
  if (CAREER_PREF_PATTERN.test(clean)) {
    return CONTENT_CATEGORIES.CAREER_PREFERENCE;
  }
  if (section === "education" || section === "certifications" || (EDUCATION_PATTERN.test(clean) && section !== "experience" && section !== "projects")) {
    return CONTENT_CATEGORIES.EDUCATION_CERT;
  }
  if (section === "skills" || (/^[A-Za-z &/+]+:\s+.+,.+/.test(clean) && clean.length < 220 && !/\b(built|developed|engineered|implemented|designed)\b/i.test(clean))) {
    return CONTENT_CATEGORIES.SKILLS;
  }
  if (section === "projects") {
    return CONTENT_CATEGORIES.PROJECT;
  }
  if (section === "achievements" || (section === "experience" && METRIC_PATTERN.test(clean))) {
    return CONTENT_CATEGORIES.ACHIEVEMENT;
  }
  return CONTENT_CATEGORIES.RESPONSIBILITY;
}

/**
 * Segments pre-processed lines into resume sections.
 */
function segmentLinesIntoSections(lines = []) {
  const sections = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    achievements: [],
    other: []
  };
  const detectedHeadings = [];
  let currentSection = "header";

  for (const line of lines) {
    let matchedHeader = null;
    if (line.length <= 50) {
      for (const pattern of SECTION_HEADER_PATTERNS) {
        if (pattern.regex.test(line)) {
          matchedHeader = pattern;
          break;
        }
      }
    }

    if (matchedHeader) {
      currentSection = matchedHeader.key;
      if (!detectedHeadings.includes(matchedHeader.label)) {
        detectedHeadings.push(matchedHeader.label);
      }
      continue;
    }

    sections[currentSection].push(line);
  }

  return { sections, detectedHeadings };
}

/**
 * Extracts all skills explicitly listed in the Skills section plus catalog matches across the resume.
 */
function extractAllSkills(sections, rawText = "") {
  const skillSet = new Map(); // lowercase -> canonical name

  const addSkill = (name) => {
    const clean = name.replace(/^[-•▪◦●\s]+|[.\s]+$/g, "").trim();
    if (!clean || clean.length < 2 || clean.length > 40) return;
    if (/^(languages?|frameworks?|databases?|tools?|cloud|devops|frontend|backend|testing|other|soft\s*skills?|libraries|apis?|platforms?)$/i.test(clean)) return;
    const key = clean.toLowerCase();
    if (!skillSet.has(key)) {
      skillSet.set(key, clean);
    }
  };

  // 1. Parse explicit Skills section tokens (handles "Category: React, Next.js, Tailwind CSS" and pipe/comma lists)
  for (const line of sections.skills || []) {
    const clean = stripBulletMarker(line);
    const afterColon = clean.includes(":") ? clean.split(":").slice(1).join(":") : clean;
    const tokens = afterColon.split(/[,|•;/]+/).map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      // Strip parenthetical sub-notes if overly long, or split them
      const mainPart = token.replace(/\([^)]*\)/g, "").trim();
      if (mainPart && mainPart.split(/\s+/).length <= 4) {
        addSkill(mainPart);
      }
    }
  }

  // 2. Match against expanded SKILL_CATALOG across the entire text
  for (const skill of SKILL_CATALOG) {
    const matched = skill.aliases.some((alias) => {
      try {
        return new RegExp(`(?:^|[^a-zA-Z0-9])${alias}(?:$|[^a-zA-Z0-9])`, "i").test(rawText);
      } catch {
        return false;
      }
    });
    if (matched) {
      addSkill(skill.name);
    }
  }

  return Array.from(skillSet.values());
}

/**
 * Computes approximate years of experience from explicit mentions or date ranges in Experience.
 */
function estimateYearsOfExperience(rawText = "", experienceLines = []) {
  const explicitMatch = rawText.match(/(\d+(?:\.\d+)?)\+?\s*years?\s*(?:of\s+)?(?:professional\s+|industry\s+|software\s+|development\s+)?experience/i);
  if (explicitMatch) {
    return Number(explicitMatch[1]);
  }

  const expText = experienceLines.join("\n");
  const rangeRegex = /\b((19|20)\d{2})\s*[-–—to]+\s*((19|20)\d{2}|present|current|now)\b/gi;
  let totalMonths = 0;
  const currentYear = new Date().getFullYear();
  let m;
  while ((m = rangeRegex.exec(expText)) !== null) {
    const startYear = Number(m[1]);
    const endYear = /present|current|now/i.test(m[3]) ? currentYear : Number(m[3]);
    if (endYear >= startYear && startYear >= 1980) {
      totalMonths += Math.max(6, (endYear - startYear) * 12);
    }
  }

  if (totalMonths > 0) {
    return Math.round((totalMonths / 12) * 10) / 10;
  }

  return experienceLines.length > 0 ? 1 : 0;
}

/**
 * Parses Work Experience lines into structured role objects with clean bullet arrays.
 */
function parseWorkExperience(experienceLines = []) {
  if (experienceLines.length === 0) return [];

  const roles = [];
  let currentRole = null;

  for (const line of experienceLines) {
    const classification = classifyContentLine(line, "experience");
    if (classification === CONTENT_CATEGORIES.CONTACT || classification === CONTENT_CATEGORIES.CAREER_PREFERENCE) {
      continue;
    }

    if (isHeaderOrTitleLine(line, "experience")) {
      if (currentRole) roles.push(currentRole);
      const clean = stripBulletMarker(line);
      const parts = clean.split(/\s*[|—]\s*/);
      currentRole = {
        title: parts[0] || "Software Developer",
        company: parts[1] || "Company",
        dates: (clean.match(DATE_RANGE_PATTERN) || [])[0] || "",
        bullets: []
      };
      continue;
    }

    const cleanBullet = stripBulletMarker(line);
    if (cleanBullet.length < 15) continue;

    if (!currentRole) {
      currentRole = { company: "Experience", title: "Role", dates: "", bullets: [] };
    }
    currentRole.bullets.push(cleanBullet);
  }

  if (currentRole) roles.push(currentRole);
  return roles.filter((r) => r.bullets.length > 0 || r.dates);
}

/**
 * Parses Projects lines into distinct project objects so multi-project resumes are never collapsed into 1.
 */
function parseProjects(projectLines = []) {
  if (projectLines.length === 0) return [];

  const projects = [];
  let currentProject = null;

  for (const line of projectLines) {
    const classification = classifyContentLine(line, "projects");
    if (classification === CONTENT_CATEGORIES.CONTACT || classification === CONTENT_CATEGORIES.CAREER_PREFERENCE) {
      continue;
    }

    const isNumberedProject = /^\d+[\.\)]\s+/.test(line);
    if (isNumberedProject || isHeaderOrTitleLine(line, "projects")) {
      if (currentProject) projects.push(currentProject);
      const clean = stripBulletMarker(line).replace(/^\d+[\.\)]\s+/, "");
      const parts = clean.split(/\s*[|—]\s*/);
      currentProject = {
        name: parts[0] || "Technical Project",
        technologies: parts[1] ? parts[1].split(/[,/]/).map((t) => t.trim()).filter(Boolean) : [],
        bullets: []
      };
      continue;
    }

    const cleanBullet = stripBulletMarker(line);
    if (cleanBullet.length < 15) continue;

    if (!currentProject) {
      currentProject = { name: "Technical Project", technologies: [], bullets: [] };
    }
    currentProject.bullets.push(cleanBullet);
  }

  if (currentProject) projects.push(currentProject);
  return projects.filter((p) => p.bullets.length > 0 || p.name !== "Technical Project");
}

/**
 * Full raw text parser returning a structured resume object + line classifications.
 * @param {string} rawText
 * @returns {object}
 */
function parseRawResumeText(rawText = "") {
  const lines = preprocessPdfText(rawText);
  const { sections, detectedHeadings } = segmentLinesIntoSections(lines);

  // Extract candidate name from header (first line that isn't contact info, a job title pipe, or a section header)
  const candidateName =
    sections.header.find(
      (l) => !CONTACT_PATTERN.test(l) && !CAREER_PREF_PATTERN.test(l) && l.length >= 2 && l.length <= 50 && !/\|/.test(l)
    ) ||
    lines[0] ||
    "Candidate";

  // Extract Contact Info
  const email = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || null;
  const phone = rawText.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)?.[0] || null;
  const linkedin = rawText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)?.[0] || null;
  const github = rawText.match(/github\.com\/[a-zA-Z0-9_-]+/i)?.[0] || null;

  // Extract Summary strictly from Summary section, excluding contact lines & career preferences
  const cleanSummaryLines = (sections.summary || [])
    .map(stripBulletMarker)
    .filter((l) => {
      const cls = classifyContentLine(l, "summary");
      return cls !== CONTENT_CATEGORIES.CONTACT && cls !== CONTENT_CATEGORIES.CAREER_PREFERENCE && l.length > 15;
    });
  const summary = cleanSummaryLines.join(" ").trim();

  // Extract Experience & Projects
  const workExperience = parseWorkExperience(sections.experience);
  const projects = parseProjects(sections.projects);

  // Extract Education
  const education = (sections.education || [])
    .filter((l) => stripBulletMarker(l).length > 3)
    .reduce((acc, line) => {
      const clean = stripBulletMarker(line);
      if (acc.length === 0 || EDUCATION_PATTERN.test(clean)) {
        acc.push({
          degree: clean,
          school: clean,
          year: (clean.match(/\b(19|20)\d{2}\b/) || [])[0] || null
        });
      }
      return acc;
    }, []);

  // Extract Certifications & Achievements
  const certifications = (sections.certifications || []).map(stripBulletMarker).filter((l) => l.length > 3);
  const achievements = (sections.achievements || []).map(stripBulletMarker).filter((l) => l.length > 5);

  // Extract Skills
  const skills = extractAllSkills(sections, rawText);

  // Years of experience
  const yearsOfExperience = estimateYearsOfExperience(rawText, sections.experience);

  // Build classified content map for downstream modules
  const classifiedContent = [];
  for (const [secKey, secLines] of Object.entries(sections)) {
    for (const line of secLines) {
      classifiedContent.push({
        text: stripBulletMarker(line),
        rawLine: line,
        section: secKey,
        category: classifyContentLine(line, secKey),
        isHeaderLine: isHeaderOrTitleLine(line, secKey)
      });
    }
  }

  return {
    rawText,
    candidateName,
    contactInfo: { email, phone, linkedin, github },
    summary,
    skills,
    workExperience,
    projects,
    education,
    certifications,
    achievements,
    yearsOfExperience,
    layout: "single-column",
    detectedHeadings: detectedHeadings.length > 0 ? detectedHeadings : ["Header"],
    sections,
    classifiedContent
  };
}

module.exports = {
  CONTENT_CATEGORIES,
  METRIC_PATTERN,
  preprocessPdfText,
  classifyContentLine,
  isHeaderOrTitleLine,
  segmentLinesIntoSections,
  parseRawResumeText
};
