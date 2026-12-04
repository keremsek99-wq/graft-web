import { describe, expect, it } from "vitest";
import { sniffLogo } from "../logo";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe("sniffLogo", () => {
  it("accepts PNG, JPEG and WebP by their signatures", () => {
    expect(sniffLogo(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    expect(sniffLogo(bytes(0xff, 0xd8, 0xff, 0xe0))?.contentType).toBe("image/jpeg");
    expect(sniffLogo(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50))?.ext).toBe("webp");
  });

  it("rejects SVG, GIF and empty files whatever their name says", () => {
    expect(sniffLogo(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>x</script></svg>'))).toBeNull();
    expect(sniffLogo(bytes(0x47, 0x49, 0x46, 0x38))).toBeNull();
    expect(sniffLogo(new Uint8Array())).toBeNull();
  });
});
