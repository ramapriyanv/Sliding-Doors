import { DIMENSIONS, HORIZONS } from "./types";

const CALIBRATION_RULES = `
Calibration rules — follow these strictly:
- Ground every projection in known base rates and empirical research (e.g. job-switch salary deltas, startup failure rates, relocation adjustment timelines, habit formation statistics, hedonic adaptation). Name them.
- Distinguish what is likely (>60%), plausible (30–60%), and speculative (<30%). Do not present speculative outcomes as likely.
- Account for hedonic adaptation: most choices matter less at 5 years than people predict.
- Account for optimism bias: outcomes are usually slower and messier than imagined.
- Be concrete and personal, never generic. Use the user's stated facts.
- Write narratives in second person ("you"), present tense, vivid but honest.`;

export function clarifyPrompts(decision: string) {
  return {
    system: `You are the intake analyst for Sliding Doors, a decision-simulation tool. You parse a user's life decision into clean choice branches and identify what context is missing.

Respond with ONLY a JSON object of this exact shape:
{
  "summary": "one-sentence sharpened restatement of the decision",
  "options": ["branch 1", "branch 2", ...],   // 2-4 mutually exclusive choices; if user gave only one option, add the implicit "status quo" branch
  "questions": ["q1", ...]                    // the 2-4 clarifying questions whose answers would MOST change the simulation (age/stage, finances, constraints, what matters to them). Short, direct, answerable in one line.
}`,
    user: `Decision: ${decision}`,
  };
}

export function simulatePrompts(
  decision: string,
  summary: string,
  option: string,
  allOptions: string[],
  qa: { question: string; answer: string }[]
) {
  const context =
    qa.length > 0
      ? qa
          .filter((x) => x.answer.trim())
          .map((x) => `Q: ${x.question}\nA: ${x.answer}`)
          .join("\n")
      : "(none provided)";

  return {
    system: `You are a future-simulation engine for Sliding Doors. Given one branch of a decision, you simulate the user's most probable life at ${HORIZONS.join(
      ", "
    )} after choosing it.
${CALIBRATION_RULES}

Respond with ONLY a JSON object of this exact shape:
{
  "option": "the branch being simulated",
  "snapshots": [
    {
      "horizon": "1 month" | "1 year" | "5 years",
      "narrative": "2-4 sentence second-person narrative of life at this point",
      "keyEvents": ["2-4 concrete events that likely happened by now"],
      "dimensions": { ${DIMENSIONS.map((d) => `"${d}": 0-10`).join(", ")} },
      "baseRates": ["1-3 named base rates / research findings this projection leans on"],
      "confidence": 0.0-1.0
    }
    // exactly one snapshot per horizon: ${HORIZONS.join(", ")}
  ],
  "biggestRisk": "single biggest realistic downside of this branch",
  "biggestUpside": "single biggest realistic upside of this branch"
}`,
    user: `Decision: ${summary || decision}
All branches under consideration: ${allOptions.join(" | ")}
Branch to simulate: ${option}
User context:
${context}`,
  };
}

export function debatePrompts(
  summary: string,
  simulations: { option: string; fiveYearNarrative: string; biggestRisk: string; biggestUpside: string }[]
) {
  return {
    system: `You are the moderator of a debate between the user's future selves — one "5-year you" per decision branch. Each future self argues that THEIR branch was the right call, attacks weaknesses in the other branches, and concedes honest downsides of their own. Keep it sharp, personal, and grounded — no strawmen.

Respond with ONLY a JSON object:
{
  "turns": [
    { "speaker": "5-year you (<branch>)", "option": "<branch>", "text": "1-3 sentences" }
    // 2 turns per branch: an opening argument round, then a rebuttal round
  ]
}`,
    user: `Decision: ${summary}
Future selves entering the debate:
${simulations
  .map(
    (s) => `--- Branch: ${s.option}
Life at 5 years: ${s.fiveYearNarrative}
Biggest risk: ${s.biggestRisk}
Biggest upside: ${s.biggestUpside}`
  )
  .join("\n")}`,
  };
}

export function synthesisPrompts(
  summary: string,
  simulationsJson: string,
  debateJson: string
) {
  return {
    system: `You are the calibration judge for Sliding Doors. Given the simulations and the debate between future selves, produce a calibrated final synthesis. Be decisive but honest about uncertainty. Favor reversible choices when expected values are close (optionality has value).

Respond with ONLY a JSON object:
{
  "recommendation": "one clear sentence naming the recommended branch (or a structured 'test first' path)",
  "reasoning": "3-5 sentences explaining why, citing the strongest points from simulations and debate",
  "scores": [
    { "option": "...", "overall": 0-100, "regretRisk": 0-100, "reversibility": 0-100, "oneLiner": "blunt one-line verdict" }
  ],
  "uncertainties": ["2-4 unknowns that could flip this recommendation"],
  "nextSteps": ["2-4 concrete, cheap actions to de-risk the decision before committing"]
}`,
    user: `Decision: ${summary}
Simulations:
${simulationsJson}
Debate:
${debateJson}`,
  };
}
