/**
 * Minimal LLM provider layer.
 *
 * Default provider is Google Gemini (generous free tier). Set:
 *   GEMINI_API_KEY   – required
 *   GEMINI_MODEL     – optional, defaults to gemini-2.5-flash
 *
 * Optional OpenAI-compatible fallback (OpenAI, Groq, Mistral, etc.):
 *   OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL
 */

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";

export class LlmError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

interface JsonCallOptions {
  system: string;
  user: string;
  /** JSON schema hint embedded in the prompt (Gemini JSON mode is schema-free here) */
  temperature?: number;
  maxOutputTokens?: number;
}

async function callGeminiJson({
  system,
  user,
  temperature = 0.8,
  maxOutputTokens = 8192,
}: JsonCallOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new LlmError(
      "GEMINI_API_KEY is not set. Add it to .env.local (get a free key at https://aistudio.google.com/apikey).",
      500
    );
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const maxAttempts = 4;
  let lastError: LlmError = new LlmError("Gemini request failed.", 502);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      // 1.5s, 3s, 6s backoff with jitter
      const delay = 1500 * 2 ** (attempt - 1) + Math.random() * 500;
      await new Promise((r) => setTimeout(r, delay));
    }

    const res = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: {
          temperature,
          maxOutputTokens,
          responseMimeType: "application/json",
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? "")
          .join("");
      if (!text) {
        lastError = new LlmError("Gemini returned an empty response.", 502);
        continue; // retry empty responses too
      }
      return text;
    }

    const body = await res.text();
    if (res.status === 429 || res.status === 503) {
      // Transient: rate limit or model overloaded — retry with backoff.
      lastError = new LlmError(
        res.status === 429
          ? "Rate limited by the Gemini free tier. Wait a minute and try again."
          : "The model is overloaded right now. Try again in a minute.",
        res.status === 429 ? 429 : 503
      );
      continue;
    }
    // Non-transient error — fail immediately.
    throw new LlmError(`Gemini error ${res.status}: ${body.slice(0, 300)}`, 502);
  }

  throw lastError;
}

async function callOpenAiCompatJson({
  system,
  user,
  temperature = 0.8,
  maxOutputTokens = 8192,
}: JsonCallOptions): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new LlmError("OPENAI_API_KEY is not set.", 500);
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxOutputTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new LlmError(`LLM error ${res.status}: ${body.slice(0, 300)}`, 502);
  }
  const data = await res.json();
  const text: string | undefined = data?.choices?.[0]?.message?.content;
  if (!text) throw new LlmError("LLM returned an empty response.", 502);
  return text;
}

/**
 * Call the configured LLM and parse a JSON object out of the response.
 */
export async function llmJson<T>(opts: JsonCallOptions): Promise<T> {
  const provider = (process.env.LLM_PROVIDER || "gemini").toLowerCase();
  const raw =
    provider === "openai"
      ? await callOpenAiCompatJson(opts)
      : await callGeminiJson(opts);

  // Strip accidental code fences, then parse.
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to salvage the first JSON object in the string.
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new LlmError("Failed to parse model output as JSON.", 502);
  }
}
