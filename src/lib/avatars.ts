import { supabase } from './supabase';

export const AVATAR_BUCKET = 'avatars';
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_SIZE = 512;
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';

const AVATAR_MAX_DIMENSION = 8192;
const AVATAR_MAX_PIXELS = 40_000_000;
const AVATAR_PATH_PATTERN =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(webp|jpg|png)$/;

type AvatarMime = 'image/jpeg' | 'image/png' | 'image/webp';

export type AvatarErrorCode =
  | 'empty'
  | 'too-large'
  | 'unsupported'
  | 'corrupt'
  | 'dimensions'
  | 'encode'
  | 'busy'
  | 'upload'
  | 'profile';

export class AvatarError extends Error {
  code: AvatarErrorCode;

  constructor(code: AvatarErrorCode, message: string) {
    super(message);
    this.name = 'AvatarError';
    this.code = code;
  }
}

export interface PreparedAvatar {
  blob: Blob;
  previewUrl: string;
  originalName: string;
}

function detectImageMime(bytes: Uint8Array): AvatarMime | null {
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
  return null;
}

async function encodeSquareAvatar(bitmap: ImageBitmap): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new AvatarError('encode', 'This browser could not prepare that image. Try another photo.');
  }

  const side = Math.min(bitmap.width, bitmap.height);
  const sourceX = (bitmap.width - side) / 2;
  const sourceY = (bitmap.height - side) / 2;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, sourceX, sourceY, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', 0.86);
  });
  if (!blob || blob.type !== 'image/webp' || blob.size === 0) {
    throw new AvatarError(
      'encode',
      'This browser could not prepare a WebP photo. Try a current browser or another image.',
    );
  }
  return blob;
}

export async function prepareAvatar(file: File): Promise<PreparedAvatar> {
  if (file.size === 0) {
    throw new AvatarError('empty', 'That file is empty. Choose a JPEG, PNG, or WebP photo.');
  }
  if (file.size > AVATAR_MAX_BYTES) {
    throw new AvatarError('too-large', 'That photo is larger than 5 MB. Choose a smaller image.');
  }

  const mime = detectImageMime(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!mime) {
    throw new AvatarError('unsupported', 'Choose a JPEG, PNG, or WebP photo.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new AvatarError(
      'corrupt',
      'We could not read that image. Choose a different JPEG, PNG, or WebP photo.',
    );
  }

  try {
    const { width, height } = bitmap;
    if (
      width <= 0 ||
      height <= 0 ||
      width > AVATAR_MAX_DIMENSION ||
      height > AVATAR_MAX_DIMENSION ||
      width * height > AVATAR_MAX_PIXELS
    ) {
      throw new AvatarError(
        'dimensions',
        'That image is too large to process. Choose one under 8192 pixels per side.',
      );
    }

    const blob = await encodeSquareAvatar(bitmap);
    if (blob.size > AVATAR_MAX_BYTES) {
      throw new AvatarError('too-large', 'That processed photo is larger than 5 MB.');
    }

    return {
      blob,
      previewUrl: URL.createObjectURL(blob),
      originalName: file.name,
    };
  } finally {
    bitmap.close();
  }
}

export function disposeAvatarPreview(previewUrl: string | null | undefined) {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
}

export function avatarPublicUrl(path: string | null | undefined): string | undefined {
  if (!path || !AVATAR_PATH_PATTERN.test(path)) return undefined;
  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
}

function ownsAvatarPath(path: string, ownerId: string) {
  const match = AVATAR_PATH_PATTERN.exec(path);
  return Boolean(match && match[1] === ownerId.toLowerCase());
}

function newAvatarPath(ownerId: string) {
  return `${ownerId.toLowerCase()}/${crypto.randomUUID()}.webp`;
}

export async function uploadAvatar(ownerId: string, prepared: PreparedAvatar): Promise<string> {
  const path = newAvatarPath(ownerId);
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, prepared.blob, {
    // Short TTL limits stale CDN copies after the object is replaced or removed.
    cacheControl: '300',
    contentType: 'image/webp',
    upsert: false,
  });
  if (error) {
    if (error.statusCode === '413' || /maximum allowed size|too large/i.test(error.message)) {
      throw new AvatarError('upload', 'That photo is larger than the 5 MB upload limit.');
    }
    throw new AvatarError(
      'upload',
      'We could not upload that photo. Check your connection and try again.',
    );
  }
  return path;
}

export async function setAvatarPointer(path: string | null): Promise<string | null> {
  const { data, error } = await supabase.rpc('set_my_avatar', { p_path: path });
  if (error) {
    if (error.code === '42501') {
      throw new AvatarError('profile', 'You can only use a photo uploaded to your own account.');
    }
    throw new AvatarError(
      'profile',
      'We could not update your profile photo. Please try again.',
    );
  }
  return typeof data === 'string' ? data : null;
}

export async function removeAvatarObject(path: string | null, ownerId: string): Promise<void> {
  if (!path || !ownsAvatarPath(path, ownerId)) return;
  try {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
  } catch {
    // Cleanup is best-effort after the profile pointer has already changed.
  }
}
