import type { InquiryMessage } from '../../types';
import { cn } from '../../lib/utils';
import { messageStamp } from '../../lib/messages';

export function MessageBubble({
  message,
  mine,
  otherName,
}: {
  message: InquiryMessage;
  mine: boolean;
  otherName: string;
}) {
  if (message.author === 'system') {
    return (
      <div className="flex justify-center">
        <p className="max-w-[92%] rounded-full border border-outline-variant bg-surface-container/60 px-3 py-1.5 text-center text-label-sm leading-relaxed text-on-surface-variant">
          {message.body} · {messageStamp(message.sentAt)}
        </p>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[86%] px-3.5 py-2.5 text-body-md leading-relaxed',
          mine
            ? 'max-lg:rounded-br-[4px] rounded-2xl rounded-br-md bg-primary text-on-primary'
            : 'max-lg:rounded-bl-[4px] rounded-2xl rounded-bl-md bg-surface-container text-on-surface-variant',
        )}
      >
        {message.body}
      </div>
      <p className="mt-1 px-1 text-label-sm font-medium text-on-surface-variant">
        {mine ? 'You' : otherName} · {messageStamp(message.sentAt)}
      </p>
    </div>
  );
}
