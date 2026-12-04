/**
 * Clinic logo files. Raster only: SVG can carry script and the public bucket would
 * serve it from the storage origin, and the iOS app draws logos with UIImage.
 */
export const MAX_LOGO_BYTES = 800 * 1024;

export type LogoType = { ext: "png" | "jpg" | "webp"; contentType: string };

/** Detects the format from the file's first bytes; the browser-supplied type is not trusted. */
export function sniffLogo(bytes: Uint8Array): LogoType | null {
  const at = (i: number, ...sig: number[]) => sig.every((b, k) => bytes[i + k] === b);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { ext: "png", contentType: "image/png" };
  if (at(0, 0xff, 0xd8, 0xff)) return { ext: "jpg", contentType: "image/jpeg" };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { ext: "webp", contentType: "image/webp" };
  return null;
}
