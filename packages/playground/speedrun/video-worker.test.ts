import { describe, expect, it } from "vitest";
import worker from "./video-worker";

const request = (range?: string, ifRange?: string) =>
  worker.fetch(new Request("https://example.com/recordings/video.webm", {
    headers: {
      ...(range ? { Range: range } : {}),
      ...(ifRange ? { "If-Range": ifRange } : {}),
    },
  }), {
    ASSETS: {
      fetch: async () => new Response("0123456789", { headers: { ETag: '"v1"' } }),
    },
  });

describe("video byte ranges", () => {
  it("serves bounded, open-ended, and suffix ranges", async () => {
    for (const [range, contentRange, body] of [
      ["bytes=2-4", "bytes 2-4/10", "234"],
      ["bytes=7-", "bytes 7-9/10", "789"],
      ["bytes=-3", "bytes 7-9/10", "789"],
    ]) {
      const response = await request(range);
      expect(response.status).toBe(206);
      expect(response.headers.get("Content-Range")).toBe(contentRange);
      expect(await response.text()).toBe(body);
    }
  });

  it("rejects unsatisfiable ranges", async () => {
    const response = await request("bytes=10-");
    expect(response.status).toBe(416);
    expect(response.headers.get("Content-Range")).toBe("bytes */10");
  });

  it("serves the full asset when If-Range does not match", async () => {
    const response = await request("bytes=0-2", '"old"');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("0123456789");
  });
});
