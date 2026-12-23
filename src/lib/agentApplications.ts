import { supabase } from './supabase';
import { errorMessage, toAgentApplication, type AgentApplicationRow } from './db';
import type {
  AgentApplication,
  AgentApplicationEventAction,
  AgentApplicationStatus,
  AvatarTone,
  PropertyType,
} from '../types';

export const AGENT_SPECIALTY_OPTIONS: PropertyType[] = [
  'Residential Lot',
  'Farm Lot',
  'Beachfront',
  'Commercial Lot',
  'Hillside Lot',
  'Agricultural Land',
  'Vacant Land',
  'Coastal Land',
];

export const AGENT_APPLICATION_STATUS_META: Record<
  AgentApplicationStatus,
  { label: string; description: string; className: string }
> = {
  pending: {
    label: 'Under review',
    description: 'A KSN administrator is reviewing your application.',
    className: 'border-secondary/30 bg-secondary-container text-on-secondary-container',
  },
  active: {
    label: 'Active advisor',
    description: 'Your agent workspace is active.',
    className: 'border-primary/20 bg-primary-container text-primary',
  },
  rejected: {
    label: 'Changes requested',
    description: 'Review the note below and reapply when you are ready.',
    className: 'border-error/25 bg-error-container text-on-error-container',
  },
  suspended: {
    label: 'Access suspended',
    description: 'Your agent workspace is paused while the review team follows up.',
    className: 'border-warm-sand/60 bg-warm-sand/25 text-on-surface',
  },
  revoked: {
    label: 'Access revoked',
    description: 'This agent account is closed and cannot reapply from this page.',
    className: 'border-error/25 bg-error-container text-on-error-container',
  },
};

export const AGENT_APPLICATION_EVENT_LABELS: Record<AgentApplicationEventAction, string> = {
  submitted: 'Application submitted',
  resubmitted: 'Application resubmitted',
  approved: 'Application approved',
  rejected: 'Changes requested',
  suspended: 'Agent access suspended',
  reinstated: 'Agent access reinstated',
  revoked: 'Agent access revoked',
};

export type AgentReviewAction = 'approve' | 'reject' | 'suspend' | 'reinstate' | 'revoke';

export interface AgentApplicationInput {
  fullName: string;
  phone: string;
  serviceArea: string;
  agencyName: string;
  licenseNumber: string;
  experienceYears: number;
  specialties: PropertyType[];
  motivation: string;
}

const APPLICATION_SELECT = '*, agent_application_events(*)';

export function formatApplicationTimestamp(value?: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function agentApplicationErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to continue.';
  if (/APPLICATION_PENDING/.test(message)) return 'Your application is already under review.';
  if (/ALREADY_AGENT/.test(message)) return 'Your account already has agent access.';
  if (/APPLICATION_LOCKED/.test(message)) {
    return 'This account cannot submit a new application. Contact the KSN review team.';
  }
  if (/INVALID_NAME/.test(message)) return 'Enter your full legal name.';
  if (/INVALID_PHONE/.test(message)) return 'Enter a reachable mobile number.';
  if (/INVALID_SERVICE_AREA/.test(message)) return 'Tell us where you work.';
  if (/INVALID_AGENCY/.test(message)) return 'Keep the agency or brokerage name under 160 characters.';
  if (/INVALID_LICENSE/.test(message)) return 'Keep the licence or accreditation number under 80 characters.';
  if (/INVALID_EXPERIENCE/.test(message)) return 'Years of experience must be between 0 and 80.';
  if (/INVALID_SPECIALTIES/.test(message)) return 'Choose at least one valid property specialty.';
  if (/INVALID_MOTIVATION/.test(message)) return 'Write a little more about why you want to join KSN.';
  if (/FORBIDDEN|SELF_REVIEW_FORBIDDEN/.test(message)) {
    return 'You do not have permission to review this application.';
  }
  if (/APPLICATION_NOT_FOUND/.test(message)) return 'This application no longer exists. Refresh the list.';
  if (/INVALID_ACTION/.test(message)) return 'That review action is not supported.';
  if (/NOTE_REQUIRED/.test(message)) return 'Add a short note (at least 5 characters) for this decision.';
  if (/NOTE_TOO_LONG/.test(message)) return 'Keep the review note under 2,000 characters.';
  if (/INVALID_STATE/.test(message)) {
    return 'This application changed state. Refresh and try again.';
  }
  if (/PROFILE_NOT_FOUND/.test(message)) return 'We could not find the applicant profile.';
  return message || 'Something went wrong. Please try again.';
}

export async function fetchMyAgentApplication(): Promise<AgentApplication | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) return null;

  const { data, error } = await supabase
    .from('agent_applications')
    .select(APPLICATION_SELECT)
    .eq('user_id', authData.user.id)
    .maybeSingle();
  if (error) throw error;
  return data ? toAgentApplication(data as AgentApplicationRow) : null;
}

export async function fetchAllAgentApplications(): Promise<AgentApplication[]> {
  const { data, error } = await supabase
    .from('agent_applications')
    .select(APPLICATION_SELECT)
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as AgentApplicationRow[]).map(toAgentApplication);
}

export interface AdminProfileSummary {
  name: string;
  avatarPath: string | null;
  avatarTone: AvatarTone;
}

export async function fetchAdminProfileDirectory(): Promise<Record<string, AdminProfileSummary>> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, avatar_path, avatar_tone');
  if (error) throw error;
  return Object.fromEntries(
    (
      (data ?? []) as Array<{
        id: string;
        name: string;
        avatar_path: string | null;
        avatar_tone: AvatarTone;
      }>
    ).map((row) => [
      row.id,
      {
        name: row.name,
        avatarPath: row.avatar_path ?? null,
        avatarTone: row.avatar_tone ?? 'forest',
      },
    ]),
  );
}

export async function submitAgentApplication(input: AgentApplicationInput) {
  const { data, error } = await supabase.rpc('submit_agent_application', {
    p_full_name: input.fullName,
    p_phone: input.phone,
    p_service_area: input.serviceArea,
    p_agency_name: input.agencyName,
    p_license_number: input.licenseNumber,
    p_experience_years: input.experienceYears,
    p_specialties: input.specialties,
    p_motivation: input.motivation,
  });
  if (error) throw new Error(agentApplicationErrorMessage(error));
  return toAgentApplication(data as AgentApplicationRow);
}

export async function reviewAgentApplication(
  applicationId: string,
  action: AgentReviewAction,
  note: string,
) {
  const { data, error } = await supabase.rpc('review_agent_application', {
    p_application_id: applicationId,
    p_action: action,
    p_note: note,
  });
  if (error) throw new Error(agentApplicationErrorMessage(error));
  return toAgentApplication(data as AgentApplicationRow);
}
