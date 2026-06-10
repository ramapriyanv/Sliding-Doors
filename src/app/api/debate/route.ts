import { NextRequest, NextResponse } from "next/server";
import { llmJson, LlmError } from "@/lib/llm";
import { debatePrompts } from "@/lib/prompts";
import type { BranchSimulation, DebateResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { summary, simulations } = (await req.json()) as {
      summary: string;
      simulations: BranchSimulation[];
    };
    if (!Array.isArray(simulations) || simulations.length < 2) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const condensed = simulations.map((s) => ({
      option: s.option,
      fiveYearNarrative:
        s.snapshots[s.snapshots.length - 1]?.narrative ?? "",
      biggestRisk: s.biggestRisk,
      biggestUpside: s.biggestUpside,
    }));

    const result = await llmJson<DebateResponse>({
      ...debatePrompts(String(summary ?? ""), condensed),
      temperature: 0.9,
    });

    if (!Array.isArray(result.turns)) {
      return NextResponse.json(
        { error: "Debate came back malformed. Try again." },
        { status: 502 }
      );
    }
    return NextResponse.json(result);
  } catch (err) {
    const status = err instanceof LlmError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unexpected error.";
    return NextResponse.json({ error: message }, { status });
  }
}
