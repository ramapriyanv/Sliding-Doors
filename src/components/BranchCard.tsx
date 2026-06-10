"use client";

import type { BranchSimulation } from "@/lib/types";
import { DIMENSIONS } from "@/lib/types";
import { branchStyle } from "./branchStyles";

export default function BranchCard({
  sim,
  index,
}: {
  sim: BranchSimulation;
  index: number;
}) {
  const style = branchStyle(index);

  return (
    <div
      className={`fade-up rounded-2xl border ${style.border} bg-white/[0.02] p-5 flex flex-col gap-4`}
    >
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${style.bg}`} />
        <h3 className={`font-semibold ${style.text}`}>{sim.option}</h3>
      </div>

      <div className="flex flex-col gap-4">
        {sim.snapshots.map((snap) => (
          <div
            key={snap.horizon}
            className="relative pl-5 border-l border-white/10"
          >
            <span
              className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ${style.bg}`}
            />
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs uppercase tracking-widest text-white/40">
                {snap.horizon}
              </p>
              <p className="text-[11px] text-white/30">
                confidence {(snap.confidence * 100).toFixed(0)}%
              </p>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-white/85">
              {snap.narrative}
            </p>
            {snap.keyEvents?.length > 0 && (
              <ul className="mt-2 space-y-0.5">
                {snap.keyEvents.map((e, i) => (
                  <li key={i} className="text-xs text-white/50">
                    • {e}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 grid grid-cols-5 gap-2">
              {DIMENSIONS.map((d) => (
                <div key={d} className="flex flex-col gap-1">
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${style.bg}`}
                      style={{
                        width: `${Math.min(10, Math.max(0, snap.dimensions?.[d] ?? 0)) * 10}%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-white/35 truncate">{d}</p>
                </div>
              ))}
            </div>
            {snap.baseRates?.length > 0 && (
              <p className="mt-2 text-[11px] italic text-white/35">
                grounded in: {snap.baseRates.join("; ")}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-2 text-xs">
        <p className="text-red-300/80">
          <span className="font-semibold">Risk:</span> {sim.biggestRisk}
        </p>
        <p className="text-emerald-300/80">
          <span className="font-semibold">Upside:</span> {sim.biggestUpside}
        </p>
      </div>
    </div>
  );
}
