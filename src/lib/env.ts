const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

const backendOrigin = trimTrailingSlash(
  import.meta.env.VITE_BACKEND_ORIGIN || "http://localhost:8080",
);

const apiBaseUrl = trimTrailingSlash(
  import.meta.env.VITE_API_BASE_URL || `${backendOrigin}/api/v1`,
);

const wsBaseUrl = trimTrailingSlash(
  import.meta.env.VITE_WS_BASE_URL ||
    apiBaseUrl.replace(/^http:\/\//, "ws://").replace(/^https:\/\//, "wss://"),
);

const parseNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  appName: import.meta.env.VITE_APP_NAME || "FLOW",
  backendOrigin,
  apiBaseUrl,
  backendHealthUrl:
    import.meta.env.VITE_BACKEND_HEALTH_URL || `${backendOrigin}/api/v1/health`,
  backendDocsUrl:
    import.meta.env.VITE_BACKEND_DOCS_URL || `${backendOrigin}/swagger-ui.html`,
  wsBaseUrl,
  requestTimeoutMs: parseNumber(import.meta.env.VITE_REQUEST_TIMEOUT_MS, 15000),
} as const;

