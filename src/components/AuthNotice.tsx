import type { ReactNode } from 'react';
import type { AuthNoticeData } from '../lib/authErrors';
import { cn } from '../lib/utils';

const TONE_CLASSES: Record<AuthNoticeData['tone'], string> = {
  success: 'border-primary/30 bg-primary-container text-primary',
  error: 'border-outline-variant bg-error-container text-on-error-container',
  info: 'border-outline-variant bg-surface-low text-on-surface-variant',
};

export function AuthNotice({
  notice,
  children,
  className,
}: {
  notice: AuthNoticeData;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border px-3.5 py-2.5 text-label-md font-semibold leading-relaxed',
        TONE_CLASSES[notice.tone],
        className,
      )}
      role={notice.tone === 'error' ? 'alert' : 'status'}
    >
      <p>{notice.message}</p>
      {children}
    </div>
  );
}
