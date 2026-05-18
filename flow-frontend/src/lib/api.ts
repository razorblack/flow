import type { ExecStatus } from "@/lib/flow/data";
import { env } from "@/lib/env";

const ACCESS_TOKEN_KEY = "flow_access_token";
const REFRESH_TOKEN_KEY = "flow_refresh_token";

type ApiEnvelope<T> = {
  status: string;
  data: T;
  message?: string;
  code?: string;
};

type ApiErrorEnvelope = {
  status?: string;
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
};

export type AuthUser = {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
};

export type WorkflowDto = {
  id: string;
  name: string;
  description?: string | null;
  dagJson?: string;
  dag_json?: string;
  enabled?: boolean;
  version?: number;
  executionCount?: number;
  execution_count?: number;
  updatedAt?: string;
  updated_at?: string;
};

export type ExecutionDto = {
  id: string;
  workflowId?: string;
  workflow_id?: string;
  userId?: string;
  status: string;
  createdAt?: string;
  created_at?: string;
  startedAt?: string;
  started_at?: string;
  endedAt?: string;
  ended_at?: string;
  currentNodeId?: string;
  current_node_id?: string;
  retryCount?: number;
  retry_count?: number;
  contextJson?: string;
  context_json?: string;
  error?: string | null;
};

export type NodeExecutionDto = {
  id: string;
  nodeId?: string;
  node_id?: string;
  status: string;
  startedAt?: string;
  started_at?: string;
  endedAt?: string;
  ended_at?: string;
  retryCount?: number;
  retry_count?: number;
  inputJson?: string;
  input_json?: string;
  outputJson?: string;
  output_json?: string;
  error?: string | null;
};

export type NodeLogDto = {
  id: string;
  executionId?: string;
  execution_id?: string;
  nodeId?: string;
  node_id?: string;
  level: string;
  message: string;
  contextJson?: string;
  context_json?: string;
  createdAt?: string;
  created_at?: string;
};

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
};

const API_BASE_URL = env.apiBaseUrl;

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  details?: Record<string, unknown>;

  constructor(message: string, status: number, code?: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setAuthSession(accessToken: string, refreshToken?: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isAuthenticated() {
  return !!getAccessToken();
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  };

  if (options.auth !== false) {
    const token = getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.requestTimeoutMs);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: ApiEnvelope<T> | ApiErrorEnvelope | T | undefined;
  if (text) {
    try {
      parsed = JSON.parse(text) as ApiEnvelope<T> | ApiErrorEnvelope | T;
    } catch {
      parsed = undefined;
    }
  }

  if (!response.ok) {
    const errPayload = (parsed ?? {}) as ApiErrorEnvelope;
    throw new ApiRequestError(
      errPayload.message || `Request failed with status ${response.status}`,
      response.status,
      errPayload.code,
      errPayload.details,
    );
  }

  if (parsed && typeof parsed === "object" && "status" in parsed && "data" in parsed) {
    return (parsed as ApiEnvelope<T>).data;
  }
  return parsed as T;
}

export function mapBackendStatus(status: string): ExecStatus {
  switch (status.toUpperCase()) {
    case "RUNNING":
    case "RESUMED":
      return "running";
    case "SUCCESS":
      return "success";
    case "FAILED":
      return "failed";
    case "PAUSED":
      return "paused";
    case "STOPPED":
      return "killed";
    case "CREATED":
    default:
      return "queued";
  }
}

function timeAgo(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return iso;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

function duration(start?: string, end?: string): string {
  if (!start) return "—";
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  const ms = Math.max(0, e - s);
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${min}m ${rem}s`;
}

export const api = {
  baseUrl: API_BASE_URL,
  auth: {
    async signup(input: { email: string; password: string; firstName: string; lastName: string }) {
      return request<AuthUser>("/auth/signup", { method: "POST", auth: false, body: input });
    },
    async login(input: { email: string; password: string }) {
      return request<{
        access_token: string;
        refresh_token?: string;
        expires_in: number;
        token_type: string;
        user: AuthUser;
      }>("/auth/login", { method: "POST", auth: false, body: input });
    },
    async refresh() {
      const refreshToken = getRefreshToken();
      if (!refreshToken)
        throw new ApiRequestError("No refresh token found", 401, "NO_REFRESH_TOKEN");
      return request<{ access_token: string; expires_in: number; token_type: string }>(
        "/auth/refresh",
        {
          method: "POST",
          auth: false,
          body: { refreshToken },
        },
      );
    },
    async logout() {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return;
      await request<void>("/auth/logout", { method: "POST", body: { refreshToken } });
    },
    async verify() {
      return request<{ valid: boolean; user_id: string; email: string }>("/auth/verify");
    },
  },
  users: {
    me() {
      return request<AuthUser>("/users/me");
    },
    update(input: { firstName?: string; lastName?: string; avatarUrl?: string }) {
      return request<AuthUser>("/users/me", { method: "PATCH", body: input });
    },
    changePassword(input: { currentPassword: string; newPassword: string }) {
      return request<{ message: string }>("/users/me/password", { method: "PATCH", body: input });
    },
  },
  workflows: {
    list() {
      return request<WorkflowDto[]>("/workflows");
    },
    get(workflowId: string) {
      return request<WorkflowDto>(`/workflows/${workflowId}`);
    },
    create(input: {
      name: string;
      description?: string;
      dag: { nodes: Array<Record<string, unknown>>; edges: Array<Record<string, unknown>> };
      enabled?: boolean;
    }) {
      return request<WorkflowDto>("/workflows", { method: "POST", body: input });
    },
    update(
      workflowId: string,
      input: {
        name: string;
        description?: string;
        dag: { nodes: Array<Record<string, unknown>>; edges: Array<Record<string, unknown>> };
        enabled?: boolean;
      },
    ) {
      return request<WorkflowDto>(`/workflows/${workflowId}`, { method: "PUT", body: input });
    },
    delete(workflowId: string) {
      return request<void>(`/workflows/${workflowId}`, { method: "DELETE" });
    },
    validate(dag: {
      nodes: Array<Record<string, unknown>>;
      edges: Array<Record<string, unknown>>;
    }) {
      return request<{ valid: boolean; errors: string[]; warnings: string[] }>(
        "/workflows/validate",
        {
          method: "POST",
          body: { dag },
        },
      );
    },
  },
  executions: {
    create(workflowId: string, context?: Record<string, unknown>) {
      return request<ExecutionDto>(`/workflows/${workflowId}/executions`, {
        method: "POST",
        body: { context: context ?? {} },
      });
    },
    listByWorkflow(workflowId: string) {
      return request<ExecutionDto[]>(`/workflows/${workflowId}/executions`);
    },
    details(executionId: string) {
      return request<{ execution: ExecutionDto; node_executions: NodeExecutionDto[] }>(
        `/executions/${executionId}`,
      );
    },
    pause(executionId: string) {
      return request<ExecutionDto>(`/executions/${executionId}/pause`, { method: "PATCH" });
    },
    resume(executionId: string) {
      return request<ExecutionDto>(`/executions/${executionId}/resume`, { method: "PATCH" });
    },
    stop(executionId: string, reason?: string) {
      return request<ExecutionDto>(`/executions/${executionId}/stop`, {
        method: "PATCH",
        body: { reason: reason ?? "Stopped from UI" },
      });
    },
    retry(executionId: string, fromNodeId?: string) {
      return request<ExecutionDto>(`/executions/${executionId}/retry`, {
        method: "POST",
        body: fromNodeId ? { fromNodeId } : {},
      });
    },
    logs(executionId: string) {
      return request<NodeLogDto[]>(`/executions/${executionId}/logs`);
    },
    async listForCurrentUser() {
      const workflows = await api.workflows.list();
      const pairs = await Promise.all(
        workflows.map(async (w) => ({
          workflow: w,
          executions: await api.executions.listByWorkflow(w.id),
        })),
      );
      return pairs.flatMap((pair) =>
        pair.executions.map((execution) => ({
          execution,
          workflowName: pair.workflow.name,
        })),
      );
    },
  },
  triggers: {
    create(
      workflowId: string,
      input: { type: string; config?: Record<string, unknown>; enabled?: boolean },
    ) {
      return request(`/workflows/${workflowId}/triggers`, { method: "POST", body: input });
    },
    list(workflowId: string) {
      return request(`/workflows/${workflowId}/triggers`);
    },
    update(
      workflowId: string,
      triggerId: string,
      input: { config?: Record<string, unknown>; enabled?: boolean },
    ) {
      return request(`/workflows/${workflowId}/triggers/${triggerId}`, {
        method: "PATCH",
        body: input,
      });
    },
    delete(workflowId: string, triggerId: string) {
      return request<void>(`/workflows/${workflowId}/triggers/${triggerId}`, { method: "DELETE" });
    },
    test(workflowId: string, triggerId: string, payload?: Record<string, unknown>) {
      return request(`/workflows/${workflowId}/triggers/${triggerId}/test`, {
        method: "POST",
        body: { payload: payload ?? {} },
      });
    },
  },
  ui: {
    toWorkflowCard(workflow: WorkflowDto) {
      const updated = workflow.updatedAt ?? workflow.updated_at;
      return {
        id: workflow.id,
        name: workflow.name,
        description: workflow.description ?? "No description",
        trigger: "webhook" as const,
        triggerDetail: "Configured in builder",
        runs: workflow.executionCount ?? workflow.execution_count ?? 0,
        successRate: 100,
        lastRun: timeAgo(updated),
        status: (workflow.enabled ?? true) ? ("running" as ExecStatus) : ("paused" as ExecStatus),
        updatedAt: timeAgo(updated),
      };
    },
    toExecutionRow(input: { execution: ExecutionDto; workflowName: string }) {
      const execution = input.execution;
      const started =
        execution.startedAt ?? execution.started_at ?? execution.createdAt ?? execution.created_at;
      const ended = execution.endedAt ?? execution.ended_at;
      return {
        id: execution.id,
        workflowId: execution.workflowId ?? execution.workflow_id ?? "",
        workflowName: input.workflowName,
        status: mapBackendStatus(execution.status),
        startedAt: timeAgo(started),
        duration: duration(started, ended),
        retries: execution.retryCount ?? execution.retry_count ?? 0,
        trigger: "webhook" as const,
      };
    },
  },
};
