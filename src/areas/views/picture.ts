// A small copy of a picture: drawn again on this device, so location and camera data stay behind (FR-VIS-01).
export const MAX_BYTES = 200 * 1024;
export interface Copy { mime: string; b64: string; w: number; h: number }
export class PictureError extends Error {}
const blobOf = (c: HTMLCanvasElement, q: number): Promise<Blob | null> => new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
export async function smallCopy(file: Blob): Promise<Copy> {
  let bmp: ImageBitmap; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new PictureError("This picture can't be read here. Try a JPEG or PNG."); }
  try {
    for (let side = 1280; side >= 160; side = Math.round(side * 0.75)) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
      for (const q of [0.85, 0.7, 0.55]) { const b = await blobOf(c, q); if (b && b.type === 'image/jpeg' && b.size <= MAX_BYTES) { const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return { mime: 'image/jpeg', b64: btoa(s), w, h }; } }
    }
  } finally { bmp.close(); }
  throw new PictureError('This picture could not be made small enough.');
}
