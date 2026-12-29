import { supabase } from './supabase';
import { errorMessage, type AgentVerificationDocRow, type AgentVerificationRow } from './db';
import {
  fetchAdminAgentDirectory,
  type AdminAgentSummary,
} from './adminPayments';
import { VERIFICATION_BUCKET } from './verificationDocs';
import { VERIFICATION_DOCS } from './agentServices';
import type { AgentVerificationDocId, AgentVerificationStatus } from '../types';

export interface AdminVerificationDocView {
  doc: AgentVerificationDocId;
  label: string;
  name: string;
  uploadedAt: string;
  signedUrl: string | null;
}

export interface PendingVerification {
  agentId: string;
  submittedAt: string;
  agentName: string;
  agentEmail: string;
  docs: AdminVerificationDocView[];
}

export interface RecentVerificationDecision {
  agentId: string;
  agentName: string;
  agentEmail: string;
  outcome: 'approved' | 'changes_requested';
  note: string;
  decidedAt: string;
  status: AgentVerificationStatus;
}

export interface AdminVerificationsData {
  queue: PendingVerification[];
  decisions: RecentVerificationDecision[];
}

export function adminVerificationErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to continue.';
  if (/ADMIN_REQUIRED/.test(message) || /permission denied/i.test(message)) {
    return 'Only KSN admins can review verifications.';
  }
  if (/INVALID_RESPONSE/.test(message)) return 'Choose whether to approve or request changes.';
  if (/INVALID_NOTE/.test(message)) return 'Keep the review note under 500 characters.';
  if (/VERIFICATION_NOT_FOUND/.test(message)) {
    return 'That verification no longer exists. Refresh the queue.';
  }
  if (/INVALID_STATE/.test(message)) {
    return 'This verification changed state. Refresh the queue and try again.';
  }
  return message || 'Something went wrong. Please try again.';
}

const DOC_LABELS = new Map(VERIFICATION_DOCS.map((doc) => [doc.id, doc.label]));

function agentLabel(agents: Record<string, AdminAgentSummary>, agentId: string) {
  const agent = agents[agentId];
  return {
    name: agent?.name ?? 'Agent',
    email: agent?.email ?? '',
  };
}

export async function fetchAdminVerifications(): Promise<AdminVerificationsData> {
  const [queueRes, recentRes] = await Promise.all([
    supabase
      .from('agent_verifications')
      .select('*')
      .eq('status', 'in_review')
      .order('submitted_at', { ascending: true }),
    supabase
      .from('agent_verifications')
      .select('*')
      .not('reviewed_at', 'is', null)
      .order('reviewed_at', { ascending: false })
      .limit(12),
  ]);
  if (queueRes.error) throw queueRes.error;
  if (recentRes.error) throw recentRes.error;

  const queueRows = (queueRes.data ?? []) as AgentVerificationRow[];
  const recentRows = (recentRes.data ?? []) as AgentVerificationRow[];
  const agentIds = Array.from(
    new Set([...queueRows, ...recentRows].map((row) => row.agent_id).filter(Boolean)),
  );

  const [agents, docsRes] = await Promise.all([
    fetchAdminAgentDirectory().catch(() => ({}) as Record<string, AdminAgentSummary>),
    agentIds.length
      ? supabase.from('agent_verification_docs').select('*').in('agent_id', agentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const docRows = (docsRes.error ? [] : (docsRes.data ?? [])) as AgentVerificationDocRow[];
  const docsByAgent = new Map<string, AgentVerificationDocRow[]>();
  for (const row of docRows) {
    const list = docsByAgent.get(row.agent_id) ?? [];
    list.push(row);
    docsByAgent.set(row.agent_id, list);
  }

  const queuePaths = queueRows.flatMap((row) =>
    (docsByAgent.get(row.agent_id) ?? []).map((doc) => doc.storage_path),
  );
  const signedUrls = new Map<string, string>();
  if (queuePaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from(VERIFICATION_BUCKET)
      .createSignedUrls(queuePaths, 600);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) signedUrls.set(item.path, item.signedUrl);
    }
  }

  const queue: PendingVerification[] = queueRows.map((row) => {
    const docs = [...(docsByAgent.get(row.agent_id) ?? [])]
      .sort(
        (first, second) =>
          VERIFICATION_DOCS.findIndex((doc) => doc.id === first.doc) -
          VERIFICATION_DOCS.findIndex((doc) => doc.id === second.doc),
      )
      .map((doc) => ({
        doc: doc.doc,
        label: DOC_LABELS.get(doc.doc) ?? doc.doc,
        name: doc.original_name || 'Uploaded document',
        uploadedAt: doc.uploaded_at,
        signedUrl: signedUrls.get(doc.storage_path) ?? null,
      }));
    const labels = agentLabel(agents, row.agent_id);
    return {
      agentId: row.agent_id,
      submittedAt: row.submitted_at ?? row.updated_at,
      agentName: labels.name,
      agentEmail: labels.email,
      docs,
    };
  });

  const decisions: RecentVerificationDecision[] = recentRows
    .filter((row) => row.status !== 'in_review')
    .map((row) => {
      const labels = agentLabel(agents, row.agent_id);
      return {
        agentId: row.agent_id,
        agentName: labels.name,
        agentEmail: labels.email,
        outcome: row.status === 'verified' ? ('approved' as const) : ('changes_requested' as const),
        note: row.review_note?.trim() ?? '',
        decidedAt: row.reviewed_at ?? row.updated_at,
        status: row.status,
      };
    });

  return { queue, decisions };
}

export async function reviewAgentVerification(
  agentId: string,
  approve: boolean,
  note?: string,
): Promise<AgentVerificationRow> {
  const trimmed = note?.trim() ?? '';
  const { data, error } = await supabase.rpc('review_agent_verification', {
    p_agent_id: agentId,
    p_approved: approve,
    p_note: trimmed ? trimmed : null,
  });
  if (error) throw new Error(adminVerificationErrorMessage(error));
  return data as AgentVerificationRow;
}
