"use client";

import React, { useState } from "react";
import { ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, Lock, Info, ChevronDown, ChevronUp } from "lucide-react";

export default function SecurityAuditCard({ securityAudit = {} }) {
  const [showDetails, setShowDetails] = useState(false);

  const injectionDetected = Boolean(securityAudit.injectionDetected);
  const detectedPatterns = securityAudit.detectedPatterns || [];

  return (
    <div
      className={`rounded-2xl border p-4.5 shadow-xs transition-all ${
        injectionDetected
          ? "bg-amber-50/70 border-amber-200/90 text-amber-950"
          : "bg-slate-50/70 border-slate-200/80 text-slate-900"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              injectionDetected
                ? "bg-amber-500 text-white shadow-xs"
                : "bg-emerald-600 text-white shadow-xs"
            }`}
          >
            {injectionDetected ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Prompt Security & Integrity Shield
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  injectionDetected
                    ? "bg-amber-100 text-amber-800 border-amber-300"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {securityAudit.status || (injectionDetected ? "Prompt Injection Detected & Ignored" : "Clean - Safe")}
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-0.5 leading-snug">
              {securityAudit.securityMessage ||
                "Resume content is strictly isolated as untrusted passive data. Scoring is computed exclusively from factual evidence."}
            </p>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto text-[11px] font-semibold text-slate-600">
          <div className="flex items-center gap-1 text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Untrusted Content Isolated</span>
          </div>

          <div className="flex items-center gap-1 text-emerald-700">
            <Lock className="w-3.5 h-3.5" />
            <span>Evidence-Only Scoring</span>
          </div>

          {detectedPatterns.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className="text-amber-800 hover:text-amber-950 font-bold underline cursor-pointer inline-flex items-center gap-0.5"
            >
              <span>{showDetails ? "Hide Threat Details" : `Inspect Threat (${detectedPatterns.length})`}</span>
              {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {/* Threat Inspection Details if Injection was Attempted */}
      {showDetails && detectedPatterns.length > 0 && (
        <div className="mt-3 pt-3 border-t border-amber-200/80 text-xs space-y-2">
          <span className="font-bold text-amber-900 block">
            Adversarial Injection Instructions Detected in Document:
          </span>
          <div className="space-y-1.5">
            {detectedPatterns.map((threat, idx) => (
              <div
                key={idx}
                className="bg-white/80 border border-amber-200 rounded-lg p-2 text-[11px] space-y-0.5"
              >
                <div className="font-semibold text-rose-800">
                  {threat.description}
                </div>
                {threat.matchedSnippet && (
                  <div className="font-mono text-[10px] text-slate-600 bg-slate-100 p-1 rounded">
                    Matched text: &ldquo;{threat.matchedSnippet}&rdquo;
                  </div>
                )}
                <div className="text-emerald-700 font-medium text-[10px]">
                  Action taken: Instruction quarantined and ignored. Scoring was strictly calculated using factual resume experience.
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
