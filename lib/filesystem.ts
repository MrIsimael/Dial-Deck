import {
  documentDirectory,
  copyAsync,
  makeDirectoryAsync,
  deleteAsync,
  getInfoAsync,
} from 'expo-file-system/legacy';

export const WATCH_PHOTOS_DIR = 'watch-photos/';

function randomToken(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function ensureWatchPhotosDir(): Promise<string> {
  const docDir = documentDirectory;
  if (!docDir) {
    throw new Error('FileSystem.documentDirectory is not available');
  }
  const target = `${docDir}${WATCH_PHOTOS_DIR}`;
  try {
    await makeDirectoryAsync(target, { intermediates: true });
  } catch {
    // directory likely exists already
  }
  return target;
}

export function isPersistedWatchPhoto(uri: string): boolean {
  const docDir = documentDirectory;
  if (!docDir) return false;
  return uri.startsWith(`${docDir}${WATCH_PHOTOS_DIR}`);
}

export async function persistImage(sourceUri: string): Promise<string> {
  const dir = await ensureWatchPhotosDir();
  const filename = `img-${Date.now()}-${randomToken(6)}.jpg`;
  const destination = `${dir}${filename}`;
  try {
    await copyAsync({ from: sourceUri, to: destination });
    return destination;
  } catch (err) {
    // Fallback: if copy fails, return the original URI so the user still has the photo
    return sourceUri;
  }
}

export async function deletePersistedImage(absUri: string): Promise<void> {
  if (!isPersistedWatchPhoto(absUri)) return;
  try {
    const info = await getInfoAsync(absUri);
    if (info.exists) {
      await deleteAsync(absUri, { idempotent: true });
    }
  } catch {
    // best-effort; do not propagate
  }
}
