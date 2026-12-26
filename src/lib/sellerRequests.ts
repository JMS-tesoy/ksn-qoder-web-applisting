import { supabase } from './supabase';
import { errorMessage } from './db';

export type SellerRequestStatus = 'new' | 'contacted' | 'closed';

export interface SellerRequest {
  id: string;
  userId: string | null;
  name: string;
  phone: string;
  city: string;
  landType: string;
  areaText: string;
  notes: string;
  status: SellerRequestStatus;
  handledBy: string | null;
  handledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SellerRequestRow {
  id: string;
  user_id: string | null;
  name: string;
  phone: string;
  city: string;
  land_type: string;
  area_text: string;
  notes: string;
  status: SellerRequestStatus;
  handled_by: string | null;
  handled_at: string | null;
  created_at: string;
  updated_at: string;
}

function toSellerRequest(row: SellerRequestRow): SellerRequest {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    phone: row.phone,
    city: row.city,
    landType: row.land_type,
    areaText: row.area_text,
    notes: row.notes,
    status: row.status,
    handledBy: row.handled_by,
    handledAt: row.handled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sellerRequestErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to continue.';
  if (/ADMIN_REQUIRED/.test(message) || /permission denied/i.test(message)) {
    return 'Only KSN admins can manage land requests.';
  }
  if (/INVALID_NAME/.test(message)) return 'Enter your full name (at least 2 characters).';
  if (/INVALID_PHONE/.test(message)) return 'Enter a valid mobile number.';
  if (/INVALID_CITY/.test(message)) return 'Choose your location.';
  if (/INVALID_LAND_TYPE/.test(message)) return 'Choose the land type.';
  if (/INVALID_AREA/.test(message)) return 'Enter the approximate land area.';
  if (/INVALID_NOTES/.test(message)) return 'Keep the notes under 500 characters.';
  if (/REQUEST_NOT_FOUND/.test(message)) {
    return 'That request no longer exists. Refresh the list.';
  }
  if (/INVALID_STATUS/.test(message)) return 'Choose a valid request status.';
  return message || 'Something went wrong. Please try again.';
}

export async function submitSellerRequest(input: {
  name: string;
  phone: string;
  city: string;
  landType: string;
  area: string;
  notes: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('submit_seller_request', {
    p_name: input.name.trim(),
    p_phone: input.phone.trim(),
    p_city: input.city.trim(),
    p_land_type: input.landType.trim(),
    p_area: input.area.trim(),
    p_notes: input.notes.trim(),
  });
  if (error) throw new Error(sellerRequestErrorMessage(error));
  return data as string;
}

export async function fetchSellerRequests(): Promise<SellerRequest[]> {
  const { data, error } = await supabase
    .from('seller_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(sellerRequestErrorMessage(error));
  return ((data ?? []) as SellerRequestRow[]).map(toSellerRequest);
}

export async function updateSellerRequestStatus(
  requestId: string,
  status: SellerRequestStatus,
): Promise<SellerRequest> {
  const { data, error } = await supabase.rpc('update_seller_request', {
    p_request_id: requestId,
    p_status: status,
  });
  if (error) throw new Error(sellerRequestErrorMessage(error));
  return toSellerRequest(data as SellerRequestRow);
}
