import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Target } from 'lucide-react';
import {
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  REFERENCE_STEPS,
  TASK_REQUIREMENTS,
} from '../core/conceptCard';

interface PracticeProblemPanelProps {
  runCompleted: boolean;
  revealedSolution: boolean;
}

export function PracticeProblemPanel({
  runCompleted,
  revealedSolution,
}: PracticeProblemPanelProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);
  const canInspectTrace = runCompleted && revealedSolution;
  const activeStep = canInspectTrace ? REFERENCE_STEPS[stepIndex] : null;

  return (
    <section
      aria-labelledby="practice-problem-heading"
      className="bg-[#FFFDF7] border border-amber-950/15 rounded-xl p-6 space-y-6 shadow-[0_2px_12px_-2px_rgba(120,53,15,0.08)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-stone-600 tracking-tight">
            Concept Card Practice Problem
          </p>
          <h1
            id="practice-problem-heading"
            className="mt-1 text-xl font-semibold text-stone-950 tracking-tight"
          >
            Locate Target Element in Sorted Array
          </h1>
        </div>
        <div className="flex items-center gap-2 text-sm font-mono tabular-nums font-semibold text-stone-950 bg-amber-200/80 border border-amber-950/20 rounded-lg px-3 py-1.5 shrink-0">
          <Target className="w-4 h-4 shrink-0 text-amber-800" aria-hidden="true" />
          <span>Target: {PRACTICE_TARGET}</span>
        </div>
      </div>

      {/* Indexed Array Visualization */}
      <div>
        <div className="flex items-center justify-between text-xs text-stone-600 mb-2">
          <span>Sorted Array (click any cell to inspect index)</span>
          <span className="font-mono tabular-nums">length = {PRACTICE_ARRAY.length}</span>
        </div>
        <div
          className="grid grid-cols-9 gap-1.5"
          role="list"
          aria-label="Sorted practice array elements"
        >
          {PRACTICE_ARRAY.map((value, idx) => {
            const isMid = activeStep ? idx === activeStep.mid : false;
            const inRange = activeStep
              ? idx >= activeStep.low && idx <= activeStep.high
              : true;
            const isFound =
              activeStep && activeStep.comparison === 'EQUAL' && idx === activeStep.mid;
            const isInspected = !activeStep && inspectedIdx === idx;

            let cellClass =
              'bg-amber-50/70 border-amber-950/15 text-stone-950 hover:bg-amber-200/70 hover:border-amber-700/40';
            if (activeStep) {
              if (isFound) {
                cellClass = 'bg-emerald-100 border-emerald-600 text-emerald-950 font-semibold';
              } else if (isMid) {
                cellClass = 'bg-amber-300 border-stone-900 text-stone-950 font-semibold';
              } else if (!inRange) {
                cellClass = 'bg-stone-100 border-stone-200 text-stone-400';
              }
            } else if (isInspected) {
              cellClass = 'bg-stone-900 border-stone-900 text-amber-300 font-semibold shadow-sm';
            }

            return (
              <div
                key={idx}
                role="listitem"
                className="flex flex-col items-center gap-1"
              >
                <span className="text-[11px] font-mono tabular-nums text-stone-600">
                  {idx}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedIdx((prev) => (prev === idx ? null : idx))}
                  aria-label={`Array index ${idx}, value ${value}`}
                  className={`w-full py-2.5 text-center rounded-lg border font-mono tabular-nums text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${cellClass}`}
                >
                  {value}
                </button>
                <span className="text-[10px] font-mono text-stone-700 h-4">
                  {activeStep
                    ? [
                        idx === activeStep.low ? 'L' : '',
                        idx === activeStep.mid ? 'M' : '',
                        idx === activeStep.high ? 'H' : '',
                      ]
                        .filter(Boolean)
                        .join('/')
                    : ''}
                </span>
              </div>
            );
          })}
        </div>

        {!activeStep && inspectedIdx !== null && (
          <p className="mt-2 text-xs font-mono tabular-nums text-stone-700 bg-amber-100/80 border border-amber-900/15 rounded-lg px-3 py-1.5">
            Inspected cell: index {inspectedIdx} · array[{inspectedIdx}] ={' '}
            {PRACTICE_ARRAY[inspectedIdx]}
          </p>
        )}

        {canInspectTrace && activeStep && (
          <div className="mt-3 pt-3 border-t border-amber-950/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-stone-900">
                Solution Trace — Iteration {activeStep.iteration} of {REFERENCE_STEPS.length}
              </span>
              <span className="font-mono tabular-nums text-stone-600">
                low={activeStep.low} · high={activeStep.high} · mid={activeStep.mid}
              </span>
            </div>
            <p className="text-sm text-stone-800 bg-amber-50 border border-amber-950/15 rounded-lg px-3 py-2">
              {activeStep.decision}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-950/20 bg-white text-stone-800 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Previous Step
              </button>
              <button
                type="button"
                onClick={() =>
                  setStepIndex((prev) => Math.min(REFERENCE_STEPS.length - 1, prev + 1))
                }
                disabled={stepIndex === REFERENCE_STEPS.length - 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-950/20 bg-white text-stone-800 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                Next Step
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-stone-700 hover:text-stone-950 whitespace-nowrap shrink-0 sm:ml-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Trace
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Task Requirements */}
      <div className="pt-4 border-t border-amber-950/15">
        <h2 className="text-sm font-semibold text-stone-950 mb-2.5">
          Your explanation should include
        </h2>
        <ol className="space-y-1.5 text-sm text-stone-700 list-decimal list-inside">
          {TASK_REQUIREMENTS.map((req, index) => (
            <li key={index} className="leading-relaxed">
              {req}
            </li>
          ))}
        </ol>
      </div>

      {/* Formula Reference */}
      <div className="pt-4 border-t border-amber-950/15 space-y-2">
        <h2 className="text-sm font-semibold text-stone-950">Quick Reference</h2>
        <div className="grid grid-cols-1 gap-1.5 text-xs font-mono text-stone-800 bg-amber-50/80 border border-amber-950/15 rounded-lg p-3">
          <div>mid = floor((low + high) / 2)</div>
          <div>array[mid] &lt; target → low = mid + 1</div>
          <div>array[mid] &gt; target → high = mid - 1</div>
        </div>
      </div>
    </section>
  );
}
