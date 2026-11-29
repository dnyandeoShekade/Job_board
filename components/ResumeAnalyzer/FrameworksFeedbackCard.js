"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileText,
  Zap,
  Tag,
  Briefcase,
  Layers,
  Code2,
  Lightbulb,
} from "lucide-react";

export default function FrameworksFeedbackCard({
  improvedSummary = "",
  strengths = [],
  weaknesses = [],
  improvementSuggestions = [],
  additionalQuestions = [],
  technicalSkills = [],
  softSkills = [],
  detectedSkillsDetailed = [],
  explicitSkills = [],
  contextualSkills = [],
}) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [skillFilter, setSkillFilter] = useState("all"); // "all" | "explicit" | "contextual"

  const handleCopySummary = () => {
    if (!improvedSummary) return;
    navigator.clipboard.writeText(improvedSummary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  // Build unified detailed skills if detectedSkillsDetailed is supplied
  const detailedList = Array.isArray(detectedSkillsDetailed) && detectedSkillsDetailed.length > 0
    ? detectedSkillsDetailed
    : (Array.isArray(technicalSkills) ? technicalSkills : []).map((sk) => {
        const name = typeof sk === "string" ? sk : sk.name || "";
        return {
          name,
          locations: ["Skills & Experience"],
          primarySection: "Skills",
          type: "Explicit",
          evidence: `Recognized technical competency: ${name}`,
        };
      });

  const filteredSkills = detailedList.filter((sk) => {
    if (skillFilter === "explicit") return sk.type.toLowerCase().includes("explicit");
    if (skillFilter === "contextual") return sk.type.toLowerCase().includes("contextual");
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Recommended Professional Summary */}
      {improvedSummary && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Recommended Professional Summary
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl p-4">
            {improvedSummary}
          </p>
        </div>
      )}

      {/* Skills Matrix with Section Verification */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Skills Detection & Verification
              </h3>
              <p className="text-xs text-slate-500">
                Identifies where each competency appears (Skills list vs Work Experience/Projects) and distinguishes explicit from contextual skills.
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSkillFilter("all")}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                skillFilter === "all" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All ({detailedList.length})
            </button>
            <button
              type="button"
              onClick={() => setSkillFilter("explicit")}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                skillFilter === "explicit" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Explicitly Listed
            </button>
            <button
              type="button"
              onClick={() => setSkillFilter("contextual")}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                skillFilter === "contextual" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Project-Proven
            </button>
          </div>
        </div>

        {/* Detailed Skills Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1">
          {filteredSkills.map((sk, idx) => {
            const isExplicit = sk.type.toLowerCase().includes("explicit");
            const isContextual = sk.type.toLowerCase().includes("contextual");

            return (
              <div
                key={idx}
                className="border border-slate-200/80 rounded-xl p-3 bg-slate-50/50 hover:bg-slate-50 transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    {sk.name}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                      isExplicit
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {isExplicit ? "Explicitly Listed" : "Contextual"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-500 font-medium">
                  <Tag className="w-3 h-3 text-slate-400" />
                  <span>Found in:</span>
                  {(sk.locations || [sk.primarySection || "Resume"]).map((loc, lIdx) => (
                    <span
                      key={lIdx}
                      className="px-1.5 py-0.2 rounded bg-white border border-slate-200 text-slate-700 font-semibold text-[9px]"
                    >
                      {loc}
                    </span>
                  ))}
                </div>

                {sk.evidence && (
                  <p className="text-[10px] text-slate-600 italic line-clamp-2 border-t border-slate-200/50 pt-1">
                    &ldquo;{sk.evidence}&rdquo;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Strengths & Actionable Improvements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Key Strengths & Evidence
            </h3>
          </div>

          {strengths.length > 0 ? (
            <ul className="space-y-2.5">
              {strengths.map((str, idx) => {
                const text = typeof str === "string" ? str : str.observation || str.claim || str.evidence || JSON.stringify(str);
                return (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{text}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">Baseline resume standards met.</p>
          )}
        </div>

        {/* Actionable Recommendations (Diversified, non-repetitive) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Specific Actionable Recommendations
              </h3>
              <p className="text-[11px] text-slate-500">
                Distinct recommendations addressing each identified gap without generic repetition.
              </p>
            </div>
          </div>

          {(improvementSuggestions.length > 0 || weaknesses.length > 0) ? (
            <div className="space-y-2.5">
              {(improvementSuggestions.length > 0 ? improvementSuggestions : weaknesses).map((sug, idx) => {
                const text = typeof sug === "string" ? sug : sug.suggestedRewrittenVersion || sug.identifiedProblem || JSON.stringify(sug);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60 text-xs text-amber-950 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-amber-200/80 text-amber-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed font-medium">{text}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No major weaknesses identified.</p>
          )}
        </div>
      </div>

      {/* Additional Questions for Candidate */}
      {additionalQuestions.length > 0 && (
        <div className="bg-indigo-50/50 rounded-2xl border border-indigo-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Clarifying Questions to Elevate Your Bullets
            </h3>
          </div>
          <p className="text-xs text-slate-600 mb-4">
            Our engine does not invent statistics. Answer these questions to provide exact metrics for your STAR bullet points:
          </p>

          <div className="space-y-3">
            {additionalQuestions.map((q, idx) => (
              <div key={idx} className="bg-white border border-indigo-200/70 rounded-xl p-3 text-xs space-y-1">
                {q.context && (
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                    Context: {q.context}
                  </span>
                )}
                <p className="font-medium text-slate-800">{q.question}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
