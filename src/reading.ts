import type { Answer } from './answer';
import { invite, sendPhoto } from './tester';

// A tester's photo on its way to an answer. It is only in the memory of the open app, and gone after a reload.

/** From the tap to the answer, in milliseconds. The walk ends within 30 seconds. */
const PATIENCE = 29_000;

export type Bad = 'blurred';
export type Trouble = 'cut-off' | 'failed' | 'unopened' | 'not-a-receipt' | 'too-many';
export type Outcome = { answer: Answer } | { bad: Bad } | { trouble: Trouble } | { invite: 'unknown' };

/** `cut` is what was read on a photo that is cut off, until the shopper has decided. */
export const photo: { taken: Blob | null; bad: Bad | null; cut: Answer | null; trouble: Trouble | null } = { taken: null, bad: null, cut: null, trouble: null };

export function forgetPhoto() {
  photo.taken = photo.bad = photo.cut = photo.trouble = null;
}

const isAnswer = (v: any): v is Answer =>
  (v?.shop === null || typeof v?.shop === 'string') && Number.isFinite(v.total) && Number.isFinite(v.newPrices) && typeof v.prices === 'object' && Array.isArray(v.items) &&
  v.items.every((i: any) => typeof i?.line === 'string' && Number.isFinite(i.paid) && Number.isFinite(i.quantity));

/** Sends the photo. Whatever goes wrong becomes an outcome, except when `left` is aborted: then nobody waits for one. */
export async function readPhoto(taken: Blob, left: AbortSignal): Promise<Outcome> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  left.addEventListener('abort', () => stop.abort());
  try {
    const response = await sendPhoto(taken, stop.signal);
    if (response.status === 401) {
      invite.unknown = true;
      return { invite: 'unknown' };
    }
    if (response.status === 429) return { trouble: 'too-many' };
    const said = await response.json();
    if (!response.ok) return { trouble: 'failed' };
    if (said.problem === 'blurred') return { bad: 'blurred' };
    if (said.problem === 'cut-off') return { trouble: 'cut-off' };
    if (said.problem === 'not-a-receipt') return { trouble: 'not-a-receipt' };
    return isAnswer(said) ? { answer: said } : { trouble: 'failed' };
  } catch {
    return { trouble: 'failed' };
  } finally {
    clearTimeout(timer);
  }
}

/** A receipt stays readable at this size, and is quick to send. */
const LONGEST = 2000;

/** A new picture, small enough and upright. Nothing else from the photo goes along, such as where it was taken. */
export function shrink(from: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, LONGEST / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const pen = canvas.getContext('2d')!;
  // Otherwise the small print of a large photo turns jagged
  pen.imageSmoothingQuality = 'high';
  pen.fillStyle = '#FFFFFF';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(from, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('no picture'))), 'image/jpeg', 0.85));
}

/** The same for a photo that was picked. The browser turns it upright. */
export async function shrinkFile(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await shrink(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}
