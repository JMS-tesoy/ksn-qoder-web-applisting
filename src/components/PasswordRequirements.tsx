import { Check, X } from 'lucide-react';
import { passwordChecks } from '../lib/password';
import { cn } from '../lib/utils';

interface PasswordRequirementsProps {
  value: string;
  email?: string;
  name?: string;
  className?: string;
}

export function PasswordRequirements({ value, email, name, className }: PasswordRequirementsProps) {
  if (!value) return null;
  const checks = passwordChecks(value, { email, name });

  return (
    <ul aria-live="polite" className={cn('mt-3 grid gap-1.5 sm:grid-cols-2', className)}>
      {checks.map((check) => (
        <li
          className={cn(
            'flex items-center gap-1.5 text-label-sm',
            check.met ? 'text-primary' : 'text-on-surface-variant',
          )}
          key={check.id}
        >
          {check.met ? (
            <Check className="size-3.5 shrink-0" strokeWidth={2.2} />
          ) : (
            <X className="size-3.5 shrink-0" strokeWidth={2.2} />
          )}
          {check.label}
        </li>
      ))}
    </ul>
  );
}
