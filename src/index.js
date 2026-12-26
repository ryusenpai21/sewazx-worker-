const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/state\/([^/]+)$/);

    if (match) {
      if (env.API_KEY) {
        const auth = request.headers.get("Authorization") || "";
        if (auth !== `Bearer ${env.API_KEY}`) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
          });
        }
      }

      const kvKey = `room:${decodeURIComponent(match[1])}`;

      if (request.method === "GET") {
        const raw = await env.SZX_STATE.get(kvKey);
        return new Response(raw || "{}", {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          },
        });
      }

      if (request.method === "PUT") {
        const bodyText = await request.text();
        await env.SZX_STATE.put(kvKey, bodyText);
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }

      return new Response("Method not allowed", { status: 405, headers: CORS_HEADERS });
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not found", { status: 404, headers: CORS_HEADERS });
  },
};
