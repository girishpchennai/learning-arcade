import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { UserProfile, ViewId } from '../types/arcade';

interface HeaderProps {
  view: ViewId;
  title: string;
  backLabel?: string;
  onBack: () => void;
  profile: UserProfile;
  onOpenProfileModal: () => void;
  inGameplay: boolean;
  totalRounds: number;
  activeRoundIdx: number;
  roundPrefix: string;
  sessionScore: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function Header({
  view,
  title,
  backLabel,
  onBack,
  profile,
  onOpenProfileModal,
  inGameplay,
  totalRounds,
  activeRoundIdx,
  roundPrefix,
  sessionScore,
  soundEnabled,
  onToggleSound,
}: HeaderProps) {
  return (
    <header className="w-full max-w-4xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {view !== 'home' && backLabel ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-50 active:scale-95 transition-transform whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>
        ) : null}
        <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 truncate whitespace-nowrap">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {inGameplay ? (
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl"
              aria-label="Round progress"
            >
              {Array.from({ length: totalRounds }).map((_, i) => {
                const isDone = i < activeRoundIdx;
                const isActive = i === activeRoundIdx;
                return (
                  <span
                    key={i}
                    className={`px-2 py-1 rounded-lg text-xs font-extrabold tabular-nums transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isDone
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {roundPrefix}
                    {i + 1}
                  </span>
                );
              })}
            </div>
            <span className="font-mono tabular-nums text-sm font-bold text-amber-700 whitespace-nowrap shrink-0">
              ★ {sessionScore}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenProfileModal}
            title="Switch or Add User Profile"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-bold hover:border-blue-600 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span aria-hidden="true">{profile.avatar}</span>
            <span className="max-w-[110px] truncate">{profile.name}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          title={soundEnabled ? 'Sound On' : 'Sound Off'}
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-95 transition-transform shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
        </button>
      </div>
    </header>
  );
}
