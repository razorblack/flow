import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Button } from "@/components/ui/button";
import { executions, sampleLogs } from "@/lib/flow/data";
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

export const Route = createFileRoute("/executions/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Execution ${params.id} — FLOW` },
      { name: "description", content: "Real-time execution monitor." },
    ],
  }),
  component: ExecutionDetail,
});

const timeline: {
  id: string;
  title: string;
  status: import("@/lib/flow/data").ExecStatus;
  t: string;
  dur: string;
}[] = [
  { id: "trigger", title: "Webhook received", status: "success" as const, t: "+0ms", dur: "24ms" },
  { id: "http_1", title: "Fetch Charge", status: "success" as const, t: "+80ms", dur: "412ms" },
  { id: "cond_1", title: "Amount > $10", status: "success" as const, t: "+580ms", dur: "8ms" },
  { id: "http_2", title: "Post to Warehouse", status: "running" as const, t: "+612ms", dur: "—" },
  { id: "notify_1", title: "Notify #payments", status: "queued" as const, t: "—", dur: "—" },
];

const levelColor = {
  info: "text-info",
  warn: "text-warning",
  debug: "text-muted-foreground",
  error: "text-destructive",
} as const;

function ExecutionDetail() {
  const { id } = Route.useParams();
  const ex = executions.find((e) => e.id === id) ?? executions[0];

  return (
    <AppShell
      title={ex.workflowName}
      subtitle={`execution ${ex.id} · ${ex.startedAt}`}
      action={
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" asChild>
            <Link to="/executions">
              <ArrowLeft className="h-3.5 w-3.5" />
              All executions
            </Link>
          </Button>
          <Button variant="glass" size="sm">
            <Pause className="h-3.5 w-3.5" />
            Pause
          </Button>
          <Button variant="hero" size="sm">
            <Play className="h-3.5 w-3.5" />
            Resume
          </Button>
          <Button variant="destructive" size="sm">
            <Square className="h-3.5 w-3.5" />
            Kill
          </Button>
        </div>
      }
    >
      <div className="mx-auto grid max-w-[1500px] grid-cols-12 gap-4 p-4 md:p-6">
        {/* Metadata strip */}
        <div className="col-span-12 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { icon: Zap, label: "Status", value: <StatusBadge status={ex.status} /> },
            {
              icon: Clock,
              label: "Duration",
              value: <span className="font-mono text-sm">{ex.duration}</span>,
            },
            {
              icon: Clock,
              label: "Started",
              value: <span className="text-sm">{ex.startedAt}</span>,
            },
            {
              icon: Repeat,
              label: "Retries",
              value: <span className="font-mono text-sm">{ex.retries}</span>,
            },
            {
              icon: Hash,
              label: "Queue lat.",
              value: <span className="font-mono text-sm">182ms</span>,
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

        {/* Timeline + node detail */}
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
              <p className="text-sm font-semibold">Node detail · http_2</p>
              <p className="text-xs text-muted-foreground">
                POST snowflake/ingest · attempt 1 of 3
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-4 p-5">
            <div className="rounded-lg border border-border p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Input payload
              </p>
              <pre className="mt-2 overflow-auto font-mono text-[11px] leading-relaxed text-muted-foreground scrollbar-thin">{`{
  "id": "ch_3Q1xa2",
  "amount": 4200,
  "currency": "usd",
  "customer": "cus_NfQ"
}`}</pre>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Headers</p>
              <pre className="mt-2 overflow-auto font-mono text-[11px] leading-relaxed text-muted-foreground scrollbar-thin">{`{
  "Authorization": "Bearer ••••",
  "Content-Type": "application/json",
  "X-Idem-Key": "ex_8f2a-http_2"
}`}</pre>
            </div>
          </div>
        </div>

        {/* Live logs */}
        <div className="col-span-12 rounded-xl border border-border bg-[oklch(0.13_0.02_270)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-white/[0.02] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
              <span className="ml-2 font-mono text-xs text-muted-foreground">
                flow://logs/{ex.id}
              </span>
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
            {sampleLogs.map((l, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-muted-foreground">{l.t}</span>
                <span className={cn("w-12 uppercase", levelColor[l.level])}>{l.level}</span>
                <span className="w-20 text-accent/80">{l.node}</span>
                <span className="text-foreground/90">{l.msg}</span>
              </div>
            ))}
            <div className="flex gap-3 text-muted-foreground">
              <span>•</span>
              <span className="animate-pulse">awaiting next event…</span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
