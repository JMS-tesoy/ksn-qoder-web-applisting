import { supabase } from './supabase';
import type { AgentVerificationRow } from './db';

export const VERIFICATION_BUCKET = 'verification-docs';
export const VERIFICATION_DOC_MAX_BYTES = 5 * 1024 * 1024;
export const VERIFICATION_DOC_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
export const VERIFICATION_DOC_HINT = 'JPEG, PNG, WebP, or PDF, up to 5 MB.';

type VerificationMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

const EXTENSION_BY_MIME: Record<VerificationMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

const PATH_PATTERN =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$/;

function detectMime(bytes: Uint8Array): VerificationMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return 'application/pdf';
  }
  return null;
}

async function validateFile(file: File): Promise<VerificationMime> {
  if (file.size === 0) {
    throw new Error('That file is empty. Choose a JPEG, PNG, WebP, or PDF document.');
  }
  if (file.size > VERIFICATION_DOC_MAX_BYTES) {
    throw new Error('That file is larger than 5 MB. Choose a smaller document.');
  }
  const mime = detectMime(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!mime) {
    throw new Error('Choose a JPEG, PNG, WebP, or PDF document.');
  }
  return mime;
}

function newDocPath(ownerId: string, mime: VerificationMime) {
  return `${ownerId.toLowerCase()}/${crypto.randomUUID()}.${EXTENSION_BY_MIME[mime]}`;
}

function ownsDocPath(path: string, ownerId: string) {
  const match = PATH_PATTERN.exec(path);
  return Boolean(match && match[1] === ownerId.toLowerCase());
}

export async function removeVerificationObject(
  ownerId: string,
  path: string | null | undefined,
): Promise<void> {
  if (!path || !ownsDocPath(path, ownerId)) return;
  try {
    await supabase.storage.from(VERIFICATION_BUCKET).remove([path]);
  } catch {
    // Cleanup is best-effort; the RPC pointer is the source of truth.
  }
}

export async function uploadVerificationDocument(
  ownerId: string,
  doc: string,
  file: File,
): Promise<{ row: AgentVerificationRow; storagePath: string; name: string }> {
  const mime = await validateFile(file);
  const storagePath = newDocPath(ownerId, mime);
  const { error: uploadError } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '300',
      contentType: mime,
      upsert: false,
    });
  if (uploadError) {
    if (
      uploadError.statusCode === '413' ||
      /maximum allowed size|too large/i.test(uploadError.message)
    ) {
      throw new Error('That file is larger than the 5 MB upload limit.');
    }
    throw new Error('We could not upload that document. Check your connection and try again.');
  }

  const name = file.name.trim().slice(0, 160);
  const { data, error } = await supabase.rpc('set_verification_document', {
    p_doc: doc,
    p_path: storagePath,
    p_name: name,
  });
  if (error) {
    await removeVerificationObject(ownerId, storagePath);
    throw new Error(error.message);
  }
  return {
    row: data as AgentVerificationRow,
    storagePath,
    name,
  };
}

export async function removeVerificationDocument(doc: string): Promise<AgentVerificationRow> {
  const { data, error } = await supabase.rpc('set_verification_document', {
    p_doc: doc,
    p_path: null,
    p_name: null,
  });
  if (error) throw new Error(error.message);
  return data as AgentVerificationRow;
}

export async function verificationDocSignedUrl(path: string): Promise<string | null> {
  if (!PATH_PATTERN.test(path)) return null;
  const { data, error } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .createSignedUrl(path, 600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
