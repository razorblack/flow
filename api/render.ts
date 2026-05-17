export const config = {
  runtime: "edge",
};

type FetchHandler = {
  fetch: (request: Request, env?: unknown, ctx?: unknown) => Promise<Response> | Response;
};

function createWaitUntilContext() {
  return {
    waitUntil(_promise: Promise<unknown>) {
      // Vercel Edge runtime supports waitUntil; we keep this shim for compatibility.
    },
  };
}

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    const stripped = url.pathname.slice(4);
    url.pathname = stripped.length > 0 ? stripped : "/";
  }

  const forwardedRequest = new Request(url.toString(), request);
  const serverBundle = (await import("../dist/server/index.js")) as { default?: FetchHandler };
  const server = serverBundle.default;

  if (!server || typeof server.fetch !== "function") {
    return new Response("Server bundle is not available.", { status: 500 });
  }

  return server.fetch(forwardedRequest, {}, createWaitUntilContext());
}
