interface Environment {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Environment): Promise<Response> {
    const response = await env.ASSETS.fetch(request);
    if (!response.ok) return response;

    const headers = new Headers(response.headers);
    headers.set("Accept-Ranges", "bytes");
    const range = request.method === "GET" && request.headers.get("Range");
    const ifRange = request.headers.get("If-Range");
    const match = range && /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2]) ||
        (ifRange && ifRange !== headers.get("ETag") && ifRange !== headers.get("Last-Modified"))) {
      return new Response(response.body, { status: response.status, headers });
    }

    const bytes = await response.arrayBuffer();
    const length = bytes.byteLength;
    const suffix = match[1] === "";
    const start = suffix ? Math.max(0, length - Number(match[2])) : Number(match[1]);
    const end = suffix || match[2] === "" ? length - 1 : Math.min(Number(match[2]), length - 1);
    if (start >= length || start > end) {
      headers.set("Content-Range", `bytes */${length}`);
      headers.set("Content-Length", "0");
      return new Response(null, { status: 416, headers });
    }

    headers.set("Content-Range", `bytes ${start}-${end}/${length}`);
    headers.set("Content-Length", String(end - start + 1));
    headers.delete("Content-Encoding");
    return new Response(bytes.slice(start, end + 1), { status: 206, headers });
  },
};
