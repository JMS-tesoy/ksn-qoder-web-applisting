import { useState } from 'react';
import { Info } from 'lucide-react';
import { cn, formatPeso } from '../lib/utils';
import { Button } from './Button';

const TERMS = [5, 10, 15, 20];

interface LoanCalculatorProps {
  price: number;
  onRequestViewing: () => void;
}

function Line({
  label,
  strong = false,
  value,
}: {
  label: string;
  strong?: boolean;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-[11.5px]">
      <span className="text-ink/45 dark:text-canvas/40">{label}</span>
      <span
        className={cn(
          'font-semibold text-ink dark:text-canvas/85',
          strong && 'text-[13px] text-forest dark:text-sun',
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function LoanCalculator({ price, onRequestViewing }: LoanCalculatorProps) {
  const [downPct, setDownPct] = useState(20);
  const [years, setYears] = useState(15);
  const [rate, setRate] = useState(6.5);

  const downAmount = Math.round((price * downPct) / 100);
  const loanAmount = Math.max(price - downAmount, 0);
  const months = years * 12;
  const monthlyRate = rate / 100 / 12;
  const monthly =
    monthlyRate === 0
      ? loanAmount / months
      : (loanAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  const totalPaid = monthly * months;
  const totalInterest = Math.max(totalPaid - loanAmount, 0);
  const principalShare = totalPaid > 0 ? (loanAmount / totalPaid) * 100 : 0;

  return (
    <div className="rounded-[1.4rem] border border-ink/[0.07] bg-canvas/50 p-5 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-6">
      <div className="grid gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        <div className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/45 dark:text-canvas/40" htmlFor="down-payment">
                Down payment
              </label>
              <span className="text-[11.5px] font-semibold text-ink dark:text-canvas/85">
                {downPct}% · {formatPeso(downAmount)}
              </span>
            </div>
            <input
              aria-valuetext={`${downPct} percent, ${formatPeso(downAmount)}`}
              className="mt-3 w-full cursor-pointer accent-forest dark:accent-sun"
              id="down-payment"
              max={50}
              min={10}
              onChange={(event) => setDownPct(Number(event.target.value))}
              step={5}
              type="range"
              value={downPct}
            />
            <div className="mt-1 flex justify-between text-[9px] font-medium text-ink/30 dark:text-canvas/25">
              <span>10%</span>
              <span>50%</span>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/45 dark:text-canvas/40">
              Loan term
            </p>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {TERMS.map((option) => (
                <button
                  aria-pressed={years === option}
                  className={cn(
                    'h-9 rounded-lg border text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                    years === option
                      ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                      : 'border-ink/10 bg-white text-ink/55 hover:border-forest/30 hover:text-forest dark:border-white/10 dark:bg-white/[0.03] dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun',
                  )}
                  key={option}
                  onClick={() => setYears(option)}
                  type="button"
                >
                  {option} yrs
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/45 dark:text-canvas/40" htmlFor="interest-rate">
                Annual interest
              </label>
              <span className="text-[11.5px] font-semibold text-ink dark:text-canvas/85">
                {rate.toFixed(1)}%
              </span>
            </div>
            <input
              aria-valuetext={`${rate.toFixed(1)} percent`}
              className="mt-3 w-full cursor-pointer accent-forest dark:accent-sun"
              id="interest-rate"
              max={10}
              min={4}
              onChange={(event) => setRate(Number(event.target.value))}
              step={0.5}
              type="range"
              value={rate}
            />
            <div className="mt-1 flex justify-between text-[9px] font-medium text-ink/30 dark:text-canvas/25">
              <span>4%</span>
              <span>10%</span>
            </div>
          </div>
        </div>

        <div className="rounded-[1.25rem] border border-ink/[0.07] bg-white p-5 shadow-soft dark:border-white/[0.07] dark:bg-night-card">
          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-moss dark:text-sage">
            Estimated monthly
          </p>
          <p className="mt-2 font-display text-[2.4rem] leading-none tracking-[-0.045em] text-forest dark:text-canvas">
            {formatPeso(Math.round(monthly))}
          </p>
          <p className="mt-2 text-[10px] text-ink/40 dark:text-canvas/35">
            Over {months} months at {rate.toFixed(1)}% p.a.
          </p>

          <div className="mt-5 space-y-2.5 border-t border-ink/[0.07] pt-4 dark:border-white/[0.07]">
            <Line label="Asking price" value={formatPeso(price)} />
            <Line label="Down payment" value={formatPeso(downAmount)} />
            <Line label="Loan amount" value={formatPeso(loanAmount)} />
            <Line label="Total interest" value={formatPeso(Math.round(totalInterest))} />
            <Line label="Total payable" strong value={formatPeso(Math.round(totalPaid))} />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-[9px] font-semibold text-ink/40 dark:text-canvas/35">
              <span>Principal {Math.round(principalShare)}%</span>
              <span>Interest {Math.round(100 - principalShare)}%</span>
            </div>
            <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-ink/[0.08] dark:bg-white/[0.08]">
              <span
                className="block h-full bg-forest dark:bg-sun"
                style={{ width: `${principalShare}%` }}
              />
              <span className="block h-full bg-clay/75" style={{ width: `${100 - principalShare}%` }} />
            </div>
          </div>

          <Button className="mt-5 w-full" onClick={onRequestViewing} size="lg">
            Request a viewing
          </Button>
        </div>
      </div>

      <p className="mt-5 flex items-start gap-2 text-[9.5px] leading-relaxed text-ink/35 dark:text-canvas/30">
        <Info className="mt-px size-3.5 shrink-0" strokeWidth={1.8} />
        Indicative bank amortization only. Excludes fees, insurance, and taxes; final terms depend on
        the lender. Not a financing offer.
      </p>
    </div>
  );
}
