export const DEMO_BUYER_EMAIL = 'maria@example.com';
export const DEMO_AGENT_EMAIL = 'maya@ksnland.ph';

const PROTECTED_DEMO_EMAILS = new Set([DEMO_BUYER_EMAIL, DEMO_AGENT_EMAIL]);

export function isProtectedDemoEmail(email: string | null | undefined) {
  return Boolean(email && PROTECTED_DEMO_EMAILS.has(email.trim().toLowerCase()));
}
