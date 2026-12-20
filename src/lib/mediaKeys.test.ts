import { describe, expect, it } from "vitest";
import { allowedUploadType, checkMediaKeys, ownsKey, safeFilename } from "./mediaKeys";

const resolve = async (host: string) => (host === "cdn.example.com" ? ["93.184.216.34"] : ["10.1.2.3"]);

describe("storage keys stay inside their workspace", () => {
  it("accepts this workspace's own keys", () => {
    expect(ownsKey("ws1/abc123-photo.webp", "ws1")).toBe(true);
  });
  it("refuses another workspace's key, look-alike prefixes and path tricks", () => {
    expect(ownsKey("ws2/abc-photo.webp", "ws1")).toBe(false);
    expect(ownsKey("ws10/abc-photo.webp", "ws1")).toBe(false);
    expect(ownsKey("ws1/../ws2/abc.webp", "ws1")).toBe(false);
    expect(ownsKey("ws1\\abc.webp", "ws1")).toBe(false);
    expect(ownsKey("ws1/", "ws1")).toBe(false);
    expect(ownsKey("anything", "")).toBe(false);
  });
});

describe("upload names and types", () => {
  it("cleans file names so they can't add folders or break a page", () => {
    expect(safeFilename("../../ws2/x.webp")).toBe("x.webp");
    expect(safeFilename(`a"><img src=x onerror=alert(1)>.webp`)).not.toMatch(/[<>"' ]/);
    expect(safeFilename("")).toBe("file");
    expect(safeFilename("x".repeat(300) + ".png").length).toBeLessThanOrEqual(80);
  });
  it("takes ordinary images and videos only", () => {
    expect(allowedUploadType("image", "image/webp")).toBe(true);
    expect(allowedUploadType("image", "image/png; charset=binary")).toBe(true);
    expect(allowedUploadType("image", "image/svg+xml")).toBe(false);
    expect(allowedUploadType("image", "text/html")).toBe(false);
    expect(allowedUploadType("video", "video/mp4")).toBe(true);
    expect(allowedUploadType("video", "image/png")).toBe(false);
  });
});

describe("checkMediaKeys (what a post may attach)", () => {
  it("accepts own files and public links", async () => {
    await expect(checkMediaKeys(["ws1/a-photo.webp", "https://cdn.example.com/v.mp4"], "ws1", { resolve })).resolves.toBeUndefined();
    await expect(checkMediaKeys(undefined, "ws1", { resolve })).resolves.toBeUndefined();
  });
  it("refuses another workspace's file", async () => {
    await expect(checkMediaKeys(["ws2/a-photo.webp"], "ws1", { resolve })).rejects.toMatchObject({ status: 400 });
  });
  it("refuses a link to a private address", async () => {
    await expect(checkMediaKeys(["http://169.254.169.254/latest/meta-data/"], "ws1", { resolve })).rejects.toMatchObject({ status: 400 });
    await expect(checkMediaKeys(["https://internal.example.com/x.png"], "ws1", { resolve })).rejects.toMatchObject({ status: 400 });
  });
  it("refuses junk", async () => {
    await expect(checkMediaKeys("ws1/a.png", "ws1", { resolve })).rejects.toMatchObject({ status: 400 });
    await expect(checkMediaKeys([42], "ws1", { resolve })).rejects.toMatchObject({ status: 400 });
  });
});
