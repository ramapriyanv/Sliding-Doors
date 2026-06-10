import { NextRequest, NextResponse } from "next/server";
import { llmJson, LlmError } from "@/lib/llm";
import { synthesisPrompts } from "@/lib/prompts";
import type { BranchSimulation, DebateTurn, Synthesis } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { summary, simulations, debate } = (await req.json()) as {
      summary: string;
      simulations: BranchSimulation[];
      debate: DebateTurn[];
    };
    if (!Array.isArray(simulations) || simulations.length < 2) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const result = await llmJson<Synthesis>({
      ...synthesisPrompts(
        String(summary ?? ""),
        JSON.stringify(simulations),
        JSON.stringify(debate ?? [])
      ),
      temperature: 0.4,
    });

    if (!Array.isArray(result.scores)) {
      return NextResponse.json(
        { error: "Synthesis came back malformed. Try again." },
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
