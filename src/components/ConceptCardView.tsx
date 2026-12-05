import {
  ALGORITHM_STEPS,
  EVALUATION_CHECKPOINTS,
  IMPORTANT_POINTS,
  LEARNING_OBJECTIVE,
} from '../core/conceptCard';

export function ConceptCardView() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="bg-[#FFFDF7] border border-amber-950/15 rounded-xl p-6 sm:p-8 space-y-6 shadow-[0_2px_12px_-2px_rgba(120,53,15,0.08)]">
        <div>
          <p className="text-xs font-medium text-stone-600">Concept Card Reference</p>
          <h1 className="mt-1 text-2xl font-semibold text-stone-950 tracking-tight">
            Binary Search
          </h1>
          <p className="mt-3 text-base text-stone-800 leading-relaxed max-w-[70ch]">
            {LEARNING_OBJECTIVE}
          </p>
        </div>

        <div className="pt-6 border-t border-amber-950/15 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-stone-950">How Binary Search Works</h2>
            <ol className="space-y-2.5 text-sm text-stone-800 list-decimal list-inside leading-relaxed">
              {ALGORITHM_STEPS.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-stone-950">Important Points</h2>
              <ul className="space-y-2 text-sm text-stone-800 list-disc list-inside leading-relaxed">
                {IMPORTANT_POINTS.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-amber-950/15">
              <h2 className="text-base font-semibold text-stone-950">
                Evaluation Checkpoints
              </h2>
              <ul className="space-y-2 text-sm text-stone-800 list-disc list-inside leading-relaxed">
                {EVALUATION_CHECKPOINTS.map((cp, i) => (
                  <li key={i}>{cp}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
