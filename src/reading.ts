import type { Answer, ShelfAnswer } from './answer';
import { invite, sendPhoto, sendShelf, sendShop } from './tester';

// A tester's photo on its way to an answer. It is only in the memory of the open app, and gone after a reload.

/** From the tap to the answer, in milliseconds. The walk ends within 30 seconds. */
const PATIENCE = 29_000;

/** A photo of a shelf that brings nothing, and why. The server says it in the same words. */
export const SHELF_TROUBLES = ['too-many-labels', 'no-size', 'no-price', 'no-name', 'unreadable'] as const;
export type ShelfTrouble = (typeof SHELF_TROUBLES)[number];
export type Trouble = 'blurred' | 'cut-off' | 'failed' | 'unopened' | 'not-a-receipt' | 'too-many' | ShelfTrouble;
/** What the server says in the same words when a photo brings nothing. */
const NOTHING = ['blurred', 'cut-off', 'not-a-receipt', ...SHELF_TROUBLES] as const;
export type Failed = { trouble: Trouble } | { invite: 'unknown' };
export type Outcome = { answer: Answer } | Failed;

/** `ofShelf` is there for a photo of a shelf. */
export const photo: { taken: Blob | null; trouble: Trouble | null; ofShelf?: true } = { taken: null, trouble: null };

export function forgetPhoto() {
  photo.taken = photo.trouble = null;
  delete photo.ofShelf;
}

const isAnswer = (v: any): v is Answer =>
  (v?.shop === null || typeof v?.shop === 'string') && Number.isFinite(v.total) && Number.isFinite(v.newPrices) && typeof v.prices === 'object' && Array.isArray(v.items) &&
  v.items.every((i: any) => typeof i?.line === 'string' && Number.isFinite(i.paid) && Number.isFinite(i.quantity));

const isShelf = (v: any): v is ShelfAnswer =>
  typeof v?.shop === 'string' && typeof v.place === 'string' && Number.isFinite(v.added) && typeof v.prices === 'object' && Array.isArray(v.items) &&
  v.items.every((i: any) => typeof i?.product === 'string' && Number.isFinite(i.price));

/** Asks the server. Whatever goes wrong becomes an outcome, except when `left` is aborted: then nobody waits for one. */
async function asked<T>(send: (signal: AbortSignal) => Promise<Response>, understand: (said: any) => T | null, left: AbortSignal, patience = PATIENCE): Promise<T | Failed> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), patience);
  left.addEventListener('abort', () => stop.abort());
  try {
    const response = await send(stop.signal);
    if (response.status === 401) {
      invite.unknown = true;
      return { invite: 'unknown' };
    }
    if (response.status === 429) return { trouble: 'too-many' };
    const said = await response.json();
    if (!response.ok) return { trouble: 'failed' };
    const trouble = NOTHING.find(one => one === said.problem);
    return trouble ? { trouble } : understand(said) ?? { trouble: 'failed' };
  } catch {
    return { trouble: 'failed' };
  } finally {
    clearTimeout(timer);
  }
}

/** Sends the photo of a receipt. */
export const readPhoto = (taken: Blob, left: AbortSignal): Promise<Outcome> =>
  asked<Outcome>(signal => sendPhoto(taken, signal), said => (isAnswer(said) ? { answer: said } : null), left);

/** What the server read on a shelf waits there under this name until it gets the shop. */
export interface ShelfRead {
  waiting: string;
  /** What is left of the patience, in milliseconds. The time that somebody takes to type does not count. */
  patience: number;
}
export function readShelf(taken: Blob, left: AbortSignal): Promise<ShelfRead | Failed> {
  const started = performance.now();
  return asked<ShelfRead>(signal => sendShelf(taken, signal), ({ waiting }) => (typeof waiting === 'string' ? { waiting, patience: PATIENCE - (performance.now() - started) } : null), left);
}
/** With the shop come the answer and the prices. Aborting it in time saves nothing, so that another shop can follow. */
export const nameShop = ({ waiting, patience }: ShelfRead, line: string, left: AbortSignal): Promise<{ shelf: ShelfAnswer } | Failed> =>
  asked<{ shelf: ShelfAnswer }>(signal => sendShop(waiting, line, signal), said => (isShelf(said) ? { shelf: said } : null), left, patience);

/** A receipt stays readable at this size, and is quick to send. */
const LONGEST = 2000;

/** A new picture, small enough and upright. Nothing else from the photo goes along, such as where it was taken. */
function shrink(from: CanvasImageSource, width: number, height: number): Promise<Blob> {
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
