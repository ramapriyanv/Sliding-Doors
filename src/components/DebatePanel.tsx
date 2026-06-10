"use client";

import type { DebateTurn } from "@/lib/types";
import { branchStyle } from "./branchStyles";

export default function DebatePanel({
  turns,
  options,
}: {
  turns: DebateTurn[];
  options: string[];
}) {
  return (
    <div className="flex flex-col gap-3">
      {turns.map((turn, i) => {
        const idx = Math.max(0, options.indexOf(turn.option));
        const style = branchStyle(idx);
        const alignRight = idx % 2 === 1;
        return (
          <div
            key={i}
            className={`fade-up max-w-[85%] ${alignRight ? "self-end" : "self-start"}`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <p
              className={`text-[11px] mb-1 ${style.text} ${alignRight ? "text-right" : ""}`}
            >
              {turn.speaker}
            </p>
            <div
              className={`rounded-2xl border ${style.border} ${style.bgSoft} px-4 py-3 text-sm leading-relaxed text-white/85`}
            >
              {turn.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}
