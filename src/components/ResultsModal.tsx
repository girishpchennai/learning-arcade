import { RoundSummaryModalData } from '../types/arcade';

interface ResultsModalProps {
  data: RoundSummaryModalData | null;
  onPrimary: () => void;
  onSecondary: () => void;
}

export function ResultsModal({ data, onPrimary, onSecondary }: ResultsModalProps) {
  if (!data) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 text-center shadow-xl animate-pop-in">
        <p className="text-xs font-bold text-emerald-700 tracking-wide mb-1">{data.badge}</p>
        <h2 id="results-modal-title" className="font-display text-2xl font-extrabold text-slate-900 mb-3">
          {data.title}
        </h2>

        <div className="flex items-center justify-center gap-2 text-4xl mb-5" aria-label={`${data.stars} out of 3 stars`}>
          {[1, 2, 3].map((i) => (
            <span key={i} className={i <= data.stars ? 'text-amber-400' : 'text-slate-200'}>
              ★
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
            <div className="text-xs font-bold text-slate-500 mb-1">Round Score</div>
            <div className="font-mono tabular-nums text-2xl font-extrabold text-slate-900">
              +{data.roundScore}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
            <div className="text-xs font-bold text-slate-500 mb-1">Accuracy</div>
            <div className="font-mono tabular-nums text-2xl font-extrabold text-slate-900">
              {data.accuracy}%
            </div>
          </div>
        </div>

        {data.isFinal && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 mb-4 text-sm font-bold text-amber-900">
            <div className="tabular-nums">
              Session Score: {data.totalScore} · Stars: {data.totalStars} / {data.maxStars} ★
            </div>
            {data.unlockMessage && (
              <div className="mt-1.5 text-emerald-700 font-extrabold">{data.unlockMessage}</div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onPrimary}
          className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base mb-2.5 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {data.primaryLabel}
        </button>

        {data.isFinal && data.secondaryLabel && (
          <button
            type="button"
            onClick={onSecondary}
            className="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {data.secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
