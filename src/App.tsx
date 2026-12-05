import { useCallback, useEffect, useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { ArrayTracerView } from './components/ArrayTracerView';
import { ClickEffects } from './components/ClickEffects';
import { CodeLabView } from './components/CodeLabView';
import { ConceptCardView } from './components/ConceptCardView';
import { PracticeProblemPanel } from './components/PracticeProblemPanel';
import { SadEmojiBackdrop } from './components/SadEmojiBackdrop';
import { TutorWorkspace } from './components/TutorWorkspace';
import { BackdropMood, computeTutorMood } from './core/celebrationEffects';
import { RunState } from './core/tutorStateMachine';

type ActiveTab = 'tutor' | 'concept' | 'tracer' | 'codelab';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tutor');
  const [runState, setRunState] = useState<RunState | null>(null);
  const [input, setInput] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [providerNotice, setProviderNotice] = useState<string | null>(null);
  const [codeLabMood, setCodeLabMood] = useState<BackdropMood>({ type: 'neutral' });
  const [tracerMood, setTracerMood] = useState<BackdropMood>({ type: 'neutral' });

  const lastTutorMessage = runState?.messages
    .slice()
    .reverse()
    .find((m) => m.role === 'tutor');

  const tutorMood = computeTutorMood(
    lastTutorMessage?.action,
    Boolean(errorMessage)
  );

  const activeMood: BackdropMood =
    activeTab === 'codelab'
      ? codeLabMood
      : activeTab === 'tracer'
        ? tracerMood
        : activeTab === 'tutor'
          ? tutorMood
          : { type: 'neutral' };

  const startNewRun = useCallback(async () => {
    setErrorMessage(null);
    setProviderNotice(null);
    setInput('');
    setIsInitializing(true);
    try {
      const response = await fetch('/api/runs', { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.runState) {
        throw new Error(data.error || 'Could not start a new learning run.');
      }
      setRunState(data.runState);
      setActiveTab('tutor');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to connect to the tutoring server.'
      );
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    void startNewRun();
  }, [startNewRun]);

  const submitTurn = async (options?: { showSolution?: boolean }) => {
    if (!runState || isSubmitting || runState.status === 'COMPLETED') return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/runs/${encodeURIComponent(runState.runId)}/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: options?.showSolution ? 'Show Solution' : input,
          showSolution: Boolean(options?.showSolution),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.runState) {
          setRunState(data.runState);
        }
        throw new Error(data.error || 'Could not evaluate your response.');
      }
      setRunState(data.runState);
      setProviderNotice(data.providerNotice ?? null);
      if (!options?.showSolution) {
        setInput('');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'An unexpected error occurred while evaluating.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'tutor', label: 'Tutor' },
    { id: 'concept', label: 'Concept Card' },
    { id: 'tracer', label: 'Array Tracer' },
    { id: 'codelab', label: 'Code Lab' },
  ];

  return (
    <div className="min-h-screen flex flex-col text-stone-900 relative">
      <div
        aria-hidden="true"
        data-testid="page-green-wash"
        className="fixed inset-0 pointer-events-none transition-colors duration-300 z-0"
        style={{
          backgroundColor:
            activeMood.type === 'green'
              ? `rgba(16, 185, 129, ${activeMood.opacity})`
              : 'rgba(16, 185, 129, 0)',
        }}
      />
      <SadEmojiBackdrop visible={activeMood.type === 'sad-red'} />
      <ClickEffects />

      {/* Top Bar Contract: Zone 1 (1-line brand) — Zone 2 (4 concise nav links) — Zone 3 (1 primary CTA) */}
      <header className="bg-[#FFFDF7]/90 backdrop-blur-md border-b border-amber-950/15 sm:sticky sm:top-0 z-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('tutor')}
            className="text-lg font-bold tracking-tight text-stone-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 rounded"
          >
            SocraticTrace
          </button>

          <nav
            aria-label="Primary sections"
            className="hidden sm:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${
                    isActive
                      ? 'border-stone-950 text-stone-950 font-semibold'
                      : 'border-transparent text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={startNewRun}
              disabled={isInitializing || isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-stone-900 text-amber-300 hover:bg-stone-800 disabled:opacity-50 shadow-sm whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Start New Run
            </button>
          </div>
        </div>

        {/* Mobile navigation row (visible <640px only so no nav links are hidden/clipped) */}
        <nav
          aria-label="Mobile sections"
          className="sm:hidden border-t border-amber-950/15 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'border-stone-950 text-stone-950 font-semibold'
                    : 'border-transparent text-stone-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 relative z-10">
        {activeTab === 'tutor' && (
          <>
            {isInitializing && !runState ? (
              <div className="bg-[#FFFDF7] border border-amber-950/15 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-stone-700 shadow-sm">
                <Loader2 className="w-6 h-6 animate-spin text-amber-600" aria-hidden="true" />
                <p className="text-sm">Initializing Binary Search learning session…</p>
              </div>
            ) : runState ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5">
                  <PracticeProblemPanel
                    runCompleted={runState.status === 'COMPLETED'}
                    revealedSolution={runState.revealedSolution}
                  />
                </div>
                <div className="lg:col-span-7">
                  <TutorWorkspace
                    runState={runState}
                    input={input}
                    onInputChange={setInput}
                    onSubmitAttempt={() => void submitTurn()}
                    onShowSolution={() => void submitTurn({ showSolution: true })}
                    onStartNewRun={() => void startNewRun()}
                    isSubmitting={isSubmitting}
                    errorMessage={errorMessage}
                    providerNotice={providerNotice}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-[#FFFDF7] border border-amber-950/15 rounded-xl p-8 text-center space-y-4 max-w-md mx-auto shadow-sm">
                <p className="text-sm text-red-700">
                  {errorMessage || 'Could not initialize the tutoring session.'}
                </p>
                <button
                  type="button"
                  onClick={() => void startNewRun()}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-400 text-stone-950 border border-amber-950/20 hover:bg-amber-300"
                >
                  Retry Session
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'concept' && <ConceptCardView />}
        {activeTab === 'tracer' && (
          <ArrayTracerView
            activeRunCompleted={runState?.status === 'COMPLETED'}
            onMoodChange={setTracerMood}
          />
        )}
        {activeTab === 'codelab' && (
          <CodeLabView onMoodChange={setCodeLabMood} />
        )}
      </main>

      <footer className="border-t border-amber-950/15 bg-[#FFFDF7]/90 backdrop-blur-sm py-4 relative z-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
          <span>SocraticTrace · Binary Search Concept Card Companion</span>
          <span>Teach, Don’t Tell</span>
        </div>
      </footer>
    </div>
  );
}
