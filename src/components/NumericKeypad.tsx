import { useState } from 'react';
import { Delete } from 'lucide-react';

interface NumericKeypadProps {
  currentInput: string;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit: () => void;
  onReadoutTap: () => void;
}

export function NumericKeypad({
  currentInput,
  onDigit,
  onBackspace,
  onClear,
  onSubmit,
  onReadoutTap,
}: NumericKeypadProps) {
  const [nudge, setNudge] = useState(false);

  const handleReadoutClick = () => {
    onReadoutTap();
    setNudge(true);
    setTimeout(() => setNudge(false), 200);
  };

  return (
    <section
      aria-label="Numeric Keypad"
      className={`w-full max-w-[390px] bg-white border rounded-3xl p-4 shadow-sm transition-transform duration-150 ${
        nudge ? 'border-blue-600 scale-[1.015]' : 'border-slate-200'
      }`}
    >
      <div
        role="textbox"
        aria-readonly="true"
        tabIndex={0}
        onClick={handleReadoutClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleReadoutClick();
        }}
        className="w-full h-12 bg-slate-50 border-2 border-slate-300 rounded-xl flex items-center justify-center mb-3 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {currentInput.length === 0 ? (
          <span className="text-sm font-bold text-slate-400">Type number</span>
        ) : (
          <span className="font-mono tabular-nums text-2xl font-extrabold text-slate-900 tracking-wider">
            {currentInput}
          </span>
        )}
        <span className="inline-block w-[3px] h-6 bg-blue-600 rounded-sm ml-1 animate-cursor" />
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => onDigit(digit)}
            className="h-12 rounded-xl bg-slate-50 border border-slate-200 border-b-[3px] text-xl font-extrabold font-mono tabular-nums text-slate-900 hover:bg-slate-100 active:translate-y-[2px] active:border-b transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          onClick={onClear}
          className="h-12 rounded-xl bg-slate-50 border border-slate-200 border-b-[3px] text-sm font-extrabold text-slate-600 hover:bg-slate-100 active:translate-y-[2px] active:border-b transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={() => onDigit('0')}
          className="h-12 rounded-xl bg-slate-50 border border-slate-200 border-b-[3px] text-xl font-extrabold font-mono tabular-nums text-slate-900 hover:bg-slate-100 active:translate-y-[2px] active:border-b transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          0
        </button>

        <button
          type="button"
          onClick={onBackspace}
          aria-label="Backspace"
          className="h-12 rounded-xl bg-slate-50 border border-slate-200 border-b-[3px] text-slate-600 flex items-center justify-center hover:bg-slate-100 active:translate-y-[2px] active:border-b transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        Check Answer
      </button>
    </section>
  );
}
