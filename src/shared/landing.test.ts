import { describe, expect, it } from "vitest";
import { youtubeId } from "./landing";

describe("youtubeId", () => {
  it("lê links curtos, de watch e de embed", () => {
    expect(youtubeId("https://youtu.be/J9c1iCFjjko")).toBe("J9c1iCFjjko");
    expect(youtubeId("https://youtu.be/J9c1iCFjjko?si=abc")).toBe("J9c1iCFjjko");
    expect(youtubeId("https://www.youtube.com/watch?v=KaBbPWZsmaU&t=3")).toBe("KaBbPWZsmaU");
    expect(youtubeId("https://www.youtube-nocookie.com/embed/KaBbPWZsmaU")).toBe("KaBbPWZsmaU");
  });
  it("rejeita o que não é um link de vídeo", () => {
    expect(youtubeId("https://example.com/x")).toBeNull();
    expect(youtubeId("")).toBeNull();
  });
});
