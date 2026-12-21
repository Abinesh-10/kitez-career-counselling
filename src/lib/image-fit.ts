/** The longest side a profile photo needs; anything bigger is shrunk to this before it is sent. */
export const PHOTO_MAX_SIDE = 1600;

/** A photo already this small is sent exactly as chosen, so it loses no quality. */
export const PHOTO_KEEP_BYTES = 1.5 * 1024 * 1024;

/** The size to draw an image at so its longest side is at most `max`, keeping its shape. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
