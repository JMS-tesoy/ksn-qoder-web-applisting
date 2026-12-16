import type { Listing, Viewing } from '../types';

function toIcsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function manilaToUtc(dateKey: string, time: string) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour - 8, minute));
}

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadViewingInvite(listing: Listing, viewing: Viewing) {
  const start = manilaToUtc(viewing.dateKey, viewing.time);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const advisor = listing.agent;
  const description = [
    advisor
      ? `A private land visit with ${advisor.name}.`
      : 'A private land visit arranged through the KSN advisory desk.',
    `Reference: ${viewing.reference}`,
    ...(advisor
      ? [`Advisor: ${advisor.name} · ${advisor.phone} · ${advisor.email}`]
      : ['Demo reference only — no advisor is assigned in this prototype.']),
    '',
    'Prototype invite from KSN Property Finder.',
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KSN Property Finder//Visit Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${viewing.reference}@ksnland.ph`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcs(`Land visit — ${listing.title}`)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(
      [listing.barangay, listing.city, listing.province].filter(Boolean).join(', '),
    )}`,
    `STATUS:${viewing.status === 'confirmed' ? 'CONFIRMED' : 'TENTATIVE'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeReference = viewing.reference.replace(/[^a-z0-9-]/gi, '-').toLowerCase();

  link.href = url;
  link.download = `ksn-viewing-${safeReference}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
