export type Horizon = "1 month" | "1 year" | "5 years";

export const HORIZONS: Horizon[] = ["1 month", "1 year", "5 years"];

export const DIMENSIONS = [
  "career",
  "finances",
  "relationships",
  "wellbeing",
  "growth",
] as const;

export type Dimension = (typeof DIMENSIONS)[number];

export interface ClarifyResponse {
  /** Restated, sharpened version of the decision */
  summary: string;
  /** The 2–4 mutually exclusive choice branches extracted from the decision */
  options: string[];
  /** Up to 4 clarifying questions whose answers would most change the simulation */
  questions: string[];
}

export interface FutureSnapshot {
  horizon: Horizon;
  /** Second-person narrative of life at this horizon under this branch */
  narrative: string;
  keyEvents: string[];
  /** 0–10 per life dimension */
  dimensions: Record<Dimension, number>;
  /** Base rates / empirical findings the simulation is grounded in */
  baseRates: string[];
  /** 0–1 self-assessed confidence */
  confidence: number;
}

export interface BranchSimulation {
  option: string;
  snapshots: FutureSnapshot[];
  biggestRisk: string;
  biggestUpside: string;
}

export interface DebateTurn {
  /** Which future self is speaking, e.g. "5-year you (Take the job)" */
  speaker: string;
  /** Branch option this speaker belongs to */
  option: string;
  text: string;
}

export interface DebateResponse {
  turns: DebateTurn[];
}

export interface OptionScore {
  option: string;
  /** 0–100 overall expected-value score */
  overall: number;
  /** 0–100, higher = more likely to regret */
  regretRisk: number;
  /** 0–100, higher = easier to undo */
  reversibility: number;
  oneLiner: string;
}

export interface Synthesis {
  recommendation: string;
  reasoning: string;
  scores: OptionScore[];
  /** Key uncertainties that could flip the recommendation */
  uncertainties: string[];
  /** Concrete things the user could do to de-risk before deciding */
  nextSteps: string[];
}

export interface DecisionState {
  decision: string;
  clarify: ClarifyResponse | null;
  answers: string[];
  simulations: BranchSimulation[];
  debate: DebateTurn[];
  synthesis: Synthesis | null;
}
