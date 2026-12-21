/** The longest side a profile photo needs; anything bigger is shrunk to this before it is sent. */
export const PHOTO_MAX_SIDE = 2000;

/** The size to draw an image at so its longest side is at most `max`, keeping its shape. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
