import { NextRequest, NextResponse } from "next/server";
import { llmJson, LlmError } from "@/lib/llm";
import { clarifyPrompts } from "@/lib/prompts";
import type { ClarifyResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { decision } = await req.json();
    if (typeof decision !== "string" || decision.trim().length < 10) {
      return NextResponse.json(
        { error: "Please describe your decision in at least a sentence." },
        { status: 400 }
      );
    }
    if (decision.length > 2000) {
      return NextResponse.json(
        { error: "Decision text is too long (max 2000 characters)." },
        { status: 400 }
      );
    }

    const result = await llmJson<ClarifyResponse>({
      ...clarifyPrompts(decision.trim()),
      temperature: 0.5,
    });

    // Basic shape validation
    if (!Array.isArray(result.options) || result.options.length < 2) {
      return NextResponse.json(
        { error: "Could not extract at least two choices from that decision. Try rephrasing." },
        { status: 422 }
      );
    }
    result.options = result.options.slice(0, 4);
    result.questions = (result.questions ?? []).slice(0, 4);

    return NextResponse.json(result);
  } catch (err) {
    const status = err instanceof LlmError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unexpected error.";
    return NextResponse.json({ error: message }, { status });
  }
}
