import { supabase } from './supabase';
import {
  errorMessage,
  toBillingInvoice,
  toBoostRequest,
  type AgentBillingInvoiceRow,
  type AgentBoostRequestRow,
} from './db';
import { boostPackageById } from './agentServices';
import type { BillingInvoice, BoostRequest } from '../types';

export interface AdminAgentSummary {
  name: string;
  email: string;
}

export interface PendingInvoicePayment {
  agentId: string;
  invoice: BillingInvoice;
  submittedAt: string;
}

export interface PendingBoostPayment {
  agentId: string;
  request: BoostRequest;
  submittedAt: string;
}

export interface RecentPaymentDecision {
  id: string;
  kind: 'invoice' | 'boost';
  title: string;
  subtitle: string;
  amount: number;
  outcome: 'approved' | 'rejected';
  decidedAt: string;
  agentId: string;
}

export interface AdminPaymentsData {
  invoices: PendingInvoicePayment[];
  boosts: PendingBoostPayment[];
  decisions: RecentPaymentDecision[];
  agents: Record<string, AdminAgentSummary>;
  listings: Record<string, string>;
}

export function adminPaymentErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to continue.';
  if (/ADMIN_REQUIRED/.test(message) || /permission denied/i.test(message)) {
    return 'Only KSN admins can review payments.';
  }
  if (/INVALID_RESPONSE/.test(message)) return 'Choose whether to approve or reject.';
  if (/INVOICE_NOT_FOUND/.test(message)) return 'That invoice no longer exists. Refresh the queue.';
  if (/BOOST_NOT_FOUND/.test(message)) {
    return 'That boost request no longer exists. Refresh the queue.';
  }
  if (/BOOST_ALREADY_ACTIVE/.test(message)) {
    return 'This listing already has an active boost.';
  }
  if (/LISTING_NOT_FOUND/.test(message)) {
    return 'The listing is no longer live, so this boost cannot be approved.';
  }
  if (/INVALID_STATE/.test(message)) {
    return 'This payment changed state. Refresh the queue and try again.';
  }
  return message || 'Something went wrong. Please try again.';
}

export async function fetchAdminAgentDirectory(): Promise<Record<string, AdminAgentSummary>> {
  const [profilesRes, applicationsRes] = await Promise.all([
    supabase.from('profiles').select('id, name'),
    supabase.from('agent_applications').select('user_id, email'),
  ]);
  if (profilesRes.error) throw profilesRes.error;
  const emails = new Map<string, string>();
  if (!applicationsRes.error) {
    for (const row of (applicationsRes.data ?? []) as Array<{ user_id: string; email: string }>) {
      if (row.user_id && row.email) emails.set(row.user_id, row.email);
    }
  }
  return Object.fromEntries(
    ((profilesRes.data ?? []) as Array<{ id: string; name: string }>).map((row) => [
      row.id,
      { name: row.name || 'Agent', email: emails.get(row.id) ?? '' },
    ]),
  );
}

export async function fetchListingTitles(listingIds: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(listingIds.filter(Boolean)));
  if (unique.length === 0) return {};
  const { data, error } = await supabase.from('listings').select('id, title').in('id', unique);
  if (error) throw error;
  return Object.fromEntries(
    ((data ?? []) as Array<{ id: string; title: string }>).map((row) => [row.id, row.title]),
  );
}

export async function fetchAdminPayments(): Promise<AdminPaymentsData> {
  const [invoiceRes, boostRes, paidRes, decidedBoostRes] = await Promise.all([
    supabase
      .from('agent_billing_invoices')
      .select('*')
      .eq('status', 'due')
      .not('submitted_at', 'is', null)
      .order('submitted_at', { ascending: true }),
    supabase
      .from('agent_boost_requests')
      .select('*')
      .eq('status', 'awaiting_verification')
      .order('submitted_at', { ascending: true }),
    supabase
      .from('agent_billing_invoices')
      .select('*')
      .eq('status', 'paid')
      .order('reviewed_at', { ascending: false })
      .limit(10),
    supabase
      .from('agent_boost_requests')
      .select('*')
      .in('status', ['approved', 'rejected'])
      .order('reviewed_at', { ascending: false })
      .limit(10),
  ]);
  if (invoiceRes.error) throw invoiceRes.error;
  if (boostRes.error) throw boostRes.error;
  if (paidRes.error) throw paidRes.error;
  if (decidedBoostRes.error) throw decidedBoostRes.error;

  const invoiceRows = (invoiceRes.data ?? []) as AgentBillingInvoiceRow[];
  const boostRows = (boostRes.data ?? []) as AgentBoostRequestRow[];
  const paidRows = (paidRes.data ?? []) as AgentBillingInvoiceRow[];
  const decidedRows = (decidedBoostRes.data ?? []) as AgentBoostRequestRow[];

  const [agents, listings] = await Promise.all([
    fetchAdminAgentDirectory().catch(() => ({}) as Record<string, AdminAgentSummary>),
    fetchListingTitles(
      [...boostRows, ...decidedRows].map((row) => row.listing_id),
    ).catch(() => ({}) as Record<string, string>),
  ]);

  const invoices: PendingInvoicePayment[] = invoiceRows
    .filter((row) => Boolean(row.submitted_at))
    .map((row) => ({
      agentId: row.agent_id,
      invoice: toBillingInvoice(row),
      submittedAt: row.submitted_at ?? '',
    }));

  const boosts: PendingBoostPayment[] = boostRows
    .filter((row) => Boolean(row.submitted_at))
    .map((row) => ({
      agentId: row.agent_id,
      request: toBoostRequest(row),
      submittedAt: row.submitted_at ?? '',
    }));

  const decisions: RecentPaymentDecision[] = [
    ...paidRows.map((row) => ({
      id: `inv-${row.agent_id}-${row.id}`,
      kind: 'invoice' as const,
      title: `Invoice ${row.id} · ${row.description}`,
      subtitle: agents[row.agent_id]?.name
        ? `${agents[row.agent_id].name} · invoice payment confirmed`
        : 'Invoice payment confirmed',
      amount: Number(row.amount),
      outcome: 'approved' as const,
      decidedAt: row.reviewed_at ?? row.paid_at ?? row.created_at,
      agentId: row.agent_id,
    })),
    ...decidedRows.map((row) => {
      const listingTitle = listings[row.listing_id] ?? row.listing_id;
      const pkg = boostPackageById(row.package_id);
      const outcome = row.status === 'approved' ? ('approved' as const) : ('rejected' as const);
      return {
        id: `bqr-${row.id}`,
        kind: 'boost' as const,
        title: `${pkg.name} boost · ${listingTitle}`,
        subtitle: `${row.id} · ${
          agents[row.agent_id]?.name ?? 'Agent'
        } · boost payment ${outcome === 'approved' ? 'confirmed' : 'not verified'}`,
        amount: Number(row.amount),
        outcome,
        decidedAt: row.reviewed_at ?? row.created_at,
        agentId: row.agent_id,
      };
    }),
  ]
    .sort((first, second) => second.decidedAt.localeCompare(first.decidedAt))
    .slice(0, 12);

  return { invoices, boosts, decisions, agents, listings };
}

export async function reviewInvoicePayment(
  agentId: string,
  invoiceId: string,
  approve: boolean,
): Promise<BillingInvoice> {
  const { data, error } = await supabase.rpc('review_invoice_payment', {
    p_agent_id: agentId,
    p_invoice_id: invoiceId,
    p_approve: approve,
  });
  if (error) throw new Error(adminPaymentErrorMessage(error));
  return toBillingInvoice(data as AgentBillingInvoiceRow);
}

export async function reviewBoostPayment(
  requestId: string,
  approve: boolean,
): Promise<BoostRequest> {
  const { data, error } = await supabase.rpc('review_boost_payment', {
    p_request_id: requestId,
    p_approve: approve,
  });
  if (error) throw new Error(adminPaymentErrorMessage(error));
  return toBoostRequest(data as AgentBoostRequestRow);
}
