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
    <div className="flex items-center justify-between gap-4 text-body-md">
      <span className="text-on-surface-variant ">{label}</span>
      <span
        className={cn(
 'font-semibold text-on-surface ',
          strong && 'text-body-md text-primary ',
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
    <div className="rounded-2xl border border-outline-variant bg-surface-low p-5   sm:p-6">
      <div className="grid gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        <div className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label className="text-label-md font-bold uppercase  text-on-surface-variant " htmlFor="down-payment">
                Down payment
              </label>
              <span className="text-body-md font-semibold text-on-surface ">
                {downPct}% · {formatPeso(downAmount)}
              </span>
            </div>
            <input
              aria-valuetext={`${downPct} percent, ${formatPeso(downAmount)}`}
              className="mt-3 w-full cursor-pointer accent-primary "
              id="down-payment"
              max={50}
              min={10}
              onChange={(event) => setDownPct(Number(event.target.value))}
              step={5}
              type="range"
              value={downPct}
            />
            <div className="mt-1 flex justify-between text-label-sm font-medium text-on-surface-variant ">
              <span>10%</span>
              <span>50%</span>
            </div>
          </div>

          <div>
            <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
              Loan term
            </p>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {TERMS.map((option) => (
                <button
                  aria-pressed={years === option}
                  className={cn(
 'h-9 rounded-lg border text-body-md font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                    years === option
                      ? 'border-primary bg-primary text-on-primary '
                      : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-primary/30 hover:text-primary ',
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
              <label className="text-label-md font-bold uppercase  text-on-surface-variant " htmlFor="interest-rate">
                Annual interest
              </label>
              <span className="text-body-md font-semibold text-on-surface ">
                {rate.toFixed(1)}%
              </span>
            </div>
            <input
              aria-valuetext={`${rate.toFixed(1)} percent`}
              className="mt-3 w-full cursor-pointer accent-primary "
              id="interest-rate"
              max={10}
              min={4}
              onChange={(event) => setRate(Number(event.target.value))}
              step={0.5}
              type="range"
              value={rate}
            />
            <div className="mt-1 flex justify-between text-label-sm font-medium text-on-surface-variant ">
              <span>4%</span>
              <span>10%</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface-low p-5 ">
          <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
            Estimated monthly
          </p>
          <p className="mt-2 font-display text-headline-lg leading-none  text-primary ">
            {formatPeso(Math.round(monthly))}
          </p>
          <p className="mt-2 text-label-md text-on-surface-variant ">
            Over {months} months at {rate.toFixed(1)}% p.a.
          </p>

          <div className="mt-5 space-y-2.5 border-t border-outline-variant pt-4 ">
            <Line label="Asking price" value={formatPeso(price)} />
            <Line label="Down payment" value={formatPeso(downAmount)} />
            <Line label="Loan amount" value={formatPeso(loanAmount)} />
            <Line label="Total interest" value={formatPeso(Math.round(totalInterest))} />
            <Line label="Total payable" strong value={formatPeso(Math.round(totalPaid))} />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-label-sm font-semibold text-on-surface-variant ">
              <span>Principal {Math.round(principalShare)}%</span>
              <span>Interest {Math.round(100 - principalShare)}%</span>
            </div>
            <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-surface-container ">
              <span
                className="block h-full bg-primary "
                style={{ width: `${principalShare}%` }}
              />
              <span className="block h-full bg-secondary/75" style={{ width: `${100 - principalShare}%` }} />
            </div>
          </div>

          <Button className="mt-5 w-full" onClick={onRequestViewing} size="lg">
            Request a visit
          </Button>
        </div>
      </div>

      <p className="mt-5 flex items-start gap-2 text-label-sm leading-relaxed text-on-surface-variant ">
        <Info className="mt-px size-3.5 shrink-0" strokeWidth={1.8} />
        Indicative bank amortization only. Excludes fees, insurance, and taxes; final terms depend on
        the lender. Not a financing offer.
      </p>
    </div>
  );
}
