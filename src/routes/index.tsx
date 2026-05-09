import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Button } from "@/components/ui/button";
import { activitySeries, executions, workers, successRateSeries } from "@/lib/flow/data";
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
  return (
    <AppShell title="Overview" subtitle="Real-time orchestration across all regions">
      <div className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            icon={GitBranch}
            label="Total workflows"
            value="42"
            delta="+3 this week"
            accent="bg-primary/15 text-primary"
          />
          <Stat
            icon={Activity}
            label="Running executions"
            value="1,284"
            delta="+12.4%"
            accent="bg-info/15 text-info"
          />
          <Stat
            icon={AlertTriangle}
            label="Failed (24h)"
            value="17"
            delta="-22%"
            accent="bg-destructive/15 text-destructive"
          />
          <Stat
            icon={Cpu}
            label="Worker health"
            value="98.6%"
            delta="6 nodes"
            accent="bg-success/15 text-success"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl glass p-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm font-semibold">Execution activity</p>
                <p className="text-xs text-muted-foreground">Last 24 hours · queue throughput</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  Success
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-destructive" />
                  Failed
                </span>
              </div>
            </div>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activitySeries}
                  margin={{ left: -20, right: 8, top: 8, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.7 0.18 265)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="oklch(0.7 0.18 265)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.65 0.22 22)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="oklch(0.65 0.22 22)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="oklch(1 0 0 / 0.06)" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    tick={{ fill: "oklch(0.68 0.02 260)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={3}
                  />
                  <YAxis
                    tick={{ fill: "oklch(0.68 0.02 260)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "oklch(0.22 0.035 270)",
                      border: "1px solid oklch(1 0 0 / 0.08)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "oklch(0.85 0.015 260)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="success"
                    stroke="oklch(0.7 0.18 265)"
                    strokeWidth={2}
                    fill="url(#g1)"
                  />
                  <Area
                    type="monotone"
                    dataKey="failed"
                    stroke="oklch(0.65 0.22 22)"
                    strokeWidth={2}
                    fill="url(#g2)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl glass p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Success rate</p>
                <p className="text-xs text-muted-foreground">14-day rolling</p>
              </div>
              <Gauge className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              98.7<span className="text-base text-muted-foreground">%</span>
            </p>
            <div className="mt-3 h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={successRateSeries}
                  margin={{ left: -30, right: 4, top: 4, bottom: 0 }}
                >
                  <YAxis domain={[90, 100]} hide />
                  <Tooltip
                    contentStyle={{
                      background: "oklch(0.22 0.035 270)",
                      border: "1px solid oklch(1 0 0 / 0.08)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="oklch(0.72 0.18 155)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Workers
              </p>
              {workers.slice(0, 4).map((w) => (
                <div key={w.id} className="flex items-center gap-2 text-xs">
                  <span
                    className={
                      "h-1.5 w-1.5 rounded-full " +
                      (w.status === "healthy"
                        ? "bg-success animate-pulse-glow"
                        : w.status === "idle"
                          ? "bg-muted-foreground"
                          : "bg-destructive")
                    }
                  />
                  <span className="font-mono text-foreground/80">{w.id}</span>
                  <span className="ml-auto text-muted-foreground">{w.region}</span>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">
                    {w.load}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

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
            {executions.slice(0, 6).map((e) => (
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
                  retries {e.retries}
                </div>
              </Link>
            ))}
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
