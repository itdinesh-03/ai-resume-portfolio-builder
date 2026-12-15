import { isValidProfilePhoto } from "./profile";

const MAX_PDF_HTML_BYTES = 2 * 1024 * 1024;
const PROFILE_PHOTO_SOURCE = /<img\b[^>]*\bsrc="(data:image\/(?:jpeg|png|webp);base64,[^"]+)"/gi;
const PHOTO_SIZES = [
  { maxDimension: 256, quality: 0.8 },
  { maxDimension: 192, quality: 0.7 },
  { maxDimension: 128, quality: 0.6 },
  { maxDimension: 96, quality: 0.5 },
];

const getByteLength = (value: string) => new TextEncoder().encode(value).byteLength;

const loadImage = (source: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read the profile photo for PDF export."));
    image.src = source;
  });

async function compressPhoto(source: string, maxDimension: number, quality: number) {
  const image = await loadImage(source);
  const scale = Math.min(1, maxDimension / image.naturalWidth, maxDimension / image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the profile photo for PDF export.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const compressed = canvas.toDataURL("image/webp", quality);
  if (!isValidProfilePhoto(compressed)) {
    throw new Error("Could not compress the profile photo for PDF export.");
  }
  return compressed;
}

export async function fitResumeHtmlForPdf(html: string) {
  if (getByteLength(html) <= MAX_PDF_HTML_BYTES) return html;

  const photoSources = [...new Set(Array.from(html.matchAll(PROFILE_PHOTO_SOURCE), (match) => match[1]))];
  if (!photoSources.length) {
    throw new Error("Resume content exceeds the 2 MB PDF export limit. Reduce the resume content and try again.");
  }

  let optimizedHtml = html;
  for (const source of photoSources) {
    if (!isValidProfilePhoto(source)) continue;
    let previousSource = source;
    for (const { maxDimension, quality } of PHOTO_SIZES) {
      const compressed = await compressPhoto(source, maxDimension, quality);
      optimizedHtml = optimizedHtml.split(previousSource).join(compressed);
      previousSource = compressed;
      if (getByteLength(optimizedHtml) <= MAX_PDF_HTML_BYTES) return optimizedHtml;
    }
  }

  throw new Error("Resume content still exceeds the 2 MB PDF export limit after compressing its photo.");
}
