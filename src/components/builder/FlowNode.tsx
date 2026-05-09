import { Handle, Position, type NodeProps } from "reactflow";
import { Webhook, Clock, Globe, GitBranch, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/flow/StatusBadge";
import type { ExecStatus } from "@/lib/flow/data";

export type FlowNodeData = {
  kind: "webhook" | "cron" | "http" | "condition" | "notify";
  title: string;
  subtitle?: string;
  status?: ExecStatus;
};

const kindMeta = {
  webhook: {
    icon: Webhook,
    label: "Webhook Trigger",
    color: "text-accent",
    ring: "ring-accent/30",
    bg: "bg-accent/10",
  },
  cron: {
    icon: Clock,
    label: "Cron Trigger",
    color: "text-info",
    ring: "ring-info/30",
    bg: "bg-info/10",
  },
  http: {
    icon: Globe,
    label: "HTTP Request",
    color: "text-primary",
    ring: "ring-primary/30",
    bg: "bg-primary/10",
  },
  condition: {
    icon: GitBranch,
    label: "Condition",
    color: "text-warning",
    ring: "ring-warning/30",
    bg: "bg-warning/10",
  },
  notify: {
    icon: Bell,
    label: "Notification",
    color: "text-success",
    ring: "ring-success/30",
    bg: "bg-success/10",
  },
} as const;

export function FlowNode({ data, selected }: NodeProps<FlowNodeData>) {
  const m = kindMeta[data.kind];
  const Icon = m.icon;
  const isTrigger = data.kind === "webhook" || data.kind === "cron";
  return (
    <div
      className={cn(
        "group relative w-[230px] rounded-xl border bg-[oklch(0.22_0.035_270)] p-3 shadow-[var(--shadow-elegant)] transition-all",
        selected
          ? "border-primary/60 shadow-[var(--shadow-glow)]"
          : "border-border hover:border-primary/40",
        data.status === "running" && "animate-pulse-glow",
      )}
    >
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary"
        />
      )}
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-inset",
            m.bg,
            m.ring,
          )}
        >
          <Icon className={cn("h-4 w-4", m.color)} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] uppercase tracking-wider text-muted-foreground">
            {m.label}
          </p>
          <p className="truncate text-sm font-semibold leading-tight">{data.title}</p>
        </div>
      </div>
      {data.subtitle && (
        <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">{data.subtitle}</p>
      )}
      {data.status && (
        <div className="mt-2 flex items-center justify-between">
          <StatusBadge status={data.status} />
          <span className="font-mono text-[10px] text-muted-foreground">412ms</span>
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-background !bg-primary"
      />
    </div>
  );
}
