/**
 * ATS-Friendly Resume Evaluation Engine
 * Evaluates 10 standard ATS compatibility criteria without claiming guaranteed compatibility:
 *
 * 1. Standard section headings
 * 2. Contact information readability
 * 3. Consistent date formatting
 * 4. Reverse chronological work experience
 * 5. Text extraction quality
 * 6. Single-column versus complex multi-column layouts
 * 7. Tables, graphics, icons, and text boxes that may interfere with parsing
 * 8. Relevant keywords and technical skills
 * 9. Clear section organization
 * 10. Consistent formatting
 *
 * Every check returns: PASS / FAIL / WARN, actual extracted evidence, reason, and suggestedCorrection.
 */

const STANDARD_HEADINGS = [
  "work experience", "experience", "employment history", "professional experience",
  "education", "academic background", "qualifications",
  "technical skills", "skills", "core competencies", "technologies",
  "projects", "academic projects", "personal projects", "key projects",
  "certifications", "licenses & certifications",
  "summary", "professional summary", "about me",
  "contact", "contact information"
];

const NON_STANDARD_HEADINGS = [
  "where i've been", "what i do", "my journey", "wizardry", "hacks",
  "passions", "trivia", "side gigs", "life story"
];

/**
 * Checks contact information readability
 * @param {string} text
 * @returns {object}
 */
function evaluateContactInfo(text = "") {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const phoneRegex = /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/;
  const linkedinRegex = /linkedin\.com\/in\/[a-zA-Z0-9_-]+/i;
  const githubRegex = /github\.com\/[a-zA-Z0-9_-]+/i;

  const emailMatch = text.match(emailRegex);
  const phoneMatch = text.match(phoneRegex);
  const linkedinMatch = text.match(linkedinRegex);
  const githubMatch = text.match(githubRegex);

  const hasEmail = Boolean(emailMatch);
  const hasPhone = Boolean(phoneMatch);
  const hasLinkedIn = Boolean(linkedinMatch);
  const hasGithub = Boolean(githubMatch);

  let score = 0;
  if (hasEmail) score += 40;
  if (hasPhone) score += 40;
  if (hasLinkedIn) score += 15;
  if (hasGithub) score += 5;

  return {
    hasEmail,
    hasPhone,
    hasLinkedIn,
    hasGithub,
    score: Math.min(100, score),
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0] : null,
    linkedin: linkedinMatch ? linkedinMatch[0] : null,
    github: githubMatch ? githubMatch[0] : null,
    missing: [
      !hasEmail ? "Email" : null,
      !hasPhone ? "Phone Number" : null,
      !hasLinkedIn ? "LinkedIn Profile" : null
    ].filter(Boolean)
  };
}

/**
 * Checks date formatting consistency across text
 * @param {string} text
 * @returns {object}
 */
function evaluateDateFormatting(text = "") {
  const monthYearMatches = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b/gi) || [];
  const slashDateMatches = text.match(/\b\d{1,2}\/\d{4}\b/g) || [];
  const yearOnlyMatches = text.match(/\b(19|20)\d{2}\s*[-–—]\s*((19|20)\d{2}|Present|Current)\b/gi) || [];
  const fullRangeMatches = text.match(/\b\d{1,2}\/\d{4}\s*[-–—]\s*(\d{1,2}\/\d{4}|Present|Current)\b/gi) || [];

  const allFoundDates = [
    ...fullRangeMatches,
    ...monthYearMatches,
    ...slashDateMatches,
    ...yearOnlyMatches
  ];

  const totalDateInstances = allFoundDates.length;

  let isConsistent = true;
  if (monthYearMatches.length > 0 && slashDateMatches.length > 0) {
    isConsistent = false;
  }

  return {
    totalDateInstances,
    hasDates: totalDateInstances > 0,
    isConsistent,
    foundMonthYear: monthYearMatches.length,
    foundNumericSlash: slashDateMatches.length,
    foundYearRange: yearOnlyMatches.length,
    sampleDates: allFoundDates.slice(0, 5)
  };
}

/**
 * Evaluates formatting & bullet consistency across raw text
 */
function evaluateFormattingConsistency(rawText = "") {
  const lines = String(rawText || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const bulletStyles = new Set();
  for (const line of lines) {
    const m = line.match(/^([•▪◦●\-\*])\s+/);
    if (m) bulletStyles.add(m[1]);
  }

  const hasMixedBullets = bulletStyles.size > 1;
  const hasExcessiveSymbols = /[│┌┐└┘├┤┬┴┼]{2,}/.test(rawText);
  const bulletCount = lines.filter((l) => /^[•▪◦●\-\*]\s+/.test(l)).length;

  return {
    bulletStyles: Array.from(bulletStyles),
    hasMixedBullets,
    hasExcessiveSymbols,
    bulletCount
  };
}

/**
 * Evaluates the 10 ATS criteria
 * @param {object} parsedResume
 * @returns {object}
 */
function evaluateAtsReadability(parsedResume = {}) {
  const rawText = parsedResume.rawText || "";
  const headings = parsedResume.detectedHeadings || [];
  const layout = parsedResume.layout || "single-column";
  const hasTables = Boolean(parsedResume.hasTables);
  const hasImagesOrIcons = Boolean(parsedResume.hasImagesOrIcons);

  const contactEval = evaluateContactInfo(rawText || JSON.stringify(parsedResume.contactInfo || {}));
  // Fallback to structured contactInfo if rawText didn't contain it
  const hasEmail = contactEval.hasEmail || Boolean(parsedResume.contactInfo?.email);
  const hasPhone = contactEval.hasPhone || Boolean(parsedResume.contactInfo?.phone);
  const hasLinkedIn = contactEval.hasLinkedIn || Boolean(parsedResume.contactInfo?.linkedin);
  const hasGithub = contactEval.hasGithub || Boolean(parsedResume.contactInfo?.github);

  const missingContacts = [
    !hasEmail ? "Email" : null,
    !hasPhone ? "Phone Number" : null,
    !hasLinkedIn ? "LinkedIn Profile" : null
  ].filter(Boolean);

  const dateEval = evaluateDateFormatting(rawText);
  const formatEval = evaluateFormattingConsistency(rawText);

  const criteriaResults = [];

  // 1. Standard section headings
  const recognizedStandard = headings.filter((h) =>
    STANDARD_HEADINGS.some((std) => h.toLowerCase().includes(std))
  );
  const foundNonStandard = headings.filter((h) =>
    NON_STANDARD_HEADINGS.some((non) => h.toLowerCase().includes(non))
  );

  const headingScore = foundNonStandard.length > 0 ? 5 : recognizedStandard.length >= 4 ? 10 : recognizedStandard.length >= 2 ? 7 : 4;
  criteriaResults.push({
    criterion: "1. Standard Section Headings",
    score: headingScore,
    maxScore: 10,
    status: headingScore >= 8 ? "PASS" : headingScore >= 6 ? "WARN" : "FAIL",
    observation: foundNonStandard.length > 0
      ? `Non-standard heading found: '${foundNonStandard.join(", ")}'.`
      : `Extracted standard headings: [${(recognizedStandard.length > 0 ? recognizedStandard : headings).join(", ")}].`,
    reason: foundNonStandard.length > 0
      ? "Creative or non-standard headings can confuse ATS section classifiers."
      : recognizedStandard.length >= 4
        ? "All core sections use standard ATS-recognizable labels."
        : `Only ${recognizedStandard.length} standard section headings detected.`,
    suggestedCorrection: headingScore >= 8
      ? null
      : "Use standard headings such as 'Professional Summary', 'Technical Skills', 'Work Experience', 'Projects', and 'Education'."
  });

  // 2. Contact info readability (NEVER mark PASS if Email, Phone, or LinkedIn is missing)
  const contactSnippet = [
    contactEval.email || parsedResume.contactInfo?.email,
    contactEval.phone || parsedResume.contactInfo?.phone,
    contactEval.linkedin || parsedResume.contactInfo?.linkedin,
    contactEval.github || parsedResume.contactInfo?.github
  ].filter(Boolean).join(" | ");

  let contactStatus = "PASS";
  let contactScore = 10;
  if (!hasEmail || !hasPhone) {
    contactStatus = "FAIL";
    contactScore = 4;
  } else if (!hasLinkedIn) {
    contactStatus = "WARN";
    contactScore = 7;
  }

  criteriaResults.push({
    criterion: "2. Contact Information Readability",
    score: contactScore,
    maxScore: 10,
    status: contactStatus,
    observation: missingContacts.length > 0
      ? `Extracted: ${contactSnippet || "None"}. Missing: ${missingContacts.join(", ")}.`
      : `Verified contacts: ${contactSnippet}.`,
    reason: missingContacts.length > 0
      ? `Missing ${missingContacts.join(", ")} reduces recruiter reachability and ATS profile completeness.`
      : "Email, phone, and LinkedIn profile are cleanly parseable.",
    suggestedCorrection: missingContacts.length > 0
      ? `Add your missing ${missingContacts.join(", ")} in plain text at the top of your resume.`
      : null
  });

  // 3. Consistent date formatting
  const dateSnippet = dateEval.sampleDates.length > 0 ? dateEval.sampleDates.join(", ") : "No date ranges detected";
  let dateStatus = "PASS";
  let dateScore = 10;
  if (!dateEval.hasDates) {
    dateStatus = "WARN";
    dateScore = 6;
  } else if (!dateEval.isConsistent) {
    dateStatus = "WARN";
    dateScore = 6;
  }

  criteriaResults.push({
    criterion: "3. Consistent Date Formatting",
    score: dateScore,
    maxScore: 10,
    status: dateStatus,
    observation: `Extracted dates: ${dateSnippet}.`,
    reason: !dateEval.hasDates
      ? "No employment or project timeline dates were detected in the text."
      : dateEval.isConsistent
        ? "Dates follow a consistent format across entries."
        : "Mixed date formats detected (both Month Year and MM/YYYY).",
    suggestedCorrection: dateStatus === "PASS"
      ? null
      : "Use a single consistent format such as 'MMM YYYY – MMM YYYY' or 'MM/YYYY – Present' across all roles and projects."
  });

  // 4. Reverse chronological order
  const isChronological = parsedResume.isReverseChronological !== false;
  criteriaResults.push({
    criterion: "4. Reverse Chronological Work Experience",
    score: isChronological ? 10 : 5,
    maxScore: 10,
    status: isChronological ? "PASS" : "WARN",
    observation: isChronological
      ? "Most recent position/education appears first."
      : "Chronological ordering appears out of reverse order.",
    reason: isChronological
      ? "ATS timelines expect newest experience at the top."
      : "Older roles appearing first can obscure recent experience.",
    suggestedCorrection: isChronological ? null : "Order Work Experience and Education from most recent to oldest."
  });

  // 5. Text extraction quality
  const printableRatio = rawText.length > 0
    ? (rawText.replace(/[\x00-\x1F\x7F-\x9F]/g, "").length / rawText.length)
    : 1;
  const pctPrintable = (printableRatio * 100).toFixed(1);
  const textQualityScore = rawText.length > 0 && rawText.length < 30 ? 4 : printableRatio > 0.98 ? 10 : 5;
  criteriaResults.push({
    criterion: "5. Text Extraction Quality",
    score: textQualityScore,
    maxScore: 10,
    status: textQualityScore === 10 ? "PASS" : "FAIL",
    observation: `${pctPrintable}% clean printable UTF-8 characters (${rawText.length} chars extracted).`,
    reason: textQualityScore === 10
      ? "Text stream extracted cleanly without garbled glyphs."
      : "Low printable character ratio or insufficient extractable text.",
    suggestedCorrection: textQualityScore === 10 ? null : "Export your resume as a text-selectable PDF (not a scanned image) using standard fonts."
  });

  // 6. Single-column vs complex multi-column
  const isSingleColumn = layout === "single-column";
  criteriaResults.push({
    criterion: "6. Single-Column vs Complex Multi-Column Layout",
    score: isSingleColumn ? 10 : 6,
    maxScore: 10,
    status: isSingleColumn ? "PASS" : "WARN",
    observation: `Detected layout stream: ${layout}.`,
    reason: isSingleColumn
      ? "Single-column linear flow prevents horizontal column merging in ATS parsers."
      : "Multi-column layouts may interleave unrelated text blocks during extraction.",
    suggestedCorrection: isSingleColumn ? null : "Convert multi-column sidebars into a clean single-column layout."
  });

  // 7. Parsing interference (Tables, graphics, icons, text boxes)
  const hasInterference = hasTables || hasImagesOrIcons || formatEval.hasExcessiveSymbols;
  criteriaResults.push({
    criterion: "7. Absence of Complex Parsing Obstacles",
    score: !hasInterference ? 10 : 6,
    maxScore: 10,
    status: !hasInterference ? "PASS" : "WARN",
    observation: !hasInterference
      ? "No tables, floating text boxes, or ASCII box-drawing obstacles detected."
      : "Detected table/graphic or box-drawing characters that can fragment parsing.",
    reason: !hasInterference
      ? "Plain text hierarchy parses reliably."
      : "Legacy ATS parsers often skip or scramble content inside tables and graphics.",
    suggestedCorrection: !hasInterference ? null : "Remove layout tables, icons, and text boxes in favor of standard headings and bullets."
  });

  // 8. Relevant technical skills grouped clearly
  const skillsCount = (parsedResume.skills || []).length;
  criteriaResults.push({
    criterion: "8. Grouped Keywords & Technical Skills",
    score: skillsCount >= 5 ? 10 : skillsCount >= 2 ? 6 : 3,
    maxScore: 10,
    status: skillsCount >= 5 ? "PASS" : skillsCount >= 2 ? "WARN" : "FAIL",
    observation: `Parsed ${skillsCount} technical competencies.`,
    reason: skillsCount >= 5
      ? "Sufficient domain keywords present for ATS indexing."
      : "Too few recognizable technical keywords for reliable ATS matching.",
    suggestedCorrection: skillsCount >= 5 ? null : "Add a dedicated 'Technical Skills' section grouped by Languages, Frameworks, Databases, and Tools."
  });

  // 9. Clear section organization
  const hasClearOrganization = recognizedStandard.length >= 3;
  criteriaResults.push({
    criterion: "9. Clear Section Organization",
    score: hasClearOrganization ? 10 : 6,
    maxScore: 10,
    status: hasClearOrganization ? "PASS" : "WARN",
    observation: `Identified ${recognizedStandard.length} distinct standard sections.`,
    reason: hasClearOrganization
      ? "Clear separation between Summary, Skills, Experience, Projects, and Education."
      : "Fewer than 3 distinct standard sections detected.",
    suggestedCorrection: hasClearOrganization ? null : "Separate content using clear, standalone section headings."
  });

  // 10. Consistent formatting (real check, not hardcoded PASS!)
  let formatScore = 10;
  let formatStatus = "PASS";
  let formatReason = "Consistent bullet markers and clean typography verified.";
  let formatCorrection = null;

  if (formatEval.hasMixedBullets) {
    formatScore = 7;
    formatStatus = "WARN";
    formatReason = `Mixed bullet markers detected (${formatEval.bulletStyles.join(", ")}).`;
    formatCorrection = "Standardize on a single bullet style (e.g., •) across all sections.";
  } else if (rawText.length > 100 && formatEval.bulletCount === 0) {
    formatScore = 6;
    formatStatus = "WARN";
    formatReason = "No standard bullet markers (• or -) detected; dense paragraphs are harder for ATS and recruiters to scan.";
    formatCorrection = "Use concise bullet points (•) for work experience and project descriptions.";
  }

  criteriaResults.push({
    criterion: "10. Consistent Formatting & Typography",
    score: formatScore,
    maxScore: 10,
    status: formatStatus,
    observation: formatEval.bulletCount > 0
      ? `Detected ${formatEval.bulletCount} bullet lines using marker(s): [${formatEval.bulletStyles.join(", ") || "standard"}].`
      : "Paragraph-based formatting detected without explicit bullet markers.",
    reason: formatReason,
    suggestedCorrection: formatCorrection
  });

  const totalScore = criteriaResults.reduce((acc, curr) => acc + curr.score, 0);
  const normalizedScore = Math.round((totalScore / 100) * 20);

  return {
    frameworkName: "ATS-Friendly Evaluation (10 Pillars)",
    totalAtsScore: totalScore,
    scoreOutOf20: normalizedScore,
    disclaimer: "Note: This is an evidence-based parser readability assessment (feeds directly into Structure & ATS 20 pts), not a guarantee for every commercial ATS.",
    criteriaResults,
    passedCriteria: criteriaResults.filter((c) => c.status === "PASS").length,
    warnings: criteriaResults.filter((c) => c.status === "WARN").map((c) => c.observation),
    failures: criteriaResults.filter((c) => c.status === "FAIL").map((c) => c.observation),
    extractedParserEvidence: {
      extractedHeadings: recognizedStandard.length > 0 ? recognizedStandard : headings,
      extractedContact: {
        email: contactEval.email || parsedResume.contactInfo?.email || "Not detected",
        phone: contactEval.phone || parsedResume.contactInfo?.phone || "Not detected",
        linkedin: contactEval.linkedin || parsedResume.contactInfo?.linkedin || "Not detected",
        github: contactEval.github || parsedResume.contactInfo?.github || "Not detected"
      },
      extractedDates: dateEval.sampleDates,
      layoutType: layout,
      characterFidelity: `${pctPrintable}% printable text`,
      parsingObstacles: hasInterference ? "Warning: Graphical/Table containers" : "0 blocking obstacles"
    }
  };
}

module.exports = {
  STANDARD_HEADINGS,
  evaluateContactInfo,
  evaluateDateFormatting,
  evaluateAtsReadability
};
