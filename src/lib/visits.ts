import type { Viewing } from '../types';

const STATUS_ORDER: Record<Viewing['status'], number> = {
  requested: 0,
  confirmed: 1,
  completed: 2,
  cancelled: 3,
};

export function canConfirmViewing(viewing: Viewing) {
  return viewing.status === 'requested';
}

export function canCompleteViewing(viewing: Viewing) {
  return viewing.status === 'confirmed';
}

export function canRescheduleViewing(viewing: Viewing) {
  return viewing.status === 'requested' || viewing.status === 'confirmed';
}

export function canCancelViewing(viewing: Viewing) {
  return viewing.status === 'requested' || viewing.status === 'confirmed';
}

export function viewingStatusLabel(viewing: Viewing) {
  if (viewing.rescheduledBy !== 'advisor') return undefined;
  if (viewing.status === 'requested') return 'New time proposed';
  if (viewing.status === 'confirmed') return 'Time updated';
  return undefined;
}

export function sortViewingsForAgent(viewings: Viewing[]) {
  return [...viewings].sort(
    (first, second) =>
      STATUS_ORDER[first.status] - STATUS_ORDER[second.status] ||
      `${first.dateKey}T${first.time}`.localeCompare(`${second.dateKey}T${second.time}`),
  );
}
