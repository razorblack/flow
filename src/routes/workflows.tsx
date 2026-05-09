import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Webhook, Clock, Plus, MoreHorizontal, Play } from "lucide-react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { requireAuth } from "@/lib/auth-guard";
import { toast } from "sonner";

export const Route = createFileRoute("/workflows")({
  head: () => ({
    meta: [
      { title: "Workflows — FLOW" },
      { name: "description", content: "Browse, search and manage your DAG workflows." },
    ],
  }),
  beforeLoad: () => requireAuth(),
  component: WorkflowsLayout,
});

function WorkflowsLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const queryClient = useQueryClient();
  const workflowsQuery = useQuery({
    queryKey: ["workflows"],
    queryFn: async () => {
      const data = await api.workflows.list();
      return data.map(api.ui.toWorkflowCard);
    },
  });
  const runMutation = useMutation({
    mutationFn: (workflowId: string) => api.executions.create(workflowId),
    onSuccess: () => {
      toast.success("Execution started");
      queryClient.invalidateQueries({ queryKey: ["executions"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to start execution");
    },
  });

  if (path !== "/workflows") return <Outlet />;
  const workflows = workflowsQuery.data ?? [];
  const activeCount = workflows.filter((workflow) => workflow.status === "running").length;

  return (
    <AppShell
      title="Workflows"
      subtitle={`${workflows.length} workflows · ${activeCount} active`}
      action={
        <Button asChild variant="hero" size="sm">
          <Link to="/workflows/builder">
            <Plus className="h-4 w-4" />
            New workflow
          </Link>
        </Button>
      }
    >
      <div className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search workflows…" className="pl-9 glass border-border h-10" />
          </div>
          <div className="flex items-center gap-1 rounded-md glass p-1 text-xs">
            {["All", "Running", "Paused", "Failed", "Success"].map((f, i) => (
              <button
                key={f}
                className={
                  "rounded px-2.5 py-1.5 transition-colors " +
                  (i === 0
                    ? "bg-white/[0.06] text-foreground"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {workflowsQuery.isLoading && (
          <div className="rounded-xl glass p-5 text-sm text-muted-foreground">
            Loading workflows…
          </div>
        )}
        {workflowsQuery.isError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
            {workflowsQuery.error instanceof Error
              ? workflowsQuery.error.message
              : "Failed to load workflows"}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {workflows.map((w, i) => (
            <motion.div
              key={w.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="group relative overflow-hidden rounded-xl glass p-5 transition-all hover:border-primary/30 hover:shadow-[var(--shadow-glow)]"
            >
              <div
                className="absolute inset-x-0 -top-12 h-24 opacity-0 group-hover:opacity-60 transition-opacity"
                style={{ background: "var(--gradient-glow)" }}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold">{w.name}</h3>
                    <StatusBadge status={w.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{w.description}</p>
                </div>
                <button className="rounded-md p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-white/[0.05]">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
              <div className="relative mt-4 flex items-center gap-3 text-xs text-muted-foreground">
                {w.trigger === "webhook" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Webhook className="h-3.5 w-3.5 text-accent" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-info" />
                  </span>
                )}
                <span className="font-mono truncate">{w.triggerDetail}</span>
              </div>
              <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Runs</p>
                  <p className="mt-0.5 text-sm font-medium tabular-nums">
                    {w.runs.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Success
                  </p>
                  <p className="mt-0.5 text-sm font-medium tabular-nums">{w.successRate}%</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Last run
                  </p>
                  <p className="mt-0.5 text-sm font-medium">{w.lastRun}</p>
                </div>
              </div>
              <div className="relative mt-4 flex gap-2">
                <Button asChild size="sm" variant="glass" className="flex-1">
                  <Link to="/workflows/builder">Open builder</Link>
                </Button>
                <Button
                  size="sm"
                  variant="hero"
                  onClick={() => runMutation.mutate(w.id)}
                  disabled={runMutation.isPending}
                >
                  <Play className="h-3.5 w-3.5" />
                  Run
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
