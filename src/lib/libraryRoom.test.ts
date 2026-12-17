import { describe, expect, it } from "vitest";
import { checkLibraryRoom } from "./libraryRoom";

const base = { lifetime: true, limit: 100, remaining: 1, bytesLimit: 50 * 1024 * 1024, bytesUsed: 0 };

describe("library room", () => {
  it("lets a save through while there is space", () => {
    expect(checkLibraryRoom(base, 300_000)).toBeNull();
  });
  it("tells a lifetime deal it is full when every image slot is used", () => {
    expect(checkLibraryRoom({ ...base, remaining: 0 })).toMatch(/delete an image.*add-on or a monthly or yearly plan/i);
  });
  it("tells a lifetime deal it is full when the image space is used", () => {
    expect(checkLibraryRoom({ ...base, bytesUsed: 50 * 1024 * 1024 - 100 }, 300_000)).toMatch(/lifetime deal/);
  });
  it("points subscribers to a higher plan", () => {
    expect(checkLibraryRoom({ ...base, lifetime: false, remaining: 0 })).toMatch(/higher plan/);
  });
  it("still says when a plan has no library at all", () => {
    expect(checkLibraryRoom({ ...base, limit: 0 })).toMatch(/doesn't include a media library/);
  });
});
