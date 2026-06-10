import { NextRequest, NextResponse } from "next/server";
import { llmJson, LlmError } from "@/lib/llm";
import { simulatePrompts } from "@/lib/prompts";
import type { BranchSimulation } from "@/lib/types";
import { HORIZONS } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { decision, summary, option, allOptions, qa } = await req.json();
    if (typeof option !== "string" || !Array.isArray(allOptions)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const result = await llmJson<BranchSimulation>({
      ...simulatePrompts(
        String(decision ?? ""),
        String(summary ?? ""),
        option,
        allOptions.map(String),
        Array.isArray(qa) ? qa : []
      ),
      temperature: 0.85,
    });

    if (!Array.isArray(result.snapshots) || result.snapshots.length === 0) {
      return NextResponse.json(
        { error: "Simulation came back malformed. Try again." },
        { status: 502 }
      );
    }
    // Keep snapshots in canonical horizon order.
    result.snapshots.sort(
      (a, b) => HORIZONS.indexOf(a.horizon) - HORIZONS.indexOf(b.horizon)
    );
    result.option = option;

    return NextResponse.json(result);
  } catch (err) {
    const status = err instanceof LlmError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unexpected error.";
    return NextResponse.json({ error: message }, { status });
  }
}
