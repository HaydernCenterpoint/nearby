const contentTypes = {
  css: "text/css; charset=utf-8",
  js: "application/javascript; charset=utf-8",
  svg: "image/svg+xml",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  woff2: "font/woff2",
  ico: "image/x-icon",
};

const proxy = {
  async fetch(request, env) {
    const response = await env.NEARBY_APP.fetch(request);
    if (response.headers.get("Content-Type") !== "application/octet-stream") return response;

    const extension = new URL(request.url).pathname.split(".").pop().toLowerCase();
    const contentType = contentTypes[extension];
    if (!contentType) return response;

    const headers = new Headers(response.headers);
    headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

export default proxy;
