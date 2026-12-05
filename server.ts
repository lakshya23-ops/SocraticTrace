import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { PRACTICE_ARRAY, PRACTICE_TARGET, traceBinarySearch } from './src/core/conceptCard.ts';
import type { RunState } from './src/core/tutorStateMachine.ts';
import {
  applyTutorEvaluation,
  createInitialRunState,
} from './src/core/tutorStateMachine.ts';
import { evaluateMultiLangCodeWithAI } from './src/server/codeLabEvaluator.ts';
import { evaluateLearnerTurnWithAI } from './src/server/geminiTutor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_RUNS_IN_MEMORY = 500;
const MAX_MESSAGE_LENGTH = 4000;

const runStore = new Map<string, RunState>();

function storeRun(run: RunState): void {
  if (runStore.size >= MAX_RUNS_IN_MEMORY && !runStore.has(run.runId)) {
    const oldestKey = runStore.keys().next().value;
    if (oldestKey) {
      runStore.delete(oldestKey);
    }
  }
  runStore.set(run.runId, run);
}

function isValidRunId(runId: string): boolean {
  return /^[a-zA-Z0-9-]{8,64}$/.test(runId);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Create a fresh learning run
  app.post('/api/runs', (_req, res) => {
    const run = createInitialRunState();
    storeRun(run);
    res.status(201).json({ runState: run });
  });

  // Get current run state
  app.get('/api/runs/:runId', (req, res) => {
    const { runId } = req.params;
    if (!isValidRunId(runId)) {
      res.status(400).json({ error: 'Invalid run identifier.' });
      return;
    }
    const existing = runStore.get(runId);
    if (!existing) {
      res.status(404).json({ error: 'Learning run not found. Start a new run.' });
      return;
    }
    res.json({ runState: existing });
  });

  // Submit a learner turn or Show Solution action
  app.post('/api/runs/:runId/turn', async (req, res) => {
    const { runId } = req.params;
    if (!isValidRunId(runId)) {
      res.status(400).json({ error: 'Invalid run identifier.' });
      return;
    }

    const existing = runStore.get(runId);
    if (!existing) {
      res.status(404).json({ error: 'Learning run not found. Please start a new run.' });
      return;
    }

    if (existing.status === 'COMPLETED' || existing.turnsUsed >= existing.maxTurns) {
      res.status(409).json({
        error: 'This learning run has already ended. Start a new run to continue.',
        runState: existing,
      });
      return;
    }

    const body = req.body as { message?: unknown; showSolution?: unknown };
    const showSolution = body?.showSolution === true;
    const rawMessage = typeof body?.message === 'string' ? body.message : '';

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Message exceeds the ${MAX_MESSAGE_LENGTH}-character limit.`,
      });
      return;
    }

    try {
      const result = await evaluateLearnerTurnWithAI(existing, rawMessage, {
        isExplicitShowSolution: showSolution,
      });

      const updatedRun = applyTutorEvaluation(existing, rawMessage, result.evaluation, {
        isExplicitShowSolution: showSolution,
        isFallback: result.usedFallback,
      });

      storeRun(updatedRun);
      res.json({
        runState: updatedRun,
        usedFallback: result.usedFallback,
        providerNotice: result.providerError ?? null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to process learning turn.';
      res.status(500).json({ error: message });
    }
  });

  // Deterministic tracer for custom arrays (never spoils an active practice run)
  app.post('/api/sandbox/trace', (req, res) => {
    const body = req.body as { array?: unknown; target?: unknown; activeRunCompleted?: unknown };
    if (!Array.isArray(body?.array) || typeof body?.target !== 'number' || !Number.isFinite(body.target)) {
      res.status(400).json({ error: 'Provide a sorted array of numbers and a numeric target.' });
      return;
    }

    if (body.array.length > 25) {
      res.status(400).json({ error: 'Array length must be 25 elements or fewer.' });
      return;
    }

    const numericArray: number[] = [];
    for (const item of body.array) {
      if (typeof item !== 'number' || !Number.isFinite(item)) {
        res.status(400).json({ error: 'All array elements must be valid numbers.' });
        return;
      }
      numericArray.push(item);
    }

    for (let i = 1; i < numericArray.length; i++) {
      if (numericArray[i] <= numericArray[i - 1]) {
        res.status(400).json({
          error: 'Array must be strictly sorted in ascending order with distinct elements.',
        });
        return;
      }
    }

    const isPracticeProblem =
      body.target === PRACTICE_TARGET &&
      numericArray.length === PRACTICE_ARRAY.length &&
      numericArray.every((v, idx) => v === PRACTICE_ARRAY[idx]);

    if (isPracticeProblem && body.activeRunCompleted !== true) {
      res.status(403).json({
        error: 'The active practice problem cannot be traced in the sandbox until your current run finishes.',
      });
      return;
    }

    const trace = traceBinarySearch(numericArray, body.target);
    res.json({ trace });
  });

  // Safe multi-language Binary Search evaluation (Python, Java, C++)
  app.post('/api/codelab/evaluate', async (req, res) => {
    const body = req.body as { language?: unknown; code?: unknown };
    const language = body?.language;
    const code = typeof body?.code === 'string' ? body.code : '';

    if (language !== 'python' && language !== 'java' && language !== 'cpp') {
      res.status(400).json({ error: 'Select Python, Java, or C++ to evaluate on the sandbox endpoint.' });
      return;
    }

    if (!code.trim()) {
      res.status(400).json({ error: `Please write your ${language.toUpperCase()} code before running tests.` });
      return;
    }

    if (code.length > 8000) {
      res.status(400).json({ error: 'Code exceeds the 8,000-character limit.' });
      return;
    }

    try {
      const result = await evaluateMultiLangCodeWithAI(language, code);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to evaluate code.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SocraticTrace server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
