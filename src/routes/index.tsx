import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Button } from "@/components/ui/button";
import { api, isAuthenticated } from "@/lib/api";
import { Activity, AlertTriangle, Cpu, GitBranch, Plus, ArrowUpRight, Gauge } from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Line,
  LineChart,
} from "recharts";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — FLOW" },
      { name: "description", content: "Distributed workflow orchestration overview." },
    ],
  }),
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: "/login" });
    }
  },
  component: Dashboard,
});

function Stat({
  icon: Icon,
  label,
  value,
  delta,
  accent,
}: {
  icon: any;
  label: string;
  value: string;
  delta: string;
  accent: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative overflow-hidden rounded-xl glass p-5"
    >
      <div
        className="absolute inset-x-0 -top-12 h-24 opacity-60"
        style={{ background: "var(--gradient-glow)" }}
      />
      <div className="relative flex items-center justify-between">
        <div className={"flex h-9 w-9 items-center justify-center rounded-lg " + accent}>
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
          <ArrowUpRight className="h-3 w-3 text-success" />
          {delta}
        </span>
      </div>
      <p className="relative mt-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="relative mt-1 text-3xl font-semibold tracking-tight">{value}</p>
    </motion.div>
  );
}

function Dashboard() {
  const workflowsQuery = useQuery({
    queryKey: ["workflows"],
    queryFn: async () => {
      const data = await api.workflows.list();
      return data.map(api.ui.toWorkflowCard);
    },
  });

  const executionsQuery = useQuery({
    queryKey: ["executions"],
    queryFn: async () => {
      const records = await api.executions.listForCurrentUser();
      return records.map(api.ui.toExecutionRow);
    },
  });

  const workflows = workflowsQuery.data ?? [];
  const recentExecutions = executionsQuery.data ?? [];

  const totalWorkflows = workflows.length.toString();
  const runningCount = recentExecutions.filter((e) => e.status === "running").length;
  const failedCount = recentExecutions.filter((e) => e.status === "failed").length;

  return (
    <AppShell title="Overview" subtitle="Real-time orchestration across all regions">
      <div className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            icon={GitBranch}
            label="Total workflows"
            value={totalWorkflows}
            delta={`${Math.max(0, totalWorkflows.length - 1)} active`}
            accent="bg-primary/15 text-primary"
          />
          <Stat
            icon={Activity}
            label="Running executions"
            value={runningCount.toString()}
            delta={runningCount > 0 ? "in progress" : "none"}
            accent="bg-info/15 text-info"
          />
          <Stat
            icon={AlertTriangle}
            label="Failed (recent)"
            value={failedCount.toString()}
            delta={failedCount > 0 ? "check logs" : "all good"}
            accent="bg-destructive/15 text-destructive"
          />
          <Stat
            icon={Cpu}
            label="System status"
            value={workflowsQuery.isLoading ? "…" : "OK"}
            delta={workflowsQuery.isError ? "error" : "healthy"}
            accent="bg-success/15 text-success"
          />
        </div>

        {workflowsQuery.isLoading && (
          <div className="rounded-xl glass p-5 text-sm text-muted-foreground">
            Loading dashboard…
          </div>
        )}
        {workflowsQuery.isError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
            {workflowsQuery.error instanceof Error
              ? workflowsQuery.error.message
              : "Failed to load workflows"}
          </div>
        )}

        <div className="rounded-xl glass overflow-hidden">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <p className="text-sm font-semibold">Recent executions</p>
              <p className="text-xs text-muted-foreground">Live feed across all workflows</p>
            </div>
            <Button asChild variant="glass" size="sm">
              <Link to="/executions">View all</Link>
            </Button>
          </div>
          <div className="divide-y divide-border">
            {recentExecutions.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">
                No executions yet. Create and run a workflow to see them here.
              </div>
            ) : (
              recentExecutions.slice(0, 6).map((e) => (
                <Link
                  key={e.id}
                  to="/executions/$id"
                  params={{ id: e.id }}
                  className="grid grid-cols-12 items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-white/[0.03]"
                >
                  <div className="col-span-4 min-w-0">
                    <p className="truncate font-medium">{e.workflowName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{e.id}</p>
                  </div>
                  <div className="col-span-2">
                    <StatusBadge status={e.status} />
                  </div>
                  <div className="col-span-2 text-xs text-muted-foreground capitalize">
                    {e.trigger}
                  </div>
                  <div className="col-span-2 text-xs text-muted-foreground">{e.startedAt}</div>
                  <div className="col-span-1 text-right text-xs tabular-nums text-muted-foreground">
                    {e.duration}
                  </div>
                  <div className="col-span-1 text-right text-xs text-muted-foreground">
                    {e.retries}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <Link
          to="/workflows/builder"
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-primary-foreground shadow-[var(--shadow-glow)] [background:var(--gradient-primary)] transition-transform hover:scale-105"
        >
          <Plus className="h-4 w-4" /> Create workflow
        </Link>
      </div>
    </AppShell>
  );
}
