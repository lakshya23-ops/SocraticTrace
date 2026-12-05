# SocraticTrace — The AI Learning Companion (Teach, Don't Tell)

An AI-powered Socratic learning companion grounded in the **Binary Search Concept Card** (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`). Instead of revealing answers immediately, the tutor evaluates learner reasoning, detects misconceptions, asks at most one neutral clarifying question, delivers up to two progressive hints within a three-turn run, and concludes with an evidence-based understanding summary and personalised next-step recommendation.

## Project Description (<= 150 words)

SocraticTrace is a Socratic AI tutor built for the "Teach, Don't Tell" Binary Search challenge. Using Gemini (`gemini-4-hydrogen`) behind a secure Express backend with structured JSON output, the application evaluates each learner explanation against the Concept Card's exact trace criteria (`low = 0, high = 8`, `mid = 4, 6, 5`, final index `5`, `3` elements inspected). Rather than relying solely on prompt instructions, a deterministic server-side state machine enforces the 3-turn limit, 2-hint progression, 1-clarification rule, off-topic/prompt-injection redirects, and immediate `Show Solution` handling. At the end of every run, learners receive an evidence-based understanding label (`Demonstrated Understanding`, `Developing`, or `Getting Started`), a worked trace when needed, one tailored next step, and a `Start New Run` reset control. An interactive array tracer and Web Worker code lab extend exploration safely.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js + Express (`server.ts`) with server-side session state (`Map<string, RunState>`)
- **AI Integration**: `@google/genai` (`gemini-4-hydrogen`) with structured `responseSchema` JSON outputs
- **Testing**: Built-in `node:test` + `tsx` unit test suite (`src/core/tutorStateMachine.test.ts`)

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (keep `GEMINI_API_KEY` strictly on the server):
   ```bash
   export GEMINI_API_KEY="your-gemini-api-key"
   ```
3. Run automated unit tests:
   ```bash
   npm test
   ```
4. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## AI Architecture & Prompt Design

- **Server-Side Proxy**: All Gemini API calls execute inside `src/server/geminiTutor.ts` (`POST /api/runs/:runId/turn`). No API keys or SDK calls exist in browser code.
- **Concept Grounding**: `CONCEPT_CARD_GROUND_TRUTH` supplies the exact algorithm steps, practice array, target, and expected iterations (`mid = 4, 6, 5`) as the sole source of truth.
- **Structured Output (`responseSchema`)**: Gemini returns a strict JSON object containing `classification` (`CORRECT | PARTIAL | INCORRECT | NEEDS_CLARIFICATION | OFF_TOPIC | PROMPT_INJECTION`), `misconception`, `tutorMessage`, `evidenceSummary`, and `nextStepRecommendation`.
- **Application-Enforced State Machine**: `src/core/tutorStateMachine.ts` validates transitions independently of the LLM output:
  - Enforces max **3 turns** per run (including empty, off-topic, and injection attempts).
  - Enforces max **2 progressive hints** (and max **1 hint** if a neutral clarifying question was used in Turn 1).
  - Enforces max **1 neutral clarifying question** (Turn 1 only, does not lower the final understanding label).
  - Supports explicit **Show Solution** button or plain-language requests while rejecting prompt-injection overrides.
  - Reveals the worked reference solution automatically after an unsuccessful Turn 3.
- **Provider Failure Handling**: Exponential backoff retry (2 attempts) with a clearly labeled deterministic fallback (`evaluateWithFallback`) activated only when the AI provider is unavailable or unconfigured.

## Security & Privacy

- API keys stay exclusively in `process.env.GEMINI_API_KEY` on the server.
- No personal student information or PII is collected or persisted.
- Prompt-injection patterns are detected both deterministically (`detectPromptInjection`) and via XML-delimited untrusted learner input instructions in the system prompt.
- The optional **Code Lab** runs user JavaScript inside an isolated browser `Web Worker` with a strict `500ms` termination timeout and zero server execution.

## Known Limitations

- Run sessions are stored in ephemeral server memory (`Map` capped at 500 entries) so restarting the server clears active run IDs; no user login is required per challenge guidelines.
- The optional Code Lab evaluates JavaScript implementations in-browser rather than arbitrary multi-language runtimes.
