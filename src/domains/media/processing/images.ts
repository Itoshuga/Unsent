import "server-only";

import { createHash } from "node:crypto";
import sharp from "sharp";

const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_INPUT_DIMENSION = 8192;
const MAX_INPUT_PIXELS = 32_000_000;
const MAX_OUTPUT_DIMENSION = 4096;
const MAX_THUMBNAIL_DIMENSION = 320;
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 256 * 1024;
const MIME_BY_FORMAT = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

export type ImageProcessingErrorCode =
  "invalid_image" | "unsupported_format" | "too_large" | "dimensions_exceeded";

export class ImageProcessingError extends Error {
  constructor(public readonly code: ImageProcessingErrorCode) {
    super(code);
    this.name = "ImageProcessingError";
  }
}

export interface ProcessedStoryImage {
  image: Buffer;
  thumbnail: Buffer;
  sha256: string;
  width: number;
  height: number;
  bytes: number;
  thumbnailBytes: number;
}

function isSupportedFormat(
  format: string,
): format is keyof typeof MIME_BY_FORMAT {
  return Object.hasOwn(MIME_BY_FORMAT, format);
}

// libvips exposes WebP frames through metadata(), but PNG's APNG chunks can be
// ignored by its static decoder. Reject them before flattening an animation.
function rejectAnimatedPng(input: Buffer): void {
  let offset = 8;
  while (offset + 12 <= input.byteLength) {
    const chunkLength = input.readUInt32BE(offset);
    const nextOffset = offset + 12 + chunkLength;
    if (nextOffset > input.byteLength) {
      throw new ImageProcessingError("invalid_image");
    }
    const chunkType = input.toString("ascii", offset + 4, offset + 8);
    if (["acTL", "fcTL", "fdAT"].includes(chunkType)) {
      throw new ImageProcessingError("unsupported_format");
    }
    if (chunkType === "IEND") return;
    offset = nextOffset;
  }
  throw new ImageProcessingError("invalid_image");
}

/** Decode untrusted uploads and return only bounded, metadata-free WebP files. */
export async function processStoryImage(
  bytes: Uint8Array,
  claimedMime: string,
): Promise<ProcessedStoryImage> {
  if (bytes.byteLength > MAX_INPUT_BYTES) {
    throw new ImageProcessingError("too_large");
  }
  if (bytes.byteLength === 0) {
    throw new ImageProcessingError("invalid_image");
  }
  if (!Object.values(MIME_BY_FORMAT).some((mime) => mime === claimedMime)) {
    throw new ImageProcessingError("unsupported_format");
  }

  // Own the input while Sharp is working asynchronously; callers cannot mutate
  // its header between validation and decoding.
  const input = Buffer.from(bytes);
  try {
    const decoder = sharp(input, {
      failOn: "warning",
      limitInputPixels: MAX_INPUT_PIXELS,
    });
    const metadata = await decoder.metadata();
    if (
      !isSupportedFormat(metadata.format) ||
      MIME_BY_FORMAT[metadata.format] !== claimedMime ||
      (metadata.pages ?? 1) !== 1 ||
      metadata.loop !== undefined ||
      metadata.delay !== undefined
    ) {
      throw new ImageProcessingError("unsupported_format");
    }
    if (
      !Number.isSafeInteger(metadata.width) ||
      !Number.isSafeInteger(metadata.height) ||
      metadata.width < 1 ||
      metadata.height < 1
    ) {
      throw new ImageProcessingError("invalid_image");
    }
    if (
      metadata.width > MAX_INPUT_DIMENSION ||
      metadata.height > MAX_INPUT_DIMENSION ||
      metadata.width * metadata.height > MAX_INPUT_PIXELS
    ) {
      throw new ImageProcessingError("dimensions_exceeded");
    }
    if (metadata.format === "png") rejectAnimatedPng(input);

    // Sharp strips EXIF, XMP, IPTC and ICC metadata by default. Auto-orientation
    // bakes the source orientation into pixels before this metadata is removed.
    const normalized = await decoder
      .autoOrient()
      .resize({
        width: MAX_OUTPUT_DIMENSION,
        height: MAX_OUTPUT_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80, effort: 5 })
      .timeout({ seconds: 10 })
      .toBuffer({ resolveWithObject: true });
    if (normalized.data.byteLength > MAX_OUTPUT_BYTES) {
      throw new ImageProcessingError("too_large");
    }
    const thumbnail = await sharp(normalized.data)
      .resize({
        width: MAX_THUMBNAIL_DIMENSION,
        height: MAX_THUMBNAIL_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 74, effort: 4 })
      .timeout({ seconds: 10 })
      .toBuffer();
    if (thumbnail.byteLength > MAX_THUMBNAIL_BYTES) {
      throw new ImageProcessingError("too_large");
    }
    return {
      image: normalized.data,
      thumbnail,
      sha256: createHash("sha256").update(normalized.data).digest("hex"),
      width: normalized.info.width,
      height: normalized.info.height,
      bytes: normalized.data.byteLength,
      thumbnailBytes: thumbnail.byteLength,
    };
  } catch (error) {
    if (error instanceof ImageProcessingError) throw error;
    // Sharp checks this limit while reading the header, before metadata() can
    // return dimensions. Keep that decoder failure within our public contract.
    if (
      error instanceof Error &&
      error.message.includes("Input image exceeds pixel limit")
    ) {
      throw new ImageProcessingError("dimensions_exceeded");
    }
    throw new ImageProcessingError("invalid_image");
  }
}
