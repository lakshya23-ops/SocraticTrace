import { FormEvent, KeyboardEvent, useEffect, useRef } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { REFERENCE_STEPS } from '../core/conceptCard';
import { RunState, TutorAction, UnderstandingLabel } from '../core/tutorStateMachine';
import { CelebrationPop } from './CelebrationPop';

interface TutorWorkspaceProps {
  runState: RunState;
  input: string;
  onInputChange: (value: string) => void;
  onSubmitAttempt: () => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  providerNotice: string | null;
}

function getActionMeta(action?: TutorAction): { label: string; toneClass: string } | null {
  switch (action) {
    case 'CLARIFICATION':
      return { label: 'Neutral Clarifying Question', toneClass: 'text-slate-600' };
    case 'HINT_1':
      return { label: 'Hint 1 of 2', toneClass: 'text-amber-700' };
    case 'HINT_2':
      return { label: 'Hint 2 of 2', toneClass: 'text-amber-700' };
    case 'REDIRECT':
      return { label: 'Redirect', toneClass: 'text-slate-600' };
    case 'WORKED_SOLUTION':
      return { label: 'Worked Reference Solution', toneClass: 'text-sky-700' };
    case 'SUMMARY_CORRECT':
      return { label: 'Verified Complete Trace', toneClass: 'text-emerald-700' };
    default:
      return null;
  }
}

function getLabelDisplay(label: UnderstandingLabel) {
  switch (label) {
    case 'Demonstrated Understanding':
      return {
        icon: CheckCircle2,
        containerClass: 'bg-emerald-50 border-emerald-200',
        titleClass: 'text-emerald-900',
        iconClass: 'text-emerald-600',
      };
    case 'Developing':
      return {
        icon: Compass,
        containerClass: 'bg-amber-50 border-amber-200',
        titleClass: 'text-amber-900',
        iconClass: 'text-amber-600',
      };
    case 'Getting Started':
      return {
        icon: BookOpen,
        containerClass: 'bg-slate-100 border-slate-300',
        titleClass: 'text-slate-900',
        iconClass: 'text-slate-700',
      };
  }
}

export function TutorWorkspace({
  runState,
  input,
  onInputChange,
  onSubmitAttempt,
  onShowSolution,
  onStartNewRun,
  isSubmitting,
  errorMessage,
  providerNotice,
}: TutorWorkspaceProps) {
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [runState.messages.length, runState.status]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isSubmitting && runState.status === 'ACTIVE') {
      onSubmitAttempt();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isSubmitting && runState.status === 'ACTIVE') {
        onSubmitAttempt();
      }
    }
  };

  const clarificationText = runState.clarificationUsed
    ? 'Clarification used'
    : runState.turnsUsed === 0
      ? 'Clarification available'
      : 'No clarification used';

  const summaryMeta = runState.understandingLabel
    ? getLabelDisplay(runState.understandingLabel)
    : null;
  const isCorrectCompletion =
    runState.status === 'COMPLETED' && !runState.revealedSolution;

  return (
    <section
      aria-labelledby="tutor-workspace-heading"
      className="bg-[#FFFDF7] border border-amber-950/15 rounded-xl flex flex-col min-h-[620px] shadow-[0_2px_12px_-2px_rgba(120,53,15,0.08)]"
    >
      <CelebrationPop
        triggerKey={isCorrectCompletion ? `${runState.runId}-${runState.turnsUsed}` : ''}
        variant="gold"
        intensity="full"
      />
      {/* Top Status Strip — Clean unboxed metadata with typographic separators */}
      <div className="px-6 py-4 border-b border-amber-950/15 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="tutor-workspace-heading"
            className="text-base font-semibold text-stone-950"
          >
            Socratic Learning Session
          </h2>
          <p className="mt-0.5 text-xs text-stone-600 font-mono tabular-nums flex flex-wrap items-center gap-2">
            <span data-testid="turn-counter">
              Turn {runState.turnsUsed} of {runState.maxTurns}
            </span>
            <span aria-hidden="true">·</span>
            <span data-testid="hint-counter">
              Hints {runState.hintsUsed} of {runState.maxHints}
            </span>
            <span aria-hidden="true">·</span>
            <span>{clarificationText}</span>
          </p>
        </div>

        <span
          data-testid="run-status"
          className="text-xs font-medium text-stone-700 whitespace-nowrap"
        >
          {runState.status === 'ACTIVE' ? 'Session active' : 'Session complete'}
        </span>
      </div>

      {/* Clearly labeled notice if AI provider fallback occurred (PDF §7) */}
      {providerNotice && (
        <div
          role="status"
          className="mx-6 mt-4 px-4 py-2.5 rounded-lg bg-amber-100 border border-amber-400 text-xs text-stone-900 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{providerNotice}</span>
        </div>
      )}

      {/* Conversation Thread */}
      <div
        className="flex-1 p-6 space-y-5"
        aria-live="polite"
      >
        {/* Initial Tutor Prompt */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-stone-600">
            <span className="font-semibold text-stone-900">Tutor</span>
            <span aria-hidden="true">·</span>
            <span>Opening prompt</span>
          </div>
          <div className="bg-amber-50/75 border border-amber-950/15 rounded-xl px-4 py-3 text-sm text-stone-900 leading-relaxed max-w-[68ch]">
            Walk through how Binary Search locates <span className="font-mono font-medium">31</span>{' '}
            in the sorted array shown on the left. Include your initial{' '}
            <span className="font-mono">low</span> and <span className="font-mono">high</span>{' '}
            values, every <span className="font-mono">mid</span> index and element checked, how
            boundaries update, the final index, and the total middle elements inspected.
          </div>
        </div>

        {/* Turn Messages */}
        {runState.messages.map((msg) => {
          const isLearner = msg.role === 'learner';
          const actionMeta = getActionMeta(msg.action);

          return (
            <div
              key={msg.id}
              className={`space-y-1.5 ${isLearner ? 'flex flex-col items-end' : ''}`}
            >
              <div className="flex items-center gap-2 text-xs text-stone-600">
                <span className="font-semibold text-stone-900">
                  {isLearner ? 'Learner' : 'Tutor'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Turn {msg.turnNumber}</span>
                {actionMeta && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${actionMeta.toneClass}`}>
                      {actionMeta.label}
                    </span>
                  </>
                )}
                {msg.isFallback && !isLearner && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-800 font-medium">Fallback Mode</span>
                  </>
                )}
              </div>

              <div
                className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap max-w-[68ch] ${
                  isLearner
                    ? 'bg-stone-900 text-amber-50 shadow-sm'
                    : msg.action === 'SUMMARY_CORRECT'
                      ? 'bg-emerald-50 border border-emerald-300 text-stone-900 animate-pop-row'
                      : msg.action === 'HINT_1' ||
                          msg.action === 'HINT_2' ||
                          msg.action === 'REDIRECT' ||
                          msg.action === 'WORKED_SOLUTION'
                        ? 'bg-red-50/90 border border-red-300 text-stone-900'
                        : 'bg-amber-50/75 border border-amber-950/15 text-stone-900'
                }`}
              >
                {msg.content}
              </div>

              {!isLearner && msg.misconception && (
                <p className="text-xs text-stone-600 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>Observed gap: {msg.misconception}</span>
                </p>
              )}
            </div>
          );
        })}

        {isSubmitting && (
          <div className="flex items-center gap-2 text-xs text-stone-600 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-amber-700" aria-hidden="true" />
            <span>Evaluating your reasoning against the Concept Card…</span>
          </div>
        )}

        {/* Worked Reference Table (when solution is revealed) */}
        {runState.status === 'COMPLETED' && runState.revealedSolution && (
          <div className="pt-2 space-y-3" data-testid="worked-solution-table">
            <h3 className="text-sm font-semibold text-slate-900">
              Reference Answer Trace
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Iteration</th>
                    <th className="px-3 py-2 font-semibold">Low</th>
                    <th className="px-3 py-2 font-semibold">High</th>
                    <th className="px-3 py-2 font-semibold">Mid</th>
                    <th className="px-3 py-2 font-semibold">Array[Mid]</th>
                    <th className="px-3 py-2 font-semibold">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums text-slate-800">
                  {REFERENCE_STEPS.map((step) => (
                    <tr key={step.iteration}>
                      <td className="px-3 py-2">{step.iteration}</td>
                      <td className="px-3 py-2">{step.low}</td>
                      <td className="px-3 py-2">{step.high}</td>
                      <td className="px-3 py-2 font-semibold text-sky-700">{step.mid}</td>
                      <td className="px-3 py-2">{step.midValue}</td>
                      <td className="px-3 py-2 font-sans">{step.decision}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-600 font-mono tabular-nums">
              Final result: Target 31 · Found at index 5 · Middle elements inspected: 3 · Search successful: Yes
            </p>
          </div>
        )}

        {/* Understanding Summary Card */}
        {runState.status === 'COMPLETED' && summaryMeta && runState.understandingLabel && (
          <div
            data-testid="understanding-summary"
            className={`border rounded-xl p-5 space-y-4 ${summaryMeta.containerClass} ${
              isCorrectCompletion ? 'animate-pop-celebrate' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <summaryMeta.icon
                className={`w-5 h-5 shrink-0 mt-0.5 ${summaryMeta.iconClass}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-medium text-slate-600">Understanding Summary</p>
                <h3
                  data-testid="understanding-label"
                  className={`text-lg font-semibold ${summaryMeta.titleClass}`}
                >
                  {runState.understandingLabel}
                </h3>
              </div>
            </div>

            {runState.summaryReason && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-700">Evidence observed</p>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {runState.summaryReason}
                </p>
              </div>
            )}

            {runState.nextStepRecommendation && (
              <div className="pt-3 border-t border-slate-200/80 space-y-1">
                <p className="text-xs font-semibold text-slate-700">
                  Recommended next step
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {runState.nextStepRecommendation}
                </p>
              </div>
            )}
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Bottom Composer or Completed Notice */}
      <div className="p-6 border-t border-amber-950/15 bg-amber-50/50 rounded-b-xl">
        {errorMessage && (
          <div
            role="alert"
            className="mb-3 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {runState.status === 'ACTIVE' ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="learner-response"
                className="block text-xs font-semibold text-stone-800 mb-1.5"
              >
                Your Binary Search Explanation (Turn {runState.turnsUsed + 1} of{' '}
                {runState.maxTurns})
              </label>
              <textarea
                id="learner-response"
                rows={3}
                value={input}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting}
                placeholder="Example: Start with low = 0 and high = 8. First mid = floor((0 + 8) / 2) = 4..."
                className="w-full rounded-lg border border-amber-950/20 bg-white px-3.5 py-2.5 text-sm text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-stone-900 disabled:bg-stone-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-stone-600">
                Press Ctrl+Enter (or Cmd+Enter) to submit
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onShowSolution}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-amber-950/20 bg-white text-stone-800 hover:bg-amber-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  Show Solution
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-amber-400 text-stone-950 border border-amber-950/20 hover:bg-amber-300 disabled:opacity-50 shadow-sm whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {isSubmitting ? 'Evaluating…' : 'Submit Attempt'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-700">
              This run has ended. Start a new run to practice or test another scenario.
            </p>
            <button
              type="button"
              onClick={onStartNewRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-amber-400 text-stone-950 border border-amber-950/20 hover:bg-amber-300 shadow-sm whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Start New Run
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
