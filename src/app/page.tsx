"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  BranchSimulation,
  ClarifyResponse,
  DebateTurn,
  Synthesis,
} from "@/lib/types";
import BranchCard from "@/components/BranchCard";
import DebatePanel from "@/components/DebatePanel";
import SynthesisPanel from "@/components/SynthesisPanel";
import { branchStyle } from "@/components/branchStyles";

type Step = "input" | "clarify" | "simulating" | "results";

const STORAGE_KEY = "sliding-doors-session";

const EXAMPLES = [
  "Should I quit my stable job to join an early-stage startup?",
  "Should I move to a new city or stay near family?",
  "Should I do a master's degree or keep working and self-study?",
];

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

export default function Home() {
  const [step, setStep] = useState<Step>("input");
  const [decision, setDecision] = useState("");
  const [clarify, setClarify] = useState<ClarifyResponse | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [simulations, setSimulations] = useState<BranchSimulation[]>([]);
  const [debate, setDebate] = useState<DebateTurn[]>([]);
  const [synthesis, setSynthesis] = useState<Synthesis | null>(null);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");

  // Restore last session
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.synthesis && s.simulations?.length) {
        setDecision(s.decision ?? "");
        setClarify(s.clarify ?? null);
        setSimulations(s.simulations);
        setDebate(s.debate ?? []);
        setSynthesis(s.synthesis);
        setStep("results");
      }
    } catch {
      /* corrupted session — ignore */
    }
  }, []);

  const persist = useCallback(
    (sims: BranchSimulation[], deb: DebateTurn[], syn: Synthesis) => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            decision,
            clarify,
            simulations: sims,
            debate: deb,
            synthesis: syn,
          })
        );
      } catch {
        /* storage full — ignore */
      }
    },
    [decision, clarify]
  );

  const handleClarify = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await postJson<ClarifyResponse>("/api/clarify", {
        decision,
      });
      setClarify(result);
      setAnswers(new Array(result.questions.length).fill(""));
      setStep("clarify");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleSimulate = async () => {
    if (!clarify) return;
    setStep("simulating");
    setError("");
    setSimulations([]);
    setDebate([]);
    setSynthesis(null);

    const qa = clarify.questions.map((q, i) => ({
      question: q,
      answer: answers[i] ?? "",
    }));

    try {
      setPhase("Simulating your futures…");
      const sims = await Promise.all(
        clarify.options.map((option) =>
          postJson<BranchSimulation>("/api/simulate", {
            decision,
            summary: clarify.summary,
            option,
            allOptions: clarify.options,
            qa,
          })
        )
      );
      setSimulations(sims);

      setPhase("Your future selves are debating…");
      const deb = await postJson<{ turns: DebateTurn[] }>("/api/debate", {
        summary: clarify.summary,
        simulations: sims,
      });
      setDebate(deb.turns);

      setPhase("Calibrating the verdict…");
      const syn = await postJson<Synthesis>("/api/synthesize", {
        summary: clarify.summary,
        simulations: sims,
        debate: deb.turns,
      });
      setSynthesis(syn);
      persist(sims, deb.turns, syn);
      setStep("results");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStep("clarify");
    } finally {
      setPhase("");
    }
  };

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStep("input");
    setDecision("");
    setClarify(null);
    setAnswers([]);
    setSimulations([]);
    setDebate([]);
    setSynthesis(null);
    setError("");
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-8">
      {/* Header */}
      <header className="mb-10 text-center">
        <button onClick={reset} className="group cursor-pointer">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="text-white/95">Sliding</span>{" "}
            <span className="bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400 bg-clip-text text-transparent">
              Doors
            </span>
          </h1>
        </button>
        <p className="mt-2 text-sm text-white/50">
          Simulate your decision futures — then let your future selves debate.
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Step: input */}
      {step === "input" && (
        <section className="fade-up mx-auto w-full max-w-2xl">
          <textarea
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            placeholder="Describe the decision you're facing…"
            rows={4}
            maxLength={2000}
            className="w-full resize-none rounded-2xl border border-white/15 bg-white/[0.03] p-5 text-base text-white/90 placeholder:text-white/30 outline-none focus:border-sky-500/50"
          />
          <button
            onClick={handleClarify}
            disabled={loading || decision.trim().length < 10}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 py-3.5 font-semibold text-black transition hover:opacity-90 disabled:opacity-40"
          >
            {loading ? "Reading your decision…" : "Open the doors"}
          </button>
          <div className="mt-8">
            <p className="mb-3 text-xs uppercase tracking-widest text-white/30">
              Try one
            </p>
            <div className="flex flex-col gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setDecision(ex)}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-left text-sm text-white/60 transition hover:border-white/25 hover:text-white/90"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Step: clarify */}
      {step === "clarify" && clarify && (
        <section className="fade-up mx-auto w-full max-w-2xl">
          <p className="text-sm text-white/50">Your decision</p>
          <p className="mt-1 text-lg font-medium text-white/90">
            {clarify.summary}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {clarify.options.map((opt, i) => {
              const style = branchStyle(i);
              return (
                <span
                  key={opt}
                  className={`rounded-full border ${style.border} ${style.bgSoft} px-3 py-1.5 text-xs ${style.text}`}
                >
                  {opt}
                </span>
              );
            })}
          </div>

          {clarify.questions.length > 0 && (
            <div className="mt-8 flex flex-col gap-4">
              <p className="text-xs uppercase tracking-widest text-white/30">
                Optional — better answers, better futures
              </p>
              {clarify.questions.map((q, i) => (
                <div key={i}>
                  <label className="text-sm text-white/70">{q}</label>
                  <input
                    value={answers[i] ?? ""}
                    onChange={(e) => {
                      const next = [...answers];
                      next[i] = e.target.value;
                      setAnswers(next);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm text-white/90 outline-none focus:border-sky-500/50"
                    placeholder="One line is enough"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 flex gap-3">
            <button
              onClick={() => setStep("input")}
              className="rounded-2xl border border-white/15 px-6 py-3 text-sm text-white/60 transition hover:text-white"
            >
              Back
            </button>
            <button
              onClick={handleSimulate}
              className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 py-3 font-semibold text-black transition hover:opacity-90"
            >
              Simulate my futures
            </button>
          </div>
        </section>
      )}

      {/* Step: simulating */}
      {step === "simulating" && (
        <section className="fade-up mx-auto mt-16 flex max-w-md flex-col items-center text-center">
          <div className="flex gap-3">
            {(clarify?.options ?? []).map((_, i) => (
              <span
                key={i}
                className={`pulse-soft h-12 w-7 rounded-md ${branchStyle(i).bg}`}
                style={{ animationDelay: `${i * 250}ms` }}
              />
            ))}
          </div>
          <p className="mt-6 text-sm text-white/60">{phase}</p>
          <p className="mt-2 text-xs text-white/30">
            Walking each timeline at 1 month, 1 year, and 5 years…
          </p>
        </section>
      )}

      {/* Step: results */}
      {step === "results" && clarify && (
        <section className="flex flex-col gap-12">
          <div>
            <p className="text-center text-sm text-white/50">{clarify.summary}</p>
          </div>

          <div>
            <h2 className="mb-4 text-xs uppercase tracking-widest text-white/40">
              The timelines
            </h2>
            <div
              className={`grid gap-4 ${simulations.length > 2 ? "lg:grid-cols-3 sm:grid-cols-2" : "sm:grid-cols-2"}`}
            >
              {simulations.map((sim, i) => (
                <BranchCard key={sim.option} sim={sim} index={i} />
              ))}
            </div>
          </div>

          {debate.length > 0 && (
            <div>
              <h2 className="mb-4 text-xs uppercase tracking-widest text-white/40">
                Your future selves debate
              </h2>
              <div className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.015] p-5">
                <DebatePanel turns={debate} options={clarify.options} />
              </div>
            </div>
          )}

          {synthesis && (
            <div>
              <h2 className="mb-4 text-xs uppercase tracking-widest text-white/40">
                Calibrated verdict
              </h2>
              <SynthesisPanel synthesis={synthesis} options={clarify.options} />
            </div>
          )}

          <button
            onClick={reset}
            className="mx-auto rounded-2xl border border-white/15 px-8 py-3 text-sm text-white/60 transition hover:text-white"
          >
            Simulate another decision
          </button>
        </section>
      )}

      <footer className="mt-16 text-center text-[11px] text-white/25">
        Simulations are calibrated guesses, not prophecy. Big decisions deserve
        human counsel too.
      </footer>
    </main>
  );
}
