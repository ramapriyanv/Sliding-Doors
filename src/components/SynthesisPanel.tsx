"use client";

import type { Synthesis } from "@/lib/types";
import { branchStyle } from "./branchStyles";

function Meter({
  label,
  value,
  barClass,
  invert = false,
}: {
  label: string;
  value: number;
  barClass: string;
  invert?: boolean;
}) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="flex items-center gap-2">
      <p className="w-24 shrink-0 text-[11px] text-white/45">{label}</p>
      <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${invert ? "bg-red-400/80" : barClass}`}
          style={{ width: `${v}%` }}
        />
      </div>
      <p className="w-8 text-right text-[11px] text-white/55">{v}</p>
    </div>
  );
}

export default function SynthesisPanel({
  synthesis,
  options,
}: {
  synthesis: Synthesis;
  options: string[];
}) {
  return (
    <div className="fade-up flex flex-col gap-6">
      <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-6">
        <p className="text-xs uppercase tracking-widest text-white/40 mb-2">
          Verdict
        </p>
        <p className="text-lg font-semibold text-white">
          {synthesis.recommendation}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-white/70">
          {synthesis.reasoning}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {synthesis.scores.map((s) => {
          const idx = Math.max(0, options.indexOf(s.option));
          const style = branchStyle(idx);
          return (
            <div
              key={s.option}
              className={`rounded-2xl border ${style.border} bg-white/[0.02] p-5`}
            >
              <h4 className={`font-semibold text-sm ${style.text}`}>
                {s.option}
              </h4>
              <p className="mt-1 text-xs italic text-white/50">{s.oneLiner}</p>
              <div className="mt-4 flex flex-col gap-2">
                <Meter label="overall" value={s.overall} barClass={style.bg} />
                <Meter
                  label="regret risk"
                  value={s.regretRisk}
                  barClass={style.bg}
                  invert
                />
                <Meter
                  label="reversibility"
                  value={s.reversibility}
                  barClass={style.bg}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 p-5">
          <p className="text-xs uppercase tracking-widest text-white/40 mb-3">
            Could flip this verdict
          </p>
          <ul className="space-y-2">
            {synthesis.uncertainties.map((u, i) => (
              <li key={i} className="text-sm text-white/70">
                ? {u}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-white/10 p-5">
          <p className="text-xs uppercase tracking-widest text-white/40 mb-3">
            De-risk before deciding
          </p>
          <ul className="space-y-2">
            {synthesis.nextSteps.map((s, i) => (
              <li key={i} className="text-sm text-white/70">
                → {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
