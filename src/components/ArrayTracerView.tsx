import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { BackdropMood, computeTracerMood } from '../core/celebrationEffects';
import { BinarySearchTraceResult } from '../core/conceptCard';
import { CelebrationPop } from './CelebrationPop';

interface ArrayTracerViewProps {
  activeRunCompleted: boolean;
  onMoodChange?: (mood: BackdropMood) => void;
}

const PRESET_SCENARIOS = [
  {
    id: 'first-boundary',
    label: 'First element (target 2)',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
  },
  {
    id: 'last-boundary',
    label: 'Last element (target 27)',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
  },
  {
    id: 'absent-target',
    label: 'Absent target (target 6)',
    array: [1, 4, 7, 10, 13],
    target: 6,
  },
  {
    id: 'single-element',
    label: 'Single element (target 8)',
    array: [8],
    target: 8,
  },
];

export function ArrayTracerView({
  activeRunCompleted,
  onMoodChange,
}: ArrayTracerViewProps) {
  const [arrayText, setArrayText] = useState('2, 5, 9, 14, 18, 21, 27');
  const [targetText, setTargetText] = useState('27');
  const [trace, setTrace] = useState<BinarySearchTraceResult | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [popRunCounter, setPopRunCounter] = useState(0);

  const mood = computeTracerMood(
    trace ? trace.found : null,
    hasInteracted,
    error !== null
  );
  const isSadRed = mood.type === 'sad-red';

  useEffect(() => {
    onMoodChange?.(mood);
    return () => {
      onMoodChange?.({ type: 'neutral' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood.type, mood.type === 'green' ? mood.opacity : 0, onMoodChange]);

  const runTrace = async (
    arr: number[],
    target: number,
    fromUserAction = false
  ) => {
    setError(null);
    setIsPlaying(false);
    if (fromUserAction) {
      setHasInteracted(true);
    }
    try {
      const response = await fetch('/api/sandbox/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ array: arr, target, activeRunCompleted }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Could not compute trace.');
        return;
      }
      setTrace(data.trace);
      setStepIdx(0);
      if (fromUserAction && data.trace?.found) {
        setPopRunCounter((c) => c + 1);
      }
    } catch {
      setError('Unable to reach the tracer endpoint.');
    }
  };

  useEffect(() => {
    void runTrace(PRESET_SCENARIOS[1].array, PRESET_SCENARIOS[1].target, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isPlaying || !trace || trace.steps.length === 0) return;
    if (stepIdx >= trace.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(trace.steps.length - 1, prev + 1));
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, trace]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasInteracted(true);
    const parsedArr = arrayText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .map(Number);
    const parsedTarget = Number(targetText.trim());

    if (parsedArr.some(Number.isNaN) || Number.isNaN(parsedTarget)) {
      setError('Enter comma-separated numbers for the sorted array and a valid numeric target.');
      return;
    }
    void runTrace(parsedArr, parsedTarget, true);
  };

  const currentStep = trace && trace.steps.length > 0 ? trace.steps[stepIdx] : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <CelebrationPop triggerKey={popRunCounter} variant="emerald" intensity="full" />

      <section
        style={{
          backgroundColor:
            mood.type === 'green'
              ? `rgba(16, 185, 129, ${mood.opacity})`
              : isSadRed
                ? '#FFF5F5'
                : '#FFFDF7',
        }}
        className={`border rounded-xl p-6 sm:p-8 space-y-6 shadow-[0_2px_12px_-2px_rgba(120,53,15,0.08)] transition-colors duration-300 ${
          isSadRed ? 'border-red-900/35' : 'border-amber-950/15'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-stone-600">Interactive Simulation</p>
            <h1 className="mt-1 text-2xl font-semibold text-stone-950 tracking-tight">
              Binary Search Array Tracer
            </h1>
            <p className="mt-1 text-sm text-stone-700">
              Explore how <span className="font-mono">low</span>,{' '}
              <span className="font-mono">mid</span>, and <span className="font-mono">high</span>{' '}
              update on Concept Card test arrays and custom sorted inputs.
            </p>
          </div>
        </div>

        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_SCENARIOS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setArrayText(preset.array.join(', '));
                setTargetText(String(preset.target));
                void runTrace(preset.array, preset.target, true);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-950/15 bg-amber-50/80 text-stone-800 hover:bg-amber-200/70 whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom Input Form */}
        <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-7">
            <label
              htmlFor="tracer-array"
              className="block text-xs font-semibold text-stone-800 mb-1"
            >
              Sorted ascending array (distinct integers)
            </label>
            <input
              id="tracer-array"
              type="text"
              value={arrayText}
              onChange={(e) => setArrayText(e.target.value)}
              className="w-full rounded-lg border border-amber-950/20 bg-white px-3 py-2 text-sm font-mono text-stone-950 focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
          </div>
          <div className="sm:col-span-3">
            <label
              htmlFor="tracer-target"
              className="block text-xs font-semibold text-stone-800 mb-1"
            >
              Target value
            </label>
            <input
              id="tracer-target"
              type="text"
              value={targetText}
              onChange={(e) => setTargetText(e.target.value)}
              className="w-full rounded-lg border border-amber-950/20 bg-white px-3 py-2 text-sm font-mono text-stone-950 focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full px-4 py-2 text-sm font-semibold rounded-lg bg-amber-400 text-stone-950 border border-amber-950/20 hover:bg-amber-300 whitespace-nowrap"
            >
              Trace
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-lg bg-red-50 border border-red-300 text-sm text-red-900 flex items-center gap-2"
          >
            <span aria-hidden="true">🥲</span>
            <span>{error}</span>
          </div>
        )}

        {/* Interactive Stage */}
        {trace && (
          <div className="pt-4 border-t border-slate-200 space-y-5">
            {trace.array.length === 0 ? (
              <p className="text-sm text-red-900 bg-red-50 border border-red-300 rounded-lg p-4">
                {hasInteracted ? '🥲 ' : ''}Empty array: <span className="font-mono">low = 0, high = -1</span>. Since{' '}
                <span className="font-mono">low &gt; high</span> immediately, the target is not
                present (returns <span className="font-mono">-1</span>).
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {trace.array.map((val, idx) => {
                    const isMid = currentStep ? idx === currentStep.mid : false;
                    const inRange = currentStep
                      ? idx >= currentStep.low && idx <= currentStep.high
                      : false;
                    const isFound =
                      currentStep &&
                      currentStep.comparison === 'EQUAL' &&
                      idx === currentStep.mid;

                    let boxClass = 'bg-amber-50/70 border-amber-950/15 text-stone-950';
                    if (isFound) {
                      boxClass = 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold';
                    } else if (isMid) {
                      boxClass = 'bg-amber-300 border-stone-900 text-stone-950 font-semibold';
                    } else if (!inRange) {
                      boxClass = 'bg-stone-100 border-stone-200 text-stone-400';
                    }

                    return (
                      <div key={idx} className="flex flex-col items-center gap-1 min-w-[52px]">
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {idx}
                        </span>
                        <div
                          className={`w-full px-3 py-2.5 text-center rounded-lg border font-mono tabular-nums text-sm ${boxClass}`}
                        >
                          {val}
                        </div>
                        <span className="text-[11px] font-mono text-slate-600 h-4">
                          {currentStep
                            ? [
                                idx === currentStep.low ? 'L' : '',
                                idx === currentStep.mid ? 'M' : '',
                                idx === currentStep.high ? 'H' : '',
                              ]
                                .filter(Boolean)
                                .join('/')
                            : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {currentStep && (
                  <div
                    key={`step-${popRunCounter}-${stepIdx}`}
                    className={`border rounded-xl p-4 space-y-2 ${
                      hasInteracted && trace.found
                        ? 'bg-emerald-50/85 border-emerald-300 animate-pop-row'
                        : hasInteracted && !trace.found
                          ? 'bg-red-50/85 border-red-300'
                          : 'bg-white/90 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-mono tabular-nums">
                      <span>
                        Iteration {currentStep.iteration} of {trace.steps.length}
                      </span>
                      <span>
                        low={currentStep.low} · high={currentStep.high} · mid={currentStep.mid} ·
                        array[mid]={currentStep.midValue}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{currentStep.decision}</p>
                    {(stepIdx === trace.steps.length - 1 || hasInteracted) && (
                      <p
                        data-testid="tracer-outcome"
                        className={`text-xs font-mono tabular-nums ${
                          hasInteracted && !trace.found
                            ? 'text-red-800 font-medium'
                            : hasInteracted && trace.found
                              ? 'text-emerald-800 font-medium'
                              : 'text-slate-600'
                        }`}
                      >
                        Result:{' '}
                        {trace.found
                          ? `Found at index ${trace.foundIndex}`
                          : `${hasInteracted ? '🥲 ' : ''}Not found (-1)`}{' '}
                        · Middle elements inspected: {trace.inspectedCount}
                      </p>
                    )}
                  </div>
                )}

                {/* Playback Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    disabled={trace.steps.length <= 1}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        Play Steps
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((p) => Math.max(0, p - 1));
                    }}
                    disabled={stepIdx === 0}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((p) => Math.min(trace.steps.length - 1, p + 1));
                    }}
                    disabled={stepIdx >= trace.steps.length - 1}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(0);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 ml-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
