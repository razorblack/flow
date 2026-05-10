import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Button } from "@/components/ui/button";
import { type ExecStatus } from "@/lib/flow/data";
import {
  ArrowLeft,
  Pause,
  Play,
  Square,
  ChevronRight,
  Clock,
  Repeat,
  Zap,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api, mapBackendStatus } from "@/lib/api";
import { requireAuth } from "@/lib/auth-guard";
import { toast } from "sonner";

export const Route = createFileRoute("/executions/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Execution ${params.id} — FLOW` },
      { name: "description", content: "Real-time execution monitor." },
    ],
  }),
  beforeLoad: () => requireAuth(),
  component: ExecutionDetail,
});

const levelColor = {
  info: "text-info",
  warn: "text-warning",
  debug: "text-muted-foreground",
  error: "text-destructive",
} as const;

function ExecutionDetail() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const detailQuery = useQuery({
    queryKey: ["execution", id],
    queryFn: () => api.executions.details(id),
    refetchInterval: 2500,
  });

  const logsQuery = useQuery({
    queryKey: ["execution", id, "logs"],
    queryFn: () => api.executions.logs(id),
    refetchInterval: 2500,
  });

  const controlMutation = useMutation({
    mutationFn: async (action: "pause" | "resume" | "stop") => {
      if (action === "pause") return api.executions.pause(id);
      if (action === "resume") return api.executions.resume(id);
      return api.executions.stop(id);
    },
    onSuccess: (_, action) => {
      toast.success(action === "stop" ? "Execution stopped" : `Execution ${action}d`);
      queryClient.invalidateQueries({ queryKey: ["execution", id] });
      queryClient.invalidateQueries({ queryKey: ["executions"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Action failed");
    },
  });

  const execution = detailQuery.data?.execution;
  const nodeExecutions = detailQuery.data?.node_executions ?? [];
  const logs = logsQuery.data ?? [];

  const status = execution ? mapBackendStatus(execution.status) : ("queued" as ExecStatus);
  const workflowName = execution?.workflowId ?? execution?.workflow_id ?? "Workflow";
  const startedAt =
    execution?.startedAt ??
    execution?.started_at ??
    execution?.createdAt ??
    execution?.created_at ??
    "—";
  const retries = execution?.retryCount ?? execution?.retry_count ?? 0;

  const timeline = nodeExecutions.map((node) => ({
    id: node.nodeId ?? node.node_id ?? node.id,
    title: node.nodeId ?? node.node_id ?? "Node",
    status: mapBackendStatus(node.status),
    t: node.startedAt ?? node.started_at ?? "—",
    dur: node.endedAt || node.ended_at ? "done" : "—",
  }));

  return (
    <AppShell
      title={workflowName}
      subtitle={`execution ${id}`}
      action={
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" asChild>
            <Link to="/executions">
              <ArrowLeft className="h-3.5 w-3.5" />
              All executions
            </Link>
          </Button>
          <Button
            variant="glass"
            size="sm"
            onClick={() => controlMutation.mutate("pause")}
            disabled={controlMutation.isPending}
          >
            <Pause className="h-3.5 w-3.5" />
            Pause
          </Button>
          <Button
            variant="hero"
            size="sm"
            onClick={() => controlMutation.mutate("resume")}
            disabled={controlMutation.isPending}
          >
            <Play className="h-3.5 w-3.5" />
            Resume
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => controlMutation.mutate("stop")}
            disabled={controlMutation.isPending}
          >
            <Square className="h-3.5 w-3.5" />
            Kill
          </Button>
        </div>
      }
    >
      <div className="mx-auto grid max-w-[1500px] grid-cols-12 gap-4 p-4 md:p-6">
        {detailQuery.isError && (
          <div className="col-span-12 rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : "Failed to load execution"}
          </div>
        )}
        {detailQuery.isLoading && (
          <div className="col-span-12 rounded-xl glass p-5 text-sm text-muted-foreground">
            Loading execution...
          </div>
        )}

        <div className="col-span-12 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { icon: Zap, label: "Status", value: <StatusBadge status={status} /> },
            {
              icon: Clock,
              label: "Duration",
              value: <span className="font-mono text-sm">Live</span>,
            },
            {
              icon: Clock,
              label: "Started",
              value: <span className="text-sm">{startedAt}</span>,
            },
            {
              icon: Repeat,
              label: "Retries",
              value: <span className="font-mono text-sm">{retries}</span>,
            },
            {
              icon: Hash,
              label: "Queue lat.",
              value: <span className="font-mono text-sm">—</span>,
            },
          ].map((s, i) => (
            <div key={i} className="rounded-xl glass p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                <s.icon className="h-3 w-3" />
                {s.label}
              </div>
              <div className="mt-1.5">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="col-span-12 lg:col-span-5 rounded-xl glass">
          <div className="border-b border-border p-4">
            <p className="text-sm font-semibold">Execution timeline</p>
            <p className="text-xs text-muted-foreground">Node-by-node progression</p>
          </div>
          <ol className="relative p-5">
            <span className="absolute left-[27px] top-6 bottom-6 w-px bg-border" />
            {timeline.map((n) => (
              <li key={n.id} className="relative mb-4 flex items-start gap-3 last:mb-0">
                <span
                  className={cn(
                    "relative z-10 mt-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-background",
                    n.status === "success" && "bg-success",
                    n.status === "running" && "bg-info animate-pulse-glow",
                    n.status === "queued" && "bg-muted",
                    n.status === "failed" && "bg-destructive",
                    n.status === "paused" && "bg-warning",
                    n.status === "killed" && "bg-muted-foreground",
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-background/80" />
                </span>
                <div className="flex-1 rounded-lg border border-border bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{n.title}</p>
                    <StatusBadge status={n.status} />
                  </div>
                  <div className="mt-1 flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                    <span>{n.id}</span>
                    <span>•</span>
                    <span>{n.t}</span>
                    <span>•</span>
                    <span>{n.dur}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="col-span-12 lg:col-span-7 rounded-xl glass">
          <div className="flex items-center justify-between border-b border-border p-4">
            <div>
              <p className="text-sm font-semibold">Node detail</p>
              <p className="text-xs text-muted-foreground">Node execution payload and headers</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-4 p-5">
            <div className="rounded-lg border border-border p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Input payload
              </p>
              <pre className="mt-2 overflow-auto font-mono text-[11px] leading-relaxed text-muted-foreground scrollbar-thin">{`{
  "executionId": "${id}"
}`}</pre>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Headers</p>
              <pre className="mt-2 overflow-auto font-mono text-[11px] leading-relaxed text-muted-foreground scrollbar-thin">{`{
  "Authorization": "Bearer ••••",
  "Content-Type": "application/json"
}`}</pre>
            </div>
          </div>
        </div>

        <div className="col-span-12 rounded-xl border border-border bg-[oklch(0.13_0.02_270)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-white/[0.02] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
              <span className="ml-2 font-mono text-xs text-muted-foreground">flow://logs/{id}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-glow" />
                live
              </span>
              <span>auto-scroll</span>
            </div>
          </div>
          <div className="max-h-72 overflow-auto p-4 font-mono text-[12px] leading-6 scrollbar-thin">
            {logs.length === 0 ? (
              <div className="flex gap-3 text-muted-foreground">
                <span>•</span>
                <span className="animate-pulse">awaiting logs…</span>
              </div>
            ) : (
              logs.map((l, i) => {
                const logTime = l.createdAt ?? l.created_at ?? "—";
                return (
                  <div key={i} className="flex gap-3">
                    <span className="text-muted-foreground">
                      {logTime !== "—" ? new Date(logTime).toLocaleTimeString() : logTime}
                    </span>
                    <span
                      className={cn(
                        "w-12 uppercase",
                        levelColor[l.level as keyof typeof levelColor] ?? "text-foreground",
                      )}
                    >
                      {l.level}
                    </span>
                    <span className="w-20 text-accent/80">{l.nodeId ?? l.node_id ?? "—"}</span>
                    <span className="text-foreground/90">{l.message}</span>
                  </div>
                );
              })
            )}
            {logs.length > 0 && (
              <div className="flex gap-3 text-muted-foreground mt-2">
                <span>•</span>
                <span className="animate-pulse">awaiting next event…</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
