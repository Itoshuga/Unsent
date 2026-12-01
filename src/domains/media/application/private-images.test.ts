import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/infrastructure/supabase/media-admin", () => ({
  createMediaAdmin: vi.fn(),
}));
vi.mock("../processing/images", () => ({ processStoryImage: vi.fn() }));
import { createMediaAdmin } from "@/infrastructure/supabase/media-admin";
import { processStoryImage } from "../processing/images";
import { uploadStoryImage, deleteStory } from "./private-images";

const assetId = "53ce3c27-c993-42a3-89a9-c360f857c123";
const details = {
  label: "Cover",
  altText: "A green field",
  rightsBasis: "original" as const,
  source: "",
};
function adapter(state: "ready" | "deleting" | null, uploadFailure = false) {
  const storage = {
    upload: vi.fn(async () => ({
      error: uploadFailure ? { statusCode: "503" } : null,
    })),
    remove: vi.fn(async () => ({ error: null })),
  };
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => ({
      error: null,
      data: state ? { state } : null,
    })),
  };
  const admin = {
    storage: { from: () => storage },
    from: () => query,
    rpc: vi.fn(async (name: string) =>
      name === "begin_story_image"
        ? {
            error: null,
            data: {
              assetId,
              state: "pending",
              imagePath: "owner/object/image.webp",
              thumbnailPath: "owner/object/thumbnail.webp",
            },
          }
        : {
            error: { code: "57014", message: "request interrupted" },
            data: null,
          },
    ),
  };
  vi.mocked(createMediaAdmin).mockReturnValue(
    admin as unknown as ReturnType<typeof createMediaAdmin>,
  );
  return { admin, storage };
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(processStoryImage).mockResolvedValue({
    image: Buffer.from("webp"),
    thumbnail: Buffer.from("thumb"),
    sha256: "a".repeat(64),
    width: 1,
    height: 1,
    bytes: 4,
    thumbnailBytes: 5,
  });
});
describe("image transfer failure recovery", () => {
  it("keeps already committed files when the finalization response is lost", async () => {
    const { storage } = adapter("ready");
    await expect(
      uploadStoryImage(
        "actor",
        "story",
        "command",
        1,
        details,
        new File(["input"], "cover.png", { type: "image/png" }),
      ),
    ).rejects.toMatchObject({ code: "unavailable" });
    expect(storage.remove).not.toHaveBeenCalled();
  });
  it("removes its known immutable paths if deletion won during a transfer", async () => {
    const { storage } = adapter(null, true);
    await expect(
      uploadStoryImage(
        "actor",
        "story",
        "command",
        1,
        details,
        new File(["input"], "cover.png", { type: "image/png" }),
      ),
    ).rejects.toMatchObject({ code: "media_pending" });
    expect(storage.remove).toHaveBeenCalledWith([
      "owner/object/image.webp",
      "owner/object/thumbnail.webp",
    ]);
  });
  it("reports cleanup as pending after story retirement if the media service is unavailable", async () => {
    vi.mocked(createMediaAdmin).mockImplementation(() => {
      throw new Error("offline");
    });
    const client = {
      rpc: async () => ({
        data: { storyId: "story", revision: 2 },
        error: null,
      }),
    };
    await expect(
      deleteStory(
        client as unknown as Parameters<typeof deleteStory>[0],
        "actor",
        "story",
        "command",
        1,
      ),
    ).rejects.toMatchObject({ code: "media_pending" });
  });
});
