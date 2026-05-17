export const config = {
  runtime: "nodejs",
};

import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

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
  const serverEntryPath = join(process.cwd(), "dist", "server", "index.js");
  if (!existsSync(serverEntryPath)) {
    return new Response("Server bundle is not available.", { status: 500 });
  }

  const serverBundle = (await import(pathToFileURL(serverEntryPath).href)) as {
    default?: FetchHandler;
  };
  const server = serverBundle.default;

  if (!server || typeof server.fetch !== "function") {
    return new Response("Server bundle is not available.", { status: 500 });
  }

  return server.fetch(forwardedRequest, {}, createWaitUntilContext());
}
