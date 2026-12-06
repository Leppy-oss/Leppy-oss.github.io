const PREFIX = "/ingest";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-max-age": "86400",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (!url.pathname.startsWith(`${PREFIX}/`)) {
      return new Response("not found", { status: 404, headers: cors });
    }

    const isAsset = url.pathname.startsWith(`${PREFIX}/static/`);
    url.hostname = isAsset ? env.POSTHOG_ASSET_HOST : env.POSTHOG_API_HOST;
    url.pathname = url.pathname.slice(PREFIX.length);
    url.port = "";
    url.protocol = "https:";

    const headers = new Headers(request.headers);
    headers.set("host", url.hostname);
    headers.delete("cookie");
    const ip = request.headers.get("cf-connecting-ip");
    if (ip) headers.set("x-forwarded-for", ip);

    const upstream = await fetch(url, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "follow",
    });

    const response = new Response(upstream.body, upstream);
    for (const [key, value] of Object.entries(cors)) response.headers.set(key, value);
    return response;
  },
};
