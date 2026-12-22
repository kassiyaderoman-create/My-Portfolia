import { useCallback, useEffect, useState } from 'react';

type Operator = '+' | '-' | '×' | '÷' | null;

function compute(left: number, op: Exclude<Operator, null>, right: number): number {
  switch (op) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '×':
      return left * right;
    case '÷':
      return right === 0 ? NaN : left / right;
  }
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  const str = Number(n.toPrecision(12)).toString();
  return str.length > 14 ? n.toExponential(6) : str;
}

interface CalculatorAppProps {
  isActive: boolean;
}

export function CalculatorApp({ isActive }: CalculatorAppProps) {
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator>(null);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const [memory, setMemory] = useState(0);

  const inputDigit = useCallback((digit: string) => {
    setDisplay((prev) => {
      if (prev === 'Error' || waitingForNext) {
        setWaitingForNext(false);
        return digit;
      }
      if (prev === '0') return digit;
      if (prev.replace('-', '').replace('.', '').length >= 13) return prev;
      return prev + digit;
    });
  }, [waitingForNext]);

  const inputDot = useCallback(() => {
    setDisplay((prev) => {
      if (prev === 'Error' || waitingForNext) {
        setWaitingForNext(false);
        return '0.';
      }
      if (prev.includes('.')) return prev;
      return prev + '.';
    });
  }, [waitingForNext]);

  const clearAll = useCallback(() => {
    setDisplay('0');
    setStored(null);
    setOperator(null);
    setWaitingForNext(false);
  }, []);

  const backspace = useCallback(() => {
    setDisplay((prev) => {
      if (waitingForNext || prev === 'Error' || prev.length <= 1) return '0';
      const next = prev.slice(0, -1);
      return next === '-' ? '0' : next;
    });
  }, [waitingForNext]);

  const applyOperator = useCallback((nextOp: Exclude<Operator, null>) => {
    const current = parseFloat(display);
    if (!Number.isFinite(current)) {
      clearAll();
      return;
    }

    if (stored !== null && operator && !waitingForNext) {
      const result = compute(stored, operator, current);
      setDisplay(formatNumber(result));
      setStored(Number.isFinite(result) ? result : null);
    } else {
      setStored(current);
    }

    setOperator(nextOp);
    setWaitingForNext(true);
  }, [display, stored, operator, waitingForNext, clearAll]);

  const evaluate = useCallback(() => {
    if (stored === null || !operator) return;
    const current = parseFloat(display);
    const result = compute(stored, operator, current);
    setDisplay(formatNumber(result));
    setStored(null);
    setOperator(null);
    setWaitingForNext(true);
  }, [display, stored, operator]);

  const negate = () => {
    setDisplay((prev) => {
      if (prev === '0' || prev === 'Error') return prev;
      return prev.startsWith('-') ? prev.slice(1) : '-' + prev;
    });
  };

  const percent = () => {
    const val = parseFloat(display);
    if (!Number.isFinite(val)) return;
    setDisplay(formatNumber(val / 100));
  };

  useEffect(() => {
    if (!isActive) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        inputDigit(e.key);
      } else if (e.key === '.') {
        inputDot();
      } else if (e.key === '+') {
        applyOperator('+');
      } else if (e.key === '-') {
        applyOperator('-');
      } else if (e.key === '*') {
        applyOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        applyOperator('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        evaluate();
      } else if (e.key === 'Backspace') {
        backspace();
      } else if (e.key === 'Escape') {
        clearAll();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isActive, inputDigit, inputDot, applyOperator, evaluate, backspace, clearAll]);

  const btnClass =
    'lima-btn flex h-10 items-center justify-center rounded-[3px] text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--lima-accent)]';

  return (
    <div className="flex h-full flex-col gap-2.5 bg-[var(--lima-window-bg)] p-3 select-none">
      {/* Display */}
      <div className="flex flex-col items-end justify-center rounded-[3px] border border-[var(--lima-btn-border)] bg-white px-3 py-2.5 shadow-inner">
        <div className="h-4 font-mono text-[11px] tabular-nums text-[var(--lima-text-muted)]">
          {stored !== null && operator ? `${formatNumber(stored)} ${operator}` : memory !== 0 ? `M: ${formatNumber(memory)}` : ''}
        </div>
        <div className="w-full overflow-hidden text-right font-mono text-2xl font-semibold tabular-nums text-[var(--lima-text)]">
          {display}
        </div>
      </div>

      {/* Memory row */}
      <div className="grid grid-cols-4 gap-1.5 text-xs">
        <button type="button" onClick={() => setMemory(0)} className="lima-btn h-8 rounded-[3px] text-xs font-medium">
          MC
        </button>
        <button
          type="button"
          onClick={() => {
            setDisplay(formatNumber(memory));
            setWaitingForNext(true);
          }}
          className="lima-btn h-8 rounded-[3px] text-xs font-medium"
        >
          MR
        </button>
        <button
          type="button"
          onClick={() => setMemory((m) => m + (parseFloat(display) || 0))}
          className="lima-btn h-8 rounded-[3px] text-xs font-medium"
        >
          M+
        </button>
        <button
          type="button"
          onClick={() => setMemory((m) => m - (parseFloat(display) || 0))}
          className="lima-btn h-8 rounded-[3px] text-xs font-medium"
        >
          M-
        </button>
      </div>

      {/* Keypad */}
      <div className="grid flex-1 grid-cols-4 gap-1.5">
        <button type="button" onClick={clearAll} className={`${btnClass} text-[#9c2b1f]`}>
          C
        </button>
        <button type="button" onClick={backspace} className={btnClass}>
          ⌫
        </button>
        <button type="button" onClick={percent} className={btnClass}>
          %
        </button>
        <button type="button" onClick={() => applyOperator('÷')} className={`${btnClass} text-[var(--lima-accent)] font-semibold`}>
          ÷
        </button>

        {['7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={btnClass}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => applyOperator('×')} className={`${btnClass} text-[var(--lima-accent)] font-semibold`}>
          ×
        </button>

        {['4', '5', '6'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={btnClass}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => applyOperator('-')} className={`${btnClass} text-[var(--lima-accent)] font-semibold`}>
          −
        </button>

        {['1', '2', '3'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={btnClass}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => applyOperator('+')} className={`${btnClass} text-[var(--lima-accent)] font-semibold`}>
          +
        </button>

        <button type="button" onClick={negate} className={btnClass}>
          ±
        </button>
        <button type="button" onClick={() => inputDigit('0')} className={btnClass}>
          0
        </button>
        <button type="button" onClick={inputDot} className={btnClass}>
          .
        </button>
        <button type="button" onClick={evaluate} className="lima-btn-primary flex h-10 items-center justify-center rounded-[3px] text-sm font-semibold">
          =
        </button>
      </div>
    </div>
  );
}
