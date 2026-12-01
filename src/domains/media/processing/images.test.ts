import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { ImageProcessingError, processStoryImage } from "./images";

vi.mock("server-only", () => ({}));

function solidImage(width = 48, height = 24) {
  return sharp({
    create: { width, height, channels: 3, background: "#d75c42" },
  });
}

function pngChunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(data.byteLength + 12);
  chunk.writeUInt32BE(data.byteLength, 0);
  chunk.write(type, 4, 4, "ascii");
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.byteLength - 4);
  return chunk;
}

// A valid one-frame APNG still has animation semantics. Build it from our own
// PNG instead of keeping a third-party binary fixture in the repository.
async function animatedPng(): Promise<Buffer> {
  const image = await solidImage().png().toBuffer();
  const control = Buffer.alloc(8);
  control.writeUInt32BE(1, 0);
  const frame = Buffer.alloc(26);
  frame.writeUInt32BE(48, 4);
  frame.writeUInt32BE(24, 8);
  frame.writeUInt16BE(1, 20);
  frame.writeUInt16BE(10, 22);
  return Buffer.concat([
    image.subarray(0, 33),
    pngChunk("acTL", control),
    pngChunk("fcTL", frame),
    image.subarray(33),
  ]);
}

describe("server story image processing", () => {
  it.each(["jpeg", "png", "webp"] as const)(
    "decodes a real %s and returns bounded WebP files with an exact checksum",
    async (format) => {
      const source = await solidImage().toFormat(format).toBuffer();
      const result = await processStoryImage(source, `image/${format}`);
      const [image, thumbnail] = await Promise.all([
        sharp(result.image).metadata(),
        sharp(result.thumbnail).metadata(),
      ]);
      expect(image).toMatchObject({ format: "webp", width: 48, height: 24 });
      expect(thumbnail).toMatchObject({
        format: "webp",
        width: 48,
        height: 24,
      });
      expect(result).toMatchObject({
        width: 48,
        height: 24,
        bytes: result.image.byteLength,
        thumbnailBytes: result.thumbnail.byteLength,
        sha256: createHash("sha256").update(result.image).digest("hex"),
      });
    },
  );

  it("resizes within 4096px and produces a proportional 320px thumbnail", async () => {
    const source = await solidImage(5000, 200).png().toBuffer();
    const result = await processStoryImage(source, "image/png");
    expect(result).toMatchObject({ width: 4096, height: 164 });
    expect(await sharp(result.thumbnail).metadata()).toMatchObject({
      width: 320,
      height: 13,
    });
  });

  it("bakes EXIF orientation into pixels and strips private metadata", async () => {
    const source = await solidImage(48, 24)
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExifMerge({ IFD0: { Artist: "Private author" } })
      .toBuffer();
    expect(await sharp(source).metadata()).toMatchObject({ orientation: 6 });
    const result = await processStoryImage(source, "image/jpeg");
    for (const output of [result.image, result.thumbnail]) {
      const metadata = await sharp(output).metadata();
      expect(metadata).toMatchObject({ width: 24, height: 48 });
      expect(metadata.orientation).toBeUndefined();
      expect(metadata.exif).toBeUndefined();
      expect(metadata.icc).toBeUndefined();
      expect(metadata.xmp).toBeUndefined();
      expect(metadata.iptc).toBeUndefined();
    }
  });

  it("deduplicates normalized pixels despite differing source metadata", async () => {
    const sources = await Promise.all(
      ["First private description", "Second private description"].map(
        (description) =>
          solidImage()
            .png()
            .withExif({ IFD0: { ImageDescription: description } })
            .toBuffer(),
      ),
    );
    expect(sources[0]).not.toEqual(sources[1]);
    const first = await processStoryImage(sources[0]!, "image/png");
    const second = await processStoryImage(sources[1]!, "image/png");
    const repeated = await processStoryImage(sources[0]!, "image/png");
    expect(first.sha256).toBe(second.sha256);
    expect(first.image).toEqual(second.image);
    expect(first.sha256).toBe(repeated.sha256);
    expect(first.thumbnail).toEqual(repeated.thumbnail);
  });

  it("preserves image transparency", async () => {
    const source = await sharp({
      create: {
        width: 16,
        height: 8,
        channels: 4,
        background: { r: 120, g: 40, b: 80, alpha: 0.5 },
      },
    })
      .png()
      .toBuffer();
    const result = await processStoryImage(source, "image/png");
    expect(await sharp(result.image).metadata()).toMatchObject({
      hasAlpha: true,
    });
  });

  it("rejects a MIME that disagrees with the decoded image", async () => {
    const source = await solidImage().png().toBuffer();
    await expect(processStoryImage(source, "image/jpeg")).rejects.toMatchObject(
      {
        code: "unsupported_format",
      },
    );
    await expect(
      processStoryImage(source, "application/octet-stream"),
    ).rejects.toMatchObject({ code: "unsupported_format" });
  });

  it("rejects SVG and GIF content even when presented as PNG", async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1"/></svg>',
    );
    const gif = await solidImage().gif().toBuffer();
    for (const source of [svg, gif]) {
      await expect(
        processStoryImage(source, "image/png"),
      ).rejects.toMatchObject({
        code: "unsupported_format",
      });
    }
  });

  it.each([
    ["empty input", Buffer.alloc(0)],
    ["unknown bytes", Buffer.from([1, 2, 3, 4])],
    ["HTML", Buffer.from("<!doctype html><script>alert(1)</script>")],
  ])(
    "rejects %s without exposing decoder internals",
    async (_label, source) => {
      await expect(processStoryImage(source, "image/png")).rejects.toEqual(
        new ImageProcessingError("invalid_image"),
      );
    },
  );

  it.each(["jpeg", "png", "webp"] as const)(
    "rejects a truncated %s instead of retaining a partial image",
    async (format) => {
      const source = await solidImage().toFormat(format).toBuffer();
      const truncated = source.subarray(0, source.byteLength - 12);
      await expect(
        processStoryImage(truncated, `image/${format}`),
      ).rejects.toMatchObject({ code: "invalid_image" });
    },
  );

  it("rejects uploads larger than 10 MiB before decoding", async () => {
    await expect(
      processStoryImage(new Uint8Array(10 * 1024 * 1024 + 1), "image/png"),
    ).rejects.toMatchObject({ code: "too_large" });
  });

  it.each([
    [8193, 1],
    [1, 8193],
  ])("rejects dimensions %sx%s", async (width, height) => {
    const source = await solidImage(width, height).png().toBuffer();
    await expect(processStoryImage(source, "image/png")).rejects.toMatchObject({
      code: "dimensions_exceeded",
    });
  });

  it("enforces the 32M pixel ceiling independently of each side", async () => {
    const source = await solidImage(8192, 4096).png().toBuffer();
    await expect(processStoryImage(source, "image/png")).rejects.toMatchObject({
      code: "dimensions_exceeded",
    });
  });

  it("rejects a genuine multi-frame WebP instead of taking its first frame", async () => {
    const frames = Buffer.concat([Buffer.alloc(12), Buffer.alloc(12, 255)]);
    const source = await sharp(frames, {
      raw: { width: 2, height: 4, channels: 3, pageHeight: 2 },
    })
      .webp({ loop: 0, delay: [100, 100] })
      .toBuffer();
    expect((await sharp(source).metadata()).pages).toBe(2);
    await expect(processStoryImage(source, "image/webp")).rejects.toMatchObject(
      {
        code: "unsupported_format",
      },
    );
  });

  it("rejects APNG even when the PNG decoder reports only a static frame", async () => {
    const source = await animatedPng();
    expect(await sharp(source).metadata()).toMatchObject({
      format: "png",
      width: 48,
      height: 24,
    });
    await expect(processStoryImage(source, "image/png")).rejects.toMatchObject({
      code: "unsupported_format",
    });
  });
});
