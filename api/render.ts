export const config = {
  runtime: "nodejs",
};

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";

type FetchHandler = {
  fetch: (request: Request, env?: unknown, ctx?: unknown) => Promise<Response> | Response;
};

function createWaitUntilContext() {
  return {
    waitUntil(_promise: Promise<unknown>) {
      // No-op for Node serverless runtime.
    },
  };
}

async function readBody(req: IncomingMessage): Promise<Uint8Array | undefined> {
  if (req.method === "GET" || req.method === "HEAD") {
    return undefined;
  }

  const chunks: Uint8Array[] = [];
  for await (const chunk of req) {
    if (typeof chunk === "string") {
      chunks.push(Buffer.from(chunk));
    } else {
      chunks.push(chunk);
    }
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  return headers;
}

function resolveServerEntryPath() {
  const currentFileDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(process.cwd(), "dist", "server", "index.js"),
    join(currentFileDir, "..", "dist", "server", "index.js"),
    join(currentFileDir, "dist", "server", "index.js"),
    resolve("/var/task", "dist", "server", "index.js"),
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const host = req.headers.host ?? "localhost";
  const requestUrl = new URL(req.url ?? "/", `https://${host}`);
  const url = new URL(requestUrl.toString());
  if (url.pathname.startsWith("/api/")) {
    const stripped = url.pathname.slice(4);
    url.pathname = stripped.length > 0 ? stripped : "/";
  }

  const body = await readBody(req);
  const forwardedRequest = new Request(url.toString(), {
    method: req.method ?? "GET",
    headers: toHeaders(req),
    body,
  });

  const serverEntryPath = resolveServerEntryPath();
  if (!serverEntryPath) {
    res.statusCode = 500;
    res.end("Server bundle is not available.");
    return;
  }

  const serverBundle = (await import(pathToFileURL(serverEntryPath).href)) as {
    default?: FetchHandler;
  };
  const server = serverBundle.default;

  if (!server || typeof server.fetch !== "function") {
    res.statusCode = 500;
    res.end("Server bundle is not available.");
    return;
  }

  const response = await server.fetch(forwardedRequest, {}, createWaitUntilContext());
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  const responseBody = Buffer.from(await response.arrayBuffer());
  res.end(responseBody);
}
