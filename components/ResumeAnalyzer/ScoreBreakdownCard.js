"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, CheckCircle2, AlertCircle, BarChart3, Lightbulb, MinusCircle } from "lucide-react";

const CATEGORY_META = {
  structureAndAts: { label: "Structure & ATS", weight: 20 },
  workExperience: { label: "Experience (STAR/CAR)", weight: 25 },
  technicalSkills: { label: "Technical Skills", weight: 15 },
  projects: { label: "Projects & Portfolio", weight: 15 },
  achievements: { label: "Measurable Impact", weight: 10 },
  education: { label: "Education & Credentials", weight: 5 },
  grammarAndReadability: { label: "Grammar & Tone", weight: 10 },
};

export default function ScoreBreakdownCard({ scoreBreakdown = {} }) {
  const [expandedCats, setExpandedCats] = useState({});
  const [allExpanded, setAllExpanded] = useState(false);

  const categories = Object.keys(CATEGORY_META);

  const toggleCategory = (key) => {
    setExpandedCats((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleAll = () => {
    const nextState = !allExpanded;
    setAllExpanded(nextState);
    const updated = {};
    categories.forEach((k) => {
      updated[k] = nextState;
    });
    setExpandedCats(updated);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Deterministic Score Breakdown (100 pts)
            </h3>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
          >
            {allExpanded ? "Collapse All" : "Expand Explanations"}
          </button>
        </div>

        <p className="text-[11px] text-slate-500 mb-3">
          Exact points earned, detected resume evidence, point deductions, and recommendations to reach 100/100.
        </p>

        <div className="space-y-2">
          {categories.map((key) => {
            const meta = CATEGORY_META[key];
            const catData = scoreBreakdown[key] || {
              score: 0,
              maxScore: meta.weight,
              evidence: [],
              deductions: [],
              missingEvidence: [],
              recommendations: [],
            };

            const score = typeof catData.score === "number" ? catData.score : 0;
            const maxScore = catData.maxScore || meta.weight;
            const pointsDeducted = typeof catData.pointsDeducted === "number"
              ? catData.pointsDeducted
              : Math.max(0, maxScore - score);
            const percentage = Math.min(100, Math.round((score / maxScore) * 100));
            const isExpanded = Boolean(expandedCats[key]);

            const getBarColor = (pct) => {
              if (pct >= 80) return "bg-emerald-500";
              if (pct >= 60) return "bg-indigo-600";
              if (pct >= 40) return "bg-amber-500";
              return "bg-rose-500";
            };

            const missingEvidenceItems = (catData.missingEvidence && catData.missingEvidence.length > 0)
              ? catData.missingEvidence
              : catData.deductions || [];

            const recommendationItems = (catData.recommendations && catData.recommendations.length > 0)
              ? catData.recommendations
              : [];

            return (
              <div
                key={key}
                className="border border-slate-100 rounded-xl p-2.5 bg-slate-50/40 hover:bg-slate-50 transition"
              >
                <div
                  className="flex items-center justify-between cursor-pointer select-none"
                  onClick={() => toggleCategory(key)}
                >
                  <div className="flex-1 pr-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-800">
                          {meta.label}
                        </span>
                        {pointsDeducted > 0 ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            -{pointsDeducted} pts
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Full Score
                          </span>
                        )}
                      </div>

                      <span className="font-bold text-slate-800">
                        {score} <span className="text-slate-400 font-normal">/ {maxScore}</span>
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                          percentage
                        )}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Toggle details"
                    className="p-1 rounded text-slate-400 hover:text-slate-600 transition"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Expanded Details: Evidence, Deductions, and Recommendations */}
                {isExpanded && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[11px] space-y-2.5">
                    {/* 1. Evidence Found */}
                    {Array.isArray(catData.evidence) && catData.evidence.length > 0 && (
                      <div className="space-y-1">
                        <span className="font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Evidence Found in Resume:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-700 pl-1">
                          {catData.evidence.map((item, idx) => (
                            <li key={idx} className="leading-snug">{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 2. Missing Evidence & Deductions */}
                    {missingEvidenceItems.length > 0 && pointsDeducted > 0 && (
                      <div className="space-y-1">
                        <span className="font-bold text-rose-700 flex items-center gap-1">
                          <MinusCircle className="w-3.5 h-3.5" />
                          Missing Evidence (-{pointsDeducted} pts deducted):
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-rose-900/90 pl-1">
                          {missingEvidenceItems.map((item, idx) => (
                            <li key={idx} className="leading-snug">{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 3. Specific Recommendations to Improve Score */}
                    {recommendationItems.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <span className="font-bold text-indigo-700 flex items-center gap-1">
                          <Lightbulb className="w-3.5 h-3.5" />
                          How to Improve This Category Score:
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-indigo-950 pl-1 font-medium">
                          {recommendationItems.map((item, idx) => (
                            <li key={idx} className="leading-snug">{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
