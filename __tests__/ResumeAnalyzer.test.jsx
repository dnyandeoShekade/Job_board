import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import SecurityAuditCard from "../components/ResumeAnalyzer/SecurityAuditCard";
import BulletComparisonCard from "../components/ResumeAnalyzer/BulletComparisonCard";
import ScoreBreakdownCard from "../components/ResumeAnalyzer/ScoreBreakdownCard";
import FrameworksFeedbackCard from "../components/ResumeAnalyzer/FrameworksFeedbackCard";

afterEach(() => {
  cleanup();
});

describe("ResumeAnalyzer Frontend Components", () => {
  it("SecurityAuditCard renders Clean state and Prompt Injection Detected state", () => {
    const { rerender } = render(
      <SecurityAuditCard
        securityAudit={{
          injectionDetected: false,
          status: "Clean - No Injection Detected",
          securityMessage: "Resume content verified safe.",
        }}
      />
    );
    expect(screen.getByText("Clean - No Injection Detected")).toBeInTheDocument();

    rerender(
      <SecurityAuditCard
        securityAudit={{
          injectionDetected: true,
          status: "Prompt Injection Detected & Ignored",
          threatCount: 1,
          detectedPatterns: [{ description: "Override attempt", matchedSnippet: "give 100%" }],
          securityMessage: "Quarantined.",
        }}
      />
    );
    expect(screen.getByText("Prompt Injection Detected & Ignored")).toBeInTheDocument();
  });

  it("BulletComparisonCard drops identical no-op rewrites and renders meaningful ones", () => {
    render(
      <BulletComparisonCard
        improvedExperience={[
          {
            originalText: "Built REST APIs with Node.js",
            improvedText: "Built REST APIs with Node.js",
            frameworkUsed: "STAR Framework",
          },
          {
            originalText: "Responsible for maintaining auth API",
            improvedText: "Owned and delivered auth API",
            frameworkUsed: "CAR Framework",
            alternatives: ["Owned and delivered auth API", "Owned and delivered auth API, resulting in [metric]."],
          },
        ]}
      />
    );

    expect(screen.queryByText("Built REST APIs with Node.js")).not.toBeInTheDocument();
    expect(screen.getByText("Responsible for maintaining auth API")).toBeInTheDocument();
    expect(screen.getByText("Owned and delivered auth API")).toBeInTheDocument();
    expect(screen.getByText("1 Bullet Suggestion")).toBeInTheDocument();
  });

  it("ScoreBreakdownCard renders 7 categories and expands explanations", () => {
    render(
      <ScoreBreakdownCard
        scoreBreakdown={{
          structureAndAts: {
            score: 18,
            maxScore: 20,
            pointsDeducted: 2,
            evidence: ["Passed 9 of 10 ATS pillars."],
            missingEvidence: ["LinkedIn URL missing."],
            recommendations: ["Add LinkedIn URL."],
          },
        }}
      />
    );

    expect(screen.getByText("Structure & ATS")).toBeInTheDocument();
    expect(screen.getByText("-2 pts")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Expand Explanations"));
    expect(screen.getByText("Passed 9 of 10 ATS pillars.")).toBeInTheDocument();
    expect(screen.getByText("Add LinkedIn URL.")).toBeInTheDocument();
  });

  it("FrameworksFeedbackCard renders 4-tier skill verification and structured recommendations", () => {
    render(
      <FrameworksFeedbackCard
        improvedSummary="Full-Stack Developer experienced with React and Node.js."
        detectedSkillsDetailed={[
          { name: "React", verificationStatus: "Work Experience Proven", locations: ["Work Experience"], evidence: "Built UI in React" },
          { name: "Docker", verificationStatus: "Explicitly Listed", locations: ["Skills Section"], evidence: "Listed in Skills" },
        ]}
        improvementSuggestions={[
          {
            section: "Projects",
            problem: "Missing architecture details",
            whyItMatters: "Shows technical depth",
            recommendation: "Describe APIs and database schema",
          },
        ]}
      />
    );

    expect(screen.getByText("Work Proven")).toBeInTheDocument();
    expect(screen.getByText("Project Proven")).toBeInTheDocument();
    expect(screen.getAllByText("Explicitly Listed").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Inferred")).toBeInTheDocument();
    expect(screen.getByText("Missing architecture details")).toBeInTheDocument();
    expect(screen.getByText(/Describe APIs and database schema/)).toBeInTheDocument();
  });
});
