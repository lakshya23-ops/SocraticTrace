import { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, XCircle } from 'lucide-react';
import {
  BackdropMood,
  computeCodeLabMood,
  computeGreenWashOpacity,
  computePassPercentage,
  isAllTestsPassed,
} from '../core/celebrationEffects';
import type {
  CodeLanguage,
  CodeTestCaseOutcome,
} from '../core/codeLabFallback';
import { CODING_TEST_CASES } from '../core/conceptCard';
import { CelebrationPop } from './CelebrationPop';

interface CodeLabViewProps {
  onMoodChange?: (mood: BackdropMood) => void;
}

interface LanguageOption {
  id: CodeLanguage;
  label: string;
  modeNote: string;
  placeholder: string;
}

const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  {
    id: 'javascript',
    label: 'JavaScript',
    modeNote: 'Isolated Browser Web Worker (500ms timeout)',
    placeholder: `// Write your Binary Search implementation in JavaScript
function binarySearch(arr, target) {
  // Return zero-based index of target, or -1 if absent
}`,
  },
  {
    id: 'python',
    label: 'Python',
    modeNote: 'Isolated AI Trace Sandbox (zero server execution)',
    placeholder: `# Write your Binary Search implementation in Python
def binary_search(arr, target):
    # Return zero-based index of target, or -1 if absent
    pass`,
  },
  {
    id: 'java',
    label: 'Java',
    modeNote: 'Isolated AI Trace Sandbox (zero server execution)',
    placeholder: `// Write your Binary Search implementation in Java
class Solution {
    public static int binarySearch(int[] arr, int target) {
        // Return zero-based index of target, or -1 if absent
    }
}`,
  },
  {
    id: 'cpp',
    label: 'C++',
    modeNote: 'Isolated AI Trace Sandbox (zero server execution)',
    placeholder: `// Write your Binary Search implementation in C++
int binarySearch(const std::vector<int>& arr, int target) {
    // Return zero-based index of target, or -1 if absent
}`,
  },
];

const INITIAL_DRAFTS: Record<CodeLanguage, string> = {
  javascript: '',
  python: '',
  java: '',
  cpp: '',
};

function runInSandboxedWorker(code: string): Promise<CodeTestCaseOutcome[]> {
  return new Promise((resolve, reject) => {
    const workerSource = `
      self.onmessage = function(event) {
        const { code, testCases } = event.data;
        try {
          const factory = new Function(code + '\\nreturn typeof binarySearch === "function" ? binarySearch : null;');
          const fn = factory();
          if (typeof fn !== 'function') {
            self.postMessage({ error: 'Define a function named binarySearch(arr, target).' });
            return;
          }
          const results = testCases.map((tc) => {
            try {
              const actual = fn([...tc.array], tc.target);
              return {
                id: tc.id,
                label: tc.label,
                inputText: JSON.stringify(tc.array) + ', target=' + tc.target,
                expected: tc.expected,
                actual: String(actual),
                passed: actual === tc.expected,
              };
            } catch (err) {
              return {
                id: tc.id,
                label: tc.label,
                inputText: JSON.stringify(tc.array) + ', target=' + tc.target,
                expected: tc.expected,
                actual: 'Error: ' + (err && err.message ? err.message : String(err)),
                passed: false,
              };
            }
          });
          self.postMessage({ results });
        } catch (err) {
          self.postMessage({ error: err && err.message ? err.message : 'Syntax error' });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);

    const timeout = window.setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      reject(new Error('Execution timed out after 500ms (check for an infinite loop).'));
    }, 500);

    worker.onmessage = (e) => {
      window.clearTimeout(timeout);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      if (e.data.error) {
        reject(new Error(e.data.error));
      } else {
        resolve(e.data.results);
      }
    };

    worker.onerror = (e) => {
      window.clearTimeout(timeout);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      reject(new Error(e.message || 'Worker execution failed.'));
    };

    worker.postMessage({ code, testCases: CODING_TEST_CASES });
  });
}

export function CodeLabView({ onMoodChange }: CodeLabViewProps) {
  const [language, setLanguage] = useState<CodeLanguage>('javascript');
  const [drafts, setDrafts] = useState<Record<CodeLanguage, string>>(INITIAL_DRAFTS);
  const [outcomes, setOutcomes] = useState<CodeTestCaseOutcome[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [popRunCounter, setPopRunCounter] = useState(0);

  const code = drafts[language];
  const activeOption =
    LANGUAGE_OPTIONS.find((opt) => opt.id === language) ?? LANGUAGE_OPTIONS[0];

  const passedCount = outcomes ? outcomes.filter((o) => o.passed).length : 0;
  const totalCount = outcomes ? outcomes.length : CODING_TEST_CASES.length;
  const allPassed = outcomes ? isAllTestsPassed(passedCount, totalCount) : false;
  const greenOpacity = allPassed ? computeGreenWashOpacity(passedCount, totalCount) : 0;
  const passPct = outcomes ? computePassPercentage(passedCount, totalCount) : 0;
  const mood = computeCodeLabMood(passedCount, totalCount, outcomes !== null, error !== null);
  const isSadRed = mood.type === 'sad-red';

  useEffect(() => {
    onMoodChange?.(mood);
    return () => {
      onMoodChange?.({ type: 'neutral' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood.type, mood.type === 'green' ? mood.opacity : 0, onMoodChange]);

  const handleLanguageChange = (nextLang: CodeLanguage) => {
    setLanguage(nextLang);
    setOutcomes(null);
    setError(null);
    setNotice(null);
    setPopRunCounter(0);
  };

  const handleCodeChange = (nextCode: string) => {
    setDrafts((prev) => ({ ...prev, [language]: nextCode }));
  };

  const handleClearCode = () => {
    setDrafts((prev) => ({ ...prev, [language]: '' }));
    setOutcomes(null);
    setError(null);
    setNotice(null);
    setPopRunCounter(0);
  };

  const handleRunTests = async () => {
    setError(null);
    setNotice(null);
    if (!code.trim()) {
      setOutcomes(null);
      setPopRunCounter(0);
      setError(`Please write your ${activeOption.label} Binary Search code before running the 6 test cases.`);
      return;
    }

    setRunning(true);
    try {
      if (language === 'javascript') {
        const results = await runInSandboxedWorker(code);
        setOutcomes(results);
        const passedNow = results.filter((r) => r.passed).length;
        if (isAllTestsPassed(passedNow, results.length)) {
          setPopRunCounter((c) => c + 1);
        } else {
          setPopRunCounter(0);
        }
      } else {
        const response = await fetch('/api/codelab/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language, code }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `Could not evaluate ${activeOption.label} code.`);
        }
        if (data.syntaxError) {
          setOutcomes(null);
          setPopRunCounter(0);
          setError(data.syntaxError);
          return;
        }
        const results: CodeTestCaseOutcome[] = data.outcomes ?? [];
        setOutcomes(results);
        setNotice(data.notice ?? null);
        const passedNow = results.filter((r) => r.passed).length;
        if (isAllTestsPassed(passedNow, results.length)) {
          setPopRunCounter((c) => c + 1);
        } else {
          setPopRunCounter(0);
        }
      }
    } catch (err) {
      setOutcomes(null);
      setPopRunCounter(0);
      setError(err instanceof Error ? err.message : 'Execution failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <CelebrationPop
        triggerKey={allPassed ? popRunCounter : 0}
        variant="emerald"
        intensity="full"
      />

      <section
        data-testid="codelab-card"
        style={{
          backgroundColor:
            greenOpacity > 0
              ? `rgba(16, 185, 129, ${greenOpacity})`
              : isSadRed
                ? '#FFF5F5'
                : '#FFFDF7',
        }}
        className={`relative border rounded-xl p-6 sm:p-8 space-y-5 shadow-[0_2px_12px_-2px_rgba(120,53,15,0.08)] transition-colors duration-300 ${
          isSadRed ? 'border-red-900/35' : 'border-amber-950/15'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-stone-700">
              Optional Stretch · {activeOption.modeNote}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-stone-950 tracking-tight">
              Binary Search Code Lab
            </h1>
            <p className="mt-1 text-sm text-stone-800">
              Choose JavaScript, Python, Java, or C++, write your own iterative Binary Search
              implementation from scratch, and test it against the 6 Concept Card test cases.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearCode}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-950/20 bg-white text-stone-800 hover:bg-amber-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Code
            </button>
            <button
              type="button"
              onClick={handleRunTests}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-400 text-stone-950 border border-amber-950/20 hover:bg-amber-300 disabled:opacity-50 shadow-sm whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              {running ? 'Running…' : 'Run 6 Test Cases'}
            </button>
          </div>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Programming language"
            className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-amber-100/80 border border-amber-950/15"
          >
            {LANGUAGE_OPTIONS.map((option) => {
              const isSelected = option.id === language;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleLanguageChange(option.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-stone-900 text-amber-300 shadow-sm'
                      : 'text-stone-700 hover:text-stone-950 hover:bg-white/60'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono text-stone-600">
            Language: {activeOption.label}
          </span>
        </div>

        <div>
          <label htmlFor="code-editor" className="sr-only">
            Binary Search {activeOption.label} implementation
          </label>
          <textarea
            id="code-editor"
            rows={14}
            spellCheck={false}
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder={activeOption.placeholder}
            className="w-full rounded-xl border border-amber-950/20 bg-stone-950 text-stone-100 placeholder:text-stone-500 p-4 text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-stone-900"
          />
        </div>

        {notice && (
          <div
            role="status"
            className="px-4 py-2.5 rounded-lg bg-amber-100 border border-amber-400 text-xs text-stone-900"
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-lg bg-red-50 border border-red-300 text-sm text-red-900 flex items-center gap-2"
          >
            <span aria-hidden="true">🥲</span>
            <span>{error}</span>
          </div>
        )}

        {outcomes && (
          <div
            key={`results-${popRunCounter}`}
            className={`space-y-4 pt-2 ${allPassed ? 'animate-pop-celebrate' : ''}`}
          >
            <div
              className={`bg-white/90 border rounded-xl p-4 space-y-2.5 ${
                !allPassed ? 'border-red-300' : 'border-emerald-900/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-stone-950 font-mono tabular-nums flex items-center gap-1.5">
                  <span>
                    Test Results: {passedCount} of {outcomes.length} passed
                  </span>
                  {!allPassed && <span aria-hidden="true">🥲</span>}
                </p>
                <span
                  data-testid="green-intensity-label"
                  className={`text-xs font-mono tabular-nums font-medium ${
                    !allPassed ? 'text-red-800' : 'text-emerald-900'
                  }`}
                >
                  {allPassed
                    ? `${passPct}% passed · ${Math.round(greenOpacity * 100)}% green background`
                    : `${passPct}% passed · 🥲 ${outcomes.length - passedCount} test ${
                        outcomes.length - passedCount === 1 ? 'case' : 'cases'
                      } failed`}
                </span>
              </div>

              <div
                className="w-full h-2.5 rounded-full bg-stone-200/80 overflow-hidden"
                role="progressbar"
                aria-valuenow={passedCount}
                aria-valuemin={0}
                aria-valuemax={outcomes.length}
                aria-label="Passing test cases progress"
              >
                <div
                  className={`h-full transition-all duration-300 ${
                    !allPassed ? 'bg-red-700' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${passPct}%` }}
                />
              </div>

              {allPassed && (
                <p className="text-xs font-medium text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>
                    All 6 test cases passed in {activeOption.label}. Complete Binary Search
                    implementation verified.
                  </span>
                </p>
              )}
            </div>

            <div className="overflow-x-auto bg-white/90 border border-amber-950/15 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-amber-50/70 border-b border-amber-950/15 text-stone-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Case</th>
                    <th className="px-3 py-2 font-semibold">Input</th>
                    <th className="px-3 py-2 font-semibold">Expected</th>
                    <th className="px-3 py-2 font-semibold">Actual</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-950/10 font-mono tabular-nums">
                  {outcomes.map((row, idx) => (
                    <tr
                      key={`${row.id}-${popRunCounter}`}
                      style={{
                        animationDelay: allPassed ? `${idx * 45}ms` : undefined,
                      }}
                      className={
                        row.passed
                          ? allPassed
                            ? 'bg-emerald-50/75 animate-pop-row'
                            : 'bg-emerald-50/75'
                          : 'bg-red-50/75'
                      }
                    >
                      <td className="px-3 py-2 font-sans text-stone-900">{row.label}</td>
                      <td className="px-3 py-2 text-stone-700">{row.inputText}</td>
                      <td className="px-3 py-2 text-stone-900">{row.expected}</td>
                      <td className="px-3 py-2 text-stone-900">{row.actual}</td>
                      <td className="px-3 py-2 font-sans">
                        {row.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Fail</span>
                            <span aria-hidden="true">🥲</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
