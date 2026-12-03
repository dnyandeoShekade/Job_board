/**
 * Advanced Evidence-Based Feedback Generator
 *
 * Responsibilities:
 * - Context-aware Bullet Point Rewriter (skips contact info, titles, career prefs, and no-op rewrites)
 * - Verified Professional Summary Generator (2-4 lines, zero contact details or invented claims)
 * - Context-specific, non-duplicate Clarifying Questions
 * - Conditional, structured Actionable Recommendations ({ section, problem, whyItMatters, recommendation })
 */

const { evaluateStarBullet } = require("../frameworks/starEvaluator");
const { evaluateCarItem } = require("../frameworks/carEvaluator");
const { evaluateActionTaskResultBullet } = require("../frameworks/actionVerbEvaluator");
const { evaluateXyzStatement } = require("../frameworks/xyzEvaluator");
const { CONTENT_CATEGORIES, METRIC_PATTERN, classifyContentLine } = require("../parser/resumeParser");

const VERB_TEST_REGEX = /\b(built|developed|engineered|created|implemented|designed|architected|integrated|led|optimized|reduced|improved|achieved|delivered|deployed|managed|maintained|worked|assisted|helped|responsible|orchestrated|spearheaded|collaborated|automated|migrated|tested|configured|launched|scaled|refactored|analyzed|streamlined|established|mentored)\b/i;

const WEAK_VERB_UPGRADES = {
  worked: "Engineered",
  helped: "Collaborated on",
  assisted: "Supported and delivered",
  handled: "Managed",
  did: "Executed",
  made: "Built",
  used: "Leveraged",
  maintained: "Maintained and enhanced",
  created: "Architected and built",
  built: "Engineered",
  developed: "Designed and developed"
};

/**
 * Checks whether a candidate line is eligible for bullet rewriting.
 */
function isEligibleBullet(text = "", section = "experience") {
  const trimmed = String(text || "").trim();
  if (trimmed.length < 20 || trimmed.length > 350) return false;

  const category = classifyContentLine(trimmed, section);
  if (
    category === CONTENT_CATEGORIES.CONTACT ||
    category === CONTENT_CATEGORIES.CAREER_PREFERENCE ||
    category === CONTENT_CATEGORIES.EDUCATION_CERT ||
    category === CONTENT_CATEGORIES.SKILLS
  ) {
    return false;
  }

  // Must contain a verb (avoid rewriting bare job titles or noun fragments)
  if (!VERB_TEST_REGEX.test(trimmed)) return false;

  return true;
}

/**
 * Generates up to 3 honest, non-fabricated rewrite alternatives for a single eligible bullet.
 */
function improveExperienceBullet(bullet, section = "experience") {
  const trimmed = String(bullet || "").trim();
  if (!isEligibleBullet(trimmed, section)) {
    return null;
  }

  const star = evaluateStarBullet(trimmed);
  const car = evaluateCarItem(trimmed);
  const atr = evaluateActionTaskResultBullet(trimmed);
  const xyz = evaluateXyzStatement(trimmed);
  const hasMetric = METRIC_PATTERN.test(trimmed);

  let frameworkUsed = "STAR Framework";
  let identifiedProblem = "";
  let whyNeedsImprovement = "";
  let additionalInformationNeeded = null;
  let requiresUserConfirmation = false;
  const alternatives = [];

  // 1. Passive responsibility phrasing ("Responsible for...", "Duties included...")
  if (car.isResponsibilityOnly) {
    frameworkUsed = "CAR Framework";
    identifiedProblem = "Passive responsibility phrasing obscures your personal ownership and technical contribution.";
    whyNeedsImprovement = "Recruiters scan for direct ownership and concrete engineering actions rather than generic duty lists.";

    const ownershipVersion = trimmed
      .replace(/^responsible for\s+/i, "Owned and delivered ")
      .replace(/^duties included\s+/i, "Executed ")
      .replace(/^worked on\s+/i, "Engineered ")
      .replace(/^assisted in\s+/i, "Collaborated on delivering ")
      .replace(/^helped with\s+/i, "Co-developed ");

    const capitalized = ownershipVersion.charAt(0).toUpperCase() + ownershipVersion.slice(1);
    alternatives.push(capitalized);

    if (!hasMetric) {
      alternatives.push(`${capitalized.replace(/\.$/, "")}, resulting in [add verified impact/metric].`);
      additionalInformationNeeded = "What concrete feature did you own, and what measurable outcome resulted from this work?";
      requiresUserConfirmation = true;
    }
  } else if (atr.hasWeakVerb) {
    frameworkUsed = "Action + Task + Result Formula";
    identifiedProblem = `Weak opening verb ('${atr.openingWord}') understates your engineering ownership.`;
    whyNeedsImprovement = "Strong action verbs immediately signal technical leadership and initiative.";

    const replacement = WEAK_VERB_UPGRADES[atr.openingWord.toLowerCase()] || "Implemented";
    const upgraded = trimmed.replace(new RegExp(`^${atr.openingWord}\\b`, "i"), replacement);
    alternatives.push(upgraded);

    if (!hasMetric) {
      alternatives.push(`${upgraded.replace(/\.$/, "")}, achieving [add verified metric or outcome].`);
      additionalInformationNeeded = "Do you have a real performance, reliability, or adoption metric for this task?";
      requiresUserConfirmation = true;
    }
  } else if (!hasMetric && !star.elements.result) {
    frameworkUsed = section === "projects" ? "XYZ Framework" : "STAR Framework";
    identifiedProblem = "Describes the technical action but omits the outcome or scope.";
    whyNeedsImprovement = "Clarifying why the feature mattered or its real scale helps reviewers assess impact.";

    const firstWord = trimmed.split(/\s+/)[0].replace(/[^a-zA-Z]/g, "").toLowerCase();
    const strongerVerb = WEAK_VERB_UPGRADES[firstWord];
    const cleanBase = trimmed.replace(/\.$/, "");

    if (strongerVerb && strongerVerb.toLowerCase() !== firstWord) {
      alternatives.push(cleanBase.replace(new RegExp(`^${firstWord}\\b`, "i"), strongerVerb) + ".");
    }
    alternatives.push(`${cleanBase} — [specify verified outcome, scale, or user impact].`);

    additionalInformationNeeded = section === "projects"
      ? "What problem did this project feature solve, and did you measure any performance or user outcome?"
      : "Can you share the real outcome or scale of this work (without estimating)?";
    requiresUserConfirmation = true;
  } else {
    // Already has strong verb AND verified metric/result -> no rewrite needed!
    return null;
  }

  // Deduplicate and drop any alternative identical to originalText
  const uniqueAlts = Array.from(new Set(alternatives))
    .filter((alt) => alt && alt.trim().toLowerCase() !== trimmed.toLowerCase())
    .slice(0, 3);

  if (uniqueAlts.length === 0) {
    return null;
  }

  return {
    originalText: trimmed,
    identifiedProblem,
    applicableFramework: frameworkUsed,
    frameworkUsed,
    whyNeedsImprovement,
    improvedText: uniqueAlts[0],
    alternatives: uniqueAlts,
    missingEvidence: additionalInformationNeeded ? [additionalInformationNeeded] : [],
    additionalInformationNeeded,
    requiresUserConfirmation
  };
}

/**
 * Generates a clean 2-4 line professional summary from verified resume data only.
 * Never includes contact details, location, job preferences, or invented claims.
 */
function generateVerifiedProfessionalSummary(parsedResume = {}, detailedSkills = []) {
  const workExp = parsedResume.workExperience || [];
  const projects = parsedResume.projects || [];
  const rawSkills = parsedResume.skills || [];

  // Determine actual role/specialization
  const primaryRole = (workExp[0]?.title && workExp[0].title !== "Role" && workExp[0].title !== "Developer")
    ? workExp[0].title
    : (rawSkills.some((s) => /react|next/i.test(s)) && rawSkills.some((s) => /node|express|mongo|postgres/i.test(s)))
      ? "Full-Stack Developer"
      : rawSkills.some((s) => /react|next|vue|angular|css/i.test(s))
        ? "Frontend Developer"
        : rawSkills.some((s) => /node|python|java|sql|express/i.test(s))
          ? "Backend / Software Developer"
          : "Software Developer";

  // Verified experience phrase (never invent years!)
  const years = Number(parsedResume.yearsOfExperience || 0);
  const expPhrase = workExp.length > 0 && years >= 1
    ? `with ${years}+ years of hands-on experience`
    : projects.length > 0
      ? `with practical experience building ${projects.length} technical project${projects.length > 1 ? "s" : ""}`
      : "with foundational software development skills";

  // Prioritize verified skills (Work Proven -> Project Proven -> Explicitly Listed)
  const prioritizedSkills = detailedSkills.length > 0
    ? [
        ...detailedSkills.filter((s) => s.verificationStatus === "Work Experience Proven"),
        ...detailedSkills.filter((s) => s.verificationStatus === "Project Proven"),
        ...detailedSkills.filter((s) => s.verificationStatus === "Explicitly Listed")
      ].map((s) => s.name)
    : rawSkills;

  const topSkills = Array.from(new Set(prioritizedSkills)).slice(0, 6);
  const skillsSentence = topSkills.length > 0
    ? ` Core technical proficiencies include ${topSkills.join(", ")}.`
    : "";

  const projectNames = projects
    .map((p) => p.name)
    .filter((n) => n && n !== "Technical Project")
    .slice(0, 2);

  const projectSentence = projectNames.length > 0
    ? ` Demonstrated end-to-end implementation across projects such as ${projectNames.join(" and ")}.`
    : "";

  return `${primaryRole} ${expPhrase} in designing and delivering reliable web and software solutions.${skillsSentence}${projectSentence}`.trim();
}

/**
 * Generates categorized, context-aware, non-duplicate clarifying questions.
 */
function buildClarifyingQuestions(parsedResume = {}, detailedSkills = [], improvedExperience = []) {
  const questions = [];
  const seenQuestions = new Set();

  const addQuestion = (category, context, question) => {
    const norm = question.trim().toLowerCase();
    if (seenQuestions.has(norm)) return;
    seenQuestions.add(norm);
    questions.push({ category, context, question });
  };

  // 1. Work Experience questions (max 2)
  const expBullets = (parsedResume.workExperience || []).flatMap((e) => e.bullets || []);
  const unquantifiedExp = expBullets.filter((b) => isEligibleBullet(b, "experience") && !METRIC_PATTERN.test(b));
  if (expBullets.length === 0 && (parsedResume.workExperience || []).length > 0) {
    addQuestion(
      "Work Experience",
      "Work Experience Section",
      "What specific features did you independently develop, and what were your core technical responsibilities?"
    );
  } else if (unquantifiedExp.length > 0) {
    addQuestion(
      "Measurable Achievements",
      unquantifiedExp[0],
      "Do you have actual performance, latency, or efficiency metrics for this work?"
    );
    if (unquantifiedExp.length > 1) {
      addQuestion(
        "Work Experience",
        unquantifiedExp[1],
        "What was your individual technical contribution compared to the rest of the team?"
      );
    }
  }

  // 2. Project Description questions (max 2)
  const projects = parsedResume.projects || [];
  if (projects.length > 0) {
    const sparseProject = projects.find((p) => (p.bullets || []).length <= 1);
    if (sparseProject) {
      addQuestion(
        "Project Description",
        sparseProject.name || "Projects",
        `For "${sparseProject.name || "your project"}", what problem does it solve, which technologies did you implement, and what key features did you build?`
      );
    }
    const projectWithoutMetrics = projects.find((p) => !(p.bullets || []).some((b) => METRIC_PATTERN.test(b)));
    if (projectWithoutMetrics) {
      addQuestion(
        "Project Description",
        projectWithoutMetrics.name || "Projects",
        `Did you implement any performance optimizations, Lighthouse/test benchmarks, or scalability improvements in "${projectWithoutMetrics.name || "this project"}"?`
      );
    }
  }

  // 3. Technical Skills verification questions (max 1)
  const listedOnlySkills = detailedSkills.filter((s) => s.verificationStatus === "Explicitly Listed").map((s) => s.name);
  if (listedOnlySkills.length > 0) {
    const sample = listedOnlySkills.slice(0, 3).join(", ");
    addQuestion(
      "Technical Skills",
      `Listed-only skills: ${sample}`,
      `Where have you applied ${sample} in real work or projects? Provide a concrete example so they can be verified.`
    );
  }

  return questions.slice(0, 5);
}

/**
 * Generates conditional, non-repetitive, structured Actionable Recommendations.
 */
function buildConditionalRecommendations(parsedResume = {}, scoringResult = {}, detailedSkills = []) {
  const recommendations = [];
  const projects = parsedResume.projects || [];
  const skills = parsedResume.skills || [];
  const experienceBullets = (parsedResume.workExperience || []).flatMap((e) => e.bullets || []);
  const projectBullets = projects.flatMap((p) => p.bullets || []);
  const allBullets = [...experienceBullets, ...projectBullets];

  const quantifiedCount = allBullets.filter((b) => METRIC_PATTERN.test(b)).length;
  const listedOnlyCount = detailedSkills.filter((s) => s.verificationStatus === "Explicitly Listed").length;

  // 1. Contact Info (only if missing)
  if (!parsedResume.contactInfo?.linkedin) {
    recommendations.push({
      section: "Contact Information",
      problem: "LinkedIn profile URL was not detected in the resume header.",
      whyItMatters: "Recruiters and ATS systems routinely cross-check LinkedIn profiles to verify work history.",
      recommendation: "Add your full LinkedIn URL (linkedin.com/in/your-handle) to the top contact line."
    });
  }

  // 2. Work Experience ownership / contribution
  if (experienceBullets.length === 0 && (parsedResume.workExperience || []).length > 0) {
    recommendations.push({
      section: "Work Experience",
      problem: "Work roles are listed without detailed responsibility or achievement bullets.",
      whyItMatters: "Hiring managers need concrete evidence of what features you built and owned.",
      recommendation: "Add 3–5 bullet points per role explaining the features you developed, architecture decisions, and your individual contribution."
    });
  } else if ((scoringResult.scoreBreakdown?.workExperience?.deductions || []).some((d) => /passive|responsible for/i.test(d))) {
    recommendations.push({
      section: "Work Experience",
      problem: "Some experience bullets use passive duty phrasing ('Responsible for...') instead of active ownership.",
      whyItMatters: "Passive phrasing hides your personal engineering contribution.",
      recommendation: "Rewrite duty-based bullets to start with strong action verbs explaining which features you developed and delivered."
    });
  }

  // 3. Metrics (ONLY if fewer than 2 quantified bullets actually found!)
  if (quantifiedCount < 2 && allBullets.length > 0) {
    recommendations.push({
      section: "Measurable Achievements",
      problem: `Only ${quantifiedCount} bullet(s) include concrete quantitative metrics.`,
      whyItMatters: "Verified numbers (latency, test coverage, users, load time) substantiate engineering impact.",
      recommendation: "Where genuine metrics exist, add real measurements (e.g., API latency reduction, Lighthouse scores, or user volume) without estimating."
    });
  }

  // 4. Projects (ONLY if < 2 projects OR projects lack technical depth)
  if (projects.length === 0) {
    recommendations.push({
      section: "Projects",
      problem: "No dedicated Projects section was detected.",
      whyItMatters: "Projects prove hands-on architecture and implementation fluency.",
      recommendation: "Add 2–3 technical projects detailing the problem solved, tech stack, APIs/database design, and your individual contribution."
    });
  } else if (projects.length === 1) {
    recommendations.push({
      section: "Projects",
      problem: "Only 1 project is documented.",
      whyItMatters: "Multiple projects demonstrate breadth across frontend, backend, and deployment.",
      recommendation: "Add a second project describing the architecture, core features, APIs, and database usage."
    });
  } else if (projects.some((p) => (p.bullets || []).length === 0)) {
    recommendations.push({
      section: "Projects",
      problem: "One or more projects lack detailed implementation bullets.",
      whyItMatters: "Project titles alone do not explain technical complexity or your role.",
      recommendation: "Describe the architecture, important features, APIs, database usage, and your individual contribution for each project."
    });
  }

  // 5. Skills verification (ONLY if skills are sparse OR many listed skills have no Work/Project proof)
  if (skills.length < 6) {
    recommendations.push({
      section: "Technical Skills",
      problem: `Only ${skills.length} technical skills were detected.`,
      whyItMatters: "ATS keyword filters rely on explicit coverage of languages, frameworks, and tools.",
      recommendation: "Group your verified skills into clear categories (Languages, Frameworks, Databases, Cloud/Tools)."
    });
  } else if (listedOnlyCount > 5) {
    recommendations.push({
      section: "Technical Skills",
      problem: `${listedOnlyCount} listed skills do not appear in your Work Experience or Project bullets.`,
      whyItMatters: "Unverified keyword lists carry less weight than skills demonstrated in real implementations.",
      recommendation: "Reference your most important listed skills directly inside your Work Experience or Project bullets to prove hands-on usage."
    });
  }

  // 6. Professional Summary (only if missing or brief)
  if (!parsedResume.summary || parsedResume.summary.trim().length < 30) {
    recommendations.push({
      section: "Professional Summary",
      problem: "Professional summary is missing or too brief.",
      whyItMatters: "A 2–4 line summary immediately frames your specialization and verified stack for recruiters.",
      recommendation: "Add a concise 2–4 line summary at the top highlighting your role, verified core technologies, and project/work focus."
    });
  }

  return recommendations;
}

/**
 * Generates categorized feedback across all resume dimensions.
 */
function generateAdvancedFeedback(parsedResume = {}, scoringResult = {}, detailedSkillAnalysis = null) {
  const weaknesses = [];
  const strengths = [];
  const missingInformation = [];
  const frameworkEvaluation = [];

  const detailedSkills = detailedSkillAnalysis?.detectedSkillsDetailed || [];

  const experienceBullets = (parsedResume.workExperience || [])
    .flatMap((exp) => exp.bullets || (exp.description ? [exp.description] : []));
  const projectBullets = (parsedResume.projects || [])
    .flatMap((proj) => proj.bullets || (proj.description ? [proj.description] : []));

  // 1. Context-Aware Bullet Point Rewrites (only eligible bullets with real improvements)
  const expRewrites = experienceBullets
    .map((b) => improveExperienceBullet(b, "experience"))
    .filter(Boolean);
  const projRewrites = projectBullets
    .map((b) => improveExperienceBullet(b, "projects"))
    .filter(Boolean);

  const improvedExperience = [...expRewrites, ...projRewrites].slice(0, 6);

  improvedExperience.forEach((item) => {
    if (item.requiresUserConfirmation) {
      weaknesses.push({
        category: "Work Experience",
        originalText: item.originalText,
        identifiedProblem: item.identifiedProblem,
        applicableFramework: item.applicableFramework,
        whyNeedsImprovement: item.whyNeedsImprovement,
        suggestedRewrittenVersion: item.improvedText,
        additionalInformationNeeded: item.additionalInformationNeeded
      });
    }
  });

  // 2. Technical Skills Feedback
  const skills = parsedResume.skills || [];
  if (skills.length >= 8) {
    strengths.push({
      category: "Technical Skills",
      observation: `Strong technical breadth with ${skills.length} recognized skills across your stack.`
    });
  } else {
    weaknesses.push({
      category: "Technical Skills",
      originalText: skills.join(", ") || "(Empty)",
      identifiedProblem: "Low technical keyword density.",
      applicableFramework: "ATS Framework",
      whyNeedsImprovement: "ATS filters evaluate keyword matches for core languages, frameworks, and tools.",
      suggestedRewrittenVersion: "Group verified skills into Languages, Frameworks, Databases, and Cloud/Tools.",
      additionalInformationNeeded: "Which tools, libraries, or databases have you used in real projects?"
    });
  }

  // 3. Projects Feedback
  const projects = parsedResume.projects || [];
  if (projects.length > 0) {
    strengths.push({
      category: "Projects",
      observation: `${projects.length} practical project${projects.length > 1 ? "s" : ""} documented, demonstrating hands-on engineering.`
    });
  } else {
    missingInformation.push({
      category: "Projects",
      detail: "No dedicated projects section found.",
      importance: "Projects demonstrate hands-on problem-solving and modern toolchain fluency."
    });
  }

  // 4. Verified Professional Summary (always clean, 2-4 lines, zero contact info)
  const improvedSummary = generateVerifiedProfessionalSummary(parsedResume, detailedSkills);
  if (parsedResume.summary && parsedResume.summary.trim().length >= 30) {
    strengths.push({
      category: "Professional Summary",
      observation: "Dedicated Professional Summary establishes candidate specialization clearly."
    });
  } else {
    weaknesses.push({
      category: "Professional Summary",
      originalText: parsedResume.summary || "(None)",
      identifiedProblem: "Missing or overly brief professional summary.",
      applicableFramework: "ATS & Professional Structure",
      whyNeedsImprovement: "A 2-4 line summary introduces your specialization and core verified skills.",
      suggestedRewrittenVersion: improvedSummary,
      additionalInformationNeeded: "What is your primary specialization and core tech stack?"
    });
  }

  // 5. Achievements Feedback
  const allBullets = [...experienceBullets, ...projectBullets, ...(parsedResume.achievements || [])];
  const quantifiedCount = allBullets.filter((b) => METRIC_PATTERN.test(b)).length;
  if (quantifiedCount >= 2) {
    strengths.push({
      category: "Achievements",
      observation: `${quantifiedCount} bullet points include concrete quantitative metrics or benchmarks.`
    });
  } else {
    weaknesses.push({
      category: "Achievements",
      originalText: "Limited numerical metrics in experience/project bullets.",
      identifiedProblem: "Few quantified results or scale markers found.",
      applicableFramework: "XYZ Achievement Framework",
      whyNeedsImprovement: "Quantified metrics provide objective credibility for candidate contributions.",
      suggestedRewrittenVersion: "Frame accomplishments using real outcomes: Accomplished [X], measured by [Y], by doing [Z].",
      additionalInformationNeeded: "Do you have verified metrics (e.g., latency, Lighthouse score, users)?"
    });
  }

  // 6. Contact Information Check
  if (!parsedResume.contactInfo?.email || !parsedResume.contactInfo?.phone) {
    missingInformation.push({
      category: "Contact Information",
      detail: "Incomplete contact details (missing verified phone or email).",
      importance: "Essential for recruiter outreach and ATS applicant profiling."
    });
  }

  // Compile Framework Evaluation summary entries
  frameworkEvaluation.push({
    frameworkName: "STAR Framework",
    evaluatedContent: "Work Experience & Project Descriptions",
    identifiedIssues: improvedExperience.filter((b) => b.applicableFramework === "STAR Framework").map((b) => b.identifiedProblem),
    suggestions: ["Connect technical actions directly to verified engineering or business outcomes."]
  });
  frameworkEvaluation.push({
    frameworkName: "CAR Framework",
    evaluatedContent: "Responsibility vs Accomplishment phrasing",
    identifiedIssues: improvedExperience.filter((b) => b.applicableFramework === "CAR Framework").map((b) => b.identifiedProblem),
    suggestions: ["Replace passive 'Responsible for' phrasing with active ownership statements."]
  });
  frameworkEvaluation.push({
    frameworkName: "XYZ Framework",
    evaluatedContent: "Achievement Quantification",
    identifiedIssues: quantifiedCount >= 2 ? [] : ["Limited quantified percentages or operational benchmarks."],
    suggestions: ["Use Accomplished [X], measured by [Y], by doing [Z] where genuine metrics exist."]
  });
  frameworkEvaluation.push({
    frameworkName: "ATS Readability (10 Pillars)",
    evaluatedContent: "Formatting, headings, layout, and extractability",
    identifiedIssues: (scoringResult.scoreBreakdown?.structureAndAts?.deductions || []),
    suggestions: ["Maintain a single-column layout with standard headings and complete contact links."]
  });

  const additionalQuestions = buildClarifyingQuestions(parsedResume, detailedSkills, improvedExperience);
  const improvementSuggestions = buildConditionalRecommendations(parsedResume, scoringResult, detailedSkills);

  return {
    strengths,
    weaknesses,
    missingInformation,
    additionalQuestions,
    frameworkEvaluation,
    improvedExperience,
    improvedSummary,
    improvementSuggestions
  };
}

module.exports = {
  improveExperienceBullet,
  generateVerifiedProfessionalSummary,
  generateAdvancedFeedback
};
