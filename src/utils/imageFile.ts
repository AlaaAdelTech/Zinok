/**
 * @file src/utils/imageFile.ts
 * @description Bounded image intake for anything that ends up in persisted state.
 *
 * Why this exists: uploaded images were stored as raw `FileReader.readAsDataURL` output —
 * a single 1024×1024 JPEG arrived at ~600 KB, and base64 adds ~33 % on top. Because the whole
 * workspace is persisted to `localStorage` (5 MB per origin), two or three uploads were enough
 * to trip `QuotaExceededError` and silently drop every subsequent write.
 *
 * Every image that is persisted now passes through `compressImageFile`, which downscales to a
 * bounded edge and re-encodes to WebP, and refuses anything that still exceeds the byte budget.
 */

/** Byte budget for a single persisted image, measured on the data URL string. */
export const MAX_PERSISTED_IMAGE_BYTES = 400_000;

const DEFAULT_MAX_EDGE = 1024;
const QUALITY_STEPS = [0.82, 0.7, 0.58, 0.45];
const EDGE_STEPS = [1024, 768, 512];

export interface CompressedImage {
  dataUrl: string;
  /** Length of the data URL string, which is what `localStorage` actually stores. */
  bytes: number;
  width: number;
  height: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image_decode_failed'));
    };
    img.src = url;
  });
}

function drawToCanvas(img: HTMLImageElement, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, width, height };
}

/**
 * Downscales and re-encodes an image file.
 * @returns `null` when the file is not a decodable image, or when it cannot be squeezed under
 *          `MAX_PERSISTED_IMAGE_BYTES` — callers must surface that as a rejection, not store it.
 */
export async function compressImageFile(
  file: File,
  options: { maxEdge?: number; maxBytes?: number } = {}
): Promise<CompressedImage | null> {
  const maxBytes = options.maxBytes ?? MAX_PERSISTED_IMAGE_BYTES;
  const maxEdge = options.maxEdge ?? DEFAULT_MAX_EDGE;

  if (!file.type.startsWith('image/')) return null;

  let img: HTMLImageElement;
  try {
    img = await loadImageElement(file);
  } catch {
    return null;
  }

  const edges = [maxEdge, ...EDGE_STEPS.filter((edge) => edge < maxEdge)];

  for (const edge of edges) {
    const drawn = drawToCanvas(img, edge);
    if (!drawn) return null;

    for (const quality of QUALITY_STEPS) {
      // WebP first: roughly a third the size of JPEG at equal perceived quality.
      let dataUrl = drawn.canvas.toDataURL('image/webp', quality);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = drawn.canvas.toDataURL('image/jpeg', quality);
      }
      if (!dataUrl.startsWith('data:image/')) continue;
      if (dataUrl.length <= maxBytes) {
        return { dataUrl, bytes: dataUrl.length, width: drawn.width, height: drawn.height };
      }
    }
  }

  return null;
}
