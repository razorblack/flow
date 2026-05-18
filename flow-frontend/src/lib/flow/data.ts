export type ExecStatus = "running" | "success" | "failed" | "paused" | "killed" | "queued";

export const statusMeta: Record<
  ExecStatus,
  { label: string; dot: string; bg: string; text: string; ring: string }
> = {
  running: {
    label: "Running",
    dot: "bg-info",
    bg: "bg-info/10",
    text: "text-info",
    ring: "ring-info/30",
  },
  success: {
    label: "Success",
    dot: "bg-success",
    bg: "bg-success/10",
    text: "text-success",
    ring: "ring-success/30",
  },
  failed: {
    label: "Failed",
    dot: "bg-destructive",
    bg: "bg-destructive/10",
    text: "text-destructive",
    ring: "ring-destructive/30",
  },
  paused: {
    label: "Paused",
    dot: "bg-warning",
    bg: "bg-warning/10",
    text: "text-warning",
    ring: "ring-warning/30",
  },
  killed: {
    label: "Killed",
    dot: "bg-muted-foreground",
    bg: "bg-muted/40",
    text: "text-muted-foreground",
    ring: "ring-white/10",
  },
  queued: {
    label: "Queued",
    dot: "bg-accent",
    bg: "bg-accent/10",
    text: "text-accent",
    ring: "ring-accent/30",
  },
};

export type Workflow = {
  id: string;
  name: string;
  description: string;
  trigger: "webhook" | "cron";
  triggerDetail: string;
  runs: number;
  successRate: number;
  lastRun: string;
  status: ExecStatus;
  updatedAt: string;
};

export const workflows: Workflow[] = [
  {
    id: "wf_01",
    name: "Stripe Payment Sync",
    description: "Sync Stripe events into warehouse and notify Slack on failures.",
    trigger: "webhook",
    triggerDetail: "POST /hooks/stripe",
    runs: 12483,
    successRate: 99.2,
    lastRun: "12s ago",
    status: "running",
    updatedAt: "2h ago",
  },
  {
    id: "wf_02",
    name: "Nightly DB Snapshot",
    description: "Snapshot production Postgres to S3 cold storage.",
    trigger: "cron",
    triggerDetail: "0 3 * * *",
    runs: 482,
    successRate: 100,
    lastRun: "8h ago",
    status: "success",
    updatedAt: "1d ago",
  },
  {
    id: "wf_03",
    name: "User Onboarding",
    description: "Send welcome email, create workspace, provision API key.",
    trigger: "webhook",
    triggerDetail: "POST /hooks/signup",
    runs: 8721,
    successRate: 97.4,
    lastRun: "1m ago",
    status: "running",
    updatedAt: "3h ago",
  },
  {
    id: "wf_04",
    name: "Invoice Reminder",
    description: "Cron sweep over outstanding invoices, send reminders.",
    trigger: "cron",
    triggerDetail: "0 9 * * 1-5",
    runs: 211,
    successRate: 92.1,
    lastRun: "2h ago",
    status: "failed",
    updatedAt: "5h ago",
  },
  {
    id: "wf_05",
    name: "Lead Enrichment",
    description: "Enrich inbound leads via Clearbit and route to CRM.",
    trigger: "webhook",
    triggerDetail: "POST /hooks/lead",
    runs: 3204,
    successRate: 98.8,
    lastRun: "30s ago",
    status: "paused",
    updatedAt: "12h ago",
  },
  {
    id: "wf_06",
    name: "Analytics Rollup",
    description: "Hourly rollup of event tables into materialized views.",
    trigger: "cron",
    triggerDetail: "0 * * * *",
    runs: 9120,
    successRate: 99.9,
    lastRun: "11m ago",
    status: "success",
    updatedAt: "1h ago",
  },
];

export type Execution = {
  id: string;
  workflowId: string;
  workflowName: string;
  status: ExecStatus;
  startedAt: string;
  duration: string;
  retries: number;
  trigger: "webhook" | "cron";
};

export const executions: Execution[] = [
  {
    id: "ex_8f2a",
    workflowId: "wf_01",
    workflowName: "Stripe Payment Sync",
    status: "running",
    startedAt: "12s ago",
    duration: "12.4s",
    retries: 0,
    trigger: "webhook",
  },
  {
    id: "ex_8f29",
    workflowId: "wf_03",
    workflowName: "User Onboarding",
    status: "success",
    startedAt: "1m ago",
    duration: "842ms",
    retries: 0,
    trigger: "webhook",
  },
  {
    id: "ex_8f28",
    workflowId: "wf_04",
    workflowName: "Invoice Reminder",
    status: "failed",
    startedAt: "2h ago",
    duration: "4.2s",
    retries: 3,
    trigger: "cron",
  },
  {
    id: "ex_8f27",
    workflowId: "wf_06",
    workflowName: "Analytics Rollup",
    status: "success",
    startedAt: "11m ago",
    duration: "1.9s",
    retries: 0,
    trigger: "cron",
  },
  {
    id: "ex_8f26",
    workflowId: "wf_05",
    workflowName: "Lead Enrichment",
    status: "paused",
    startedAt: "30s ago",
    duration: "—",
    retries: 0,
    trigger: "webhook",
  },
  {
    id: "ex_8f25",
    workflowId: "wf_02",
    workflowName: "Nightly DB Snapshot",
    status: "success",
    startedAt: "8h ago",
    duration: "92.1s",
    retries: 0,
    trigger: "cron",
  },
  {
    id: "ex_8f24",
    workflowId: "wf_01",
    workflowName: "Stripe Payment Sync",
    status: "killed",
    startedAt: "1d ago",
    duration: "—",
    retries: 1,
    trigger: "webhook",
  },
];

export const activitySeries = Array.from({ length: 24 }, (_, i) => ({
  hour: `${i}:00`,
  success: 40 + Math.round(Math.sin(i / 2) * 18 + Math.random() * 12 + 30),
  failed: Math.max(0, Math.round(Math.cos(i / 3) * 4 + Math.random() * 5)),
}));

export const successRateSeries = Array.from({ length: 14 }, (_, i) => ({
  day: `D${i + 1}`,
  rate: 95 + Math.round(Math.random() * 50) / 10,
}));

export const workers = [
  { id: "wk-eu-1a", region: "eu-west-1", load: 62, status: "healthy" as const },
  { id: "wk-eu-1b", region: "eu-west-1", load: 41, status: "healthy" as const },
  { id: "wk-us-2a", region: "us-east-2", load: 88, status: "healthy" as const },
  { id: "wk-us-2b", region: "us-east-2", load: 12, status: "idle" as const },
  { id: "wk-ap-1a", region: "ap-south-1", load: 73, status: "healthy" as const },
  { id: "wk-ap-1b", region: "ap-south-1", load: 0, status: "offline" as const },
];

export const sampleLogs = [
  { t: "12:04:22.118", level: "info" as const, msg: "execution started", node: "trigger" },
  { t: "12:04:22.142", level: "info" as const, msg: "webhook payload parsed", node: "trigger" },
  {
    t: "12:04:22.198",
    level: "info" as const,
    msg: "→ http.request POST https://api.stripe.com/v1/charges",
    node: "http_1",
  },
  { t: "12:04:22.611", level: "info" as const, msg: "← 200 OK in 412ms", node: "http_1" },
  {
    t: "12:04:22.620",
    level: "debug" as const,
    msg: '{"id":"ch_3Q...","amount":4200,"currency":"usd"}',
    node: "http_1",
  },
  {
    t: "12:04:22.704",
    level: "info" as const,
    msg: "condition: amount > 1000 → true",
    node: "cond_1",
  },
  {
    t: "12:04:22.890",
    level: "warn" as const,
    msg: "rate limit headroom 12% — backing off",
    node: "http_2",
  },
  {
    t: "12:04:23.041",
    level: "info" as const,
    msg: "→ slack.notify #payments-ops",
    node: "notify_1",
  },
  { t: "12:04:23.244", level: "info" as const, msg: "✓ delivered", node: "notify_1" },
];
