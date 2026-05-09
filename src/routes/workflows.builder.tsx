import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";
import { AppShell } from "@/components/flow/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { FlowNode, type FlowNodeData } from "@/components/builder/FlowNode";
import {
  Webhook,
  Clock,
  Globe,
  GitBranch,
  Bell,
  Save,
  Upload,
  Play,
  Pause,
  Square,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { api } from "@/lib/api";
import { requireAuth } from "@/lib/auth-guard";
import { toast } from "sonner";

export const Route = createFileRoute("/workflows/builder")({
  head: () => ({
    meta: [
      { title: "Workflow Builder — FLOW" },
      { name: "description", content: "Visually build distributed DAG workflows." },
    ],
  }),
  beforeLoad: () => requireAuth(),
  component: Builder,
});

const nodeTypes = { flow: FlowNode };

const initialNodes: Node<FlowNodeData>[] = [
  {
    id: "1",
    type: "flow",
    position: { x: 40, y: 160 },
    data: {
      kind: "webhook",
      title: "On Stripe Event",
      subtitle: "POST /hooks/stripe",
      status: "success",
    },
  },
  {
    id: "2",
    type: "flow",
    position: { x: 340, y: 80 },
    data: {
      kind: "http",
      title: "Fetch Charge",
      subtitle: "GET stripe.com/charges",
      status: "success",
    },
  },
  {
    id: "3",
    type: "flow",
    position: { x: 340, y: 260 },
    data: {
      kind: "condition",
      title: "Amount > $10",
      subtitle: "amount > 1000",
      status: "success",
    },
  },
  {
    id: "4",
    type: "flow",
    position: { x: 660, y: 160 },
    data: {
      kind: "http",
      title: "Post to Warehouse",
      subtitle: "POST snowflake/ingest",
      status: "running",
    },
  },
  {
    id: "5",
    type: "flow",
    position: { x: 980, y: 160 },
    data: { kind: "notify", title: "Notify #payments", subtitle: "slack channel" },
  },
];

const initialEdges: Edge[] = [
  {
    id: "e1-2",
    source: "1",
    target: "2",
    animated: true,
    style: { stroke: "oklch(0.7 0.18 265)", strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(0.7 0.18 265)" },
  },
  {
    id: "e1-3",
    source: "1",
    target: "3",
    animated: true,
    style: { stroke: "oklch(0.7 0.18 265)", strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(0.7 0.18 265)" },
  },
  {
    id: "e2-4",
    source: "2",
    target: "4",
    animated: true,
    style: { stroke: "oklch(0.7 0.18 265)", strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(0.7 0.18 265)" },
  },
  {
    id: "e3-4",
    source: "3",
    target: "4",
    animated: true,
    style: { stroke: "oklch(0.7 0.18 265)", strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(0.7 0.18 265)" },
  },
  {
    id: "e4-5",
    source: "4",
    target: "5",
    style: { stroke: "oklch(1 0 0 / 0.18)", strokeWidth: 2, strokeDasharray: "6 6" },
    markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(1 0 0 / 0.4)" },
  },
];

const palette = [
  {
    kind: "webhook" as const,
    label: "Webhook Trigger",
    icon: Webhook,
    color: "text-accent",
    bg: "bg-accent/10",
    ring: "ring-accent/30",
  },
  {
    kind: "cron" as const,
    label: "Cron Trigger",
    icon: Clock,
    color: "text-info",
    bg: "bg-info/10",
    ring: "ring-info/30",
  },
  {
    kind: "http" as const,
    label: "HTTP Request",
    icon: Globe,
    color: "text-primary",
    bg: "bg-primary/10",
    ring: "ring-primary/30",
  },
  {
    kind: "condition" as const,
    label: "Condition",
    icon: GitBranch,
    color: "text-warning",
    bg: "bg-warning/10",
    ring: "ring-warning/30",
  },
  {
    kind: "notify" as const,
    label: "Notification",
    icon: Bell,
    color: "text-success",
    bg: "bg-success/10",
    ring: "ring-success/30",
  },
];

function Builder() {
  const router = useRouter();
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selected, setSelected] = useState<Node<FlowNodeData> | null>(initialNodes[3]);
  const [running, setRunning] = useState(true);
  const [paused, setPaused] = useState(false);
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);

  const onConnect = useCallback(
    (c: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...c,
            animated: true,
            style: { stroke: "oklch(0.7 0.18 265)", strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: "oklch(0.7 0.18 265)" },
          },
          eds,
        ),
      ),
    [setEdges],
  );

  const addNode = (kind: FlowNodeData["kind"], label: string) => {
    const id = `${Date.now()}`;
    setNodes((nds) =>
      nds.concat({
        id,
        type: "flow",
        position: { x: 200 + Math.random() * 400, y: 100 + Math.random() * 300 },
        data: { kind, title: label, subtitle: "Configure me" },
      }),
    );
  };

  const status: "running" | "paused" | "killed" | "success" = paused
    ? "paused"
    : running
      ? "running"
      : "killed";

  const jsonPreview = useMemo(() => JSON.stringify(selected?.data ?? {}, null, 2), [selected]);

  const buildDag = useCallback(() => {
    const dagNodes = nodes.map((node) => {
      const type =
        node.data.kind === "webhook"
          ? "trigger:webhook"
          : node.data.kind === "cron"
            ? "trigger:cron"
            : node.data.kind;
      const config: Record<string, unknown> = {};
      if (node.data.kind === "condition" && node.data.subtitle) {
        config.expression = node.data.subtitle;
      }
      if (node.data.kind === "http" && node.data.subtitle) {
        config.url = node.data.subtitle;
        config.method = "GET";
      }
      if (node.data.kind === "notify" && node.data.subtitle) {
        config.email = node.data.subtitle;
      }

      return { id: node.id, type, config };
    });

    const dagEdges = edges.map((edge) => ({
      from: edge.source,
      to: edge.target,
      condition: "true",
    }));

    return { nodes: dagNodes, edges: dagEdges };
  }, [nodes, edges]);

  const saveWorkflow = useCallback(async () => {
    setSaving(true);
    try {
      const payload = {
        name: "Workflow from Builder",
        description: "Created from FLOW visual builder",
        dag: buildDag(),
        enabled: true,
      };
      const saved = workflowId
        ? await api.workflows.update(workflowId, payload)
        : await api.workflows.create(payload);
      setWorkflowId(saved.id);
      toast.success("Workflow saved");
      return saved.id;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save workflow");
      return null;
    } finally {
      setSaving(false);
    }
  }, [buildDag, workflowId]);

  const executeWorkflow = useCallback(async () => {
    setExecuting(true);
    try {
      let id = workflowId;
      if (!id) {
        id = await saveWorkflow();
      }
      if (!id) return;
      const execution = await api.executions.create(id);
      toast.success("Execution started");
      router.navigate({ to: "/executions/$id", params: { id: execution.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to execute workflow");
    } finally {
      setExecuting(false);
    }
  }, [workflowId, saveWorkflow, router]);

  return (
    <AppShell
      title="Stripe Payment Sync"
      subtitle={`v3 · last saved 2m ago · ${nodes.length} nodes`}
      action={
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
          <Button variant="glass" size="sm" onClick={saveWorkflow} disabled={saving}>
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button variant="glass" size="sm" onClick={saveWorkflow} disabled={saving}>
            <Upload className="h-3.5 w-3.5" />
            Publish
          </Button>
          {!running ? (
            <Button
              variant="hero"
              size="sm"
              onClick={async () => {
                setRunning(true);
                setPaused(false);
                await executeWorkflow();
              }}
              disabled={executing}
            >
              <Play className="h-3.5 w-3.5" />
              {executing ? "Executing..." : "Execute"}
            </Button>
          ) : paused ? (
            <Button variant="hero" size="sm" onClick={() => setPaused(false)}>
              <Play className="h-3.5 w-3.5" />
              Resume
            </Button>
          ) : (
            <Button variant="glass" size="sm" onClick={() => setPaused(true)}>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </Button>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setRunning(false);
              setPaused(false);
            }}
          >
            <Square className="h-3.5 w-3.5" />
            Kill
          </Button>
        </div>
      }
    >
      <div className="flex h-[calc(100vh-3.5rem)] min-h-0">
        {/* Palette */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar/60">
          <div className="border-b border-border p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Nodes
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Drag or click to add</p>
          </div>
          <div className="flex-1 space-y-1.5 overflow-auto p-3 scrollbar-thin">
            {palette.map((p) => (
              <button
                key={p.kind}
                onClick={() => addNode(p.kind, p.label)}
                className="group flex w-full items-center gap-3 rounded-lg border border-transparent p-2.5 text-left transition-all hover:border-border hover:bg-white/[0.03]"
              >
                <div
                  className={
                    "flex h-8 w-8 items-center justify-center rounded-md ring-1 ring-inset " +
                    p.bg +
                    " " +
                    p.ring
                  }
                >
                  <p.icon className={"h-4 w-4 " + p.color} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.label}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {p.kind === "webhook"
                      ? "HTTP entrypoint"
                      : p.kind === "cron"
                        ? "Schedule"
                        : p.kind === "http"
                          ? "External call"
                          : p.kind === "condition"
                            ? "Branch logic"
                            : "Slack/Email"}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <div className="m-3 rounded-lg glass p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Tip</p>
            Drag from a node's right handle to another node's left handle to connect.
          </div>
        </aside>

        {/* Canvas */}
        <div className="relative min-w-0 flex-1 bg-[oklch(0.16_0.025_270)]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, n) => setSelected(n as Node<FlowNodeData>)}
            onPaneClick={() => setSelected(null)}
            fitView
            proOptions={{ hideAttribution: true }}
            defaultEdgeOptions={{ animated: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color="oklch(1 0 0 / 0.08)"
            />
            <Controls className="!rounded-lg !border !border-border !bg-[oklch(0.22_0.035_270)] !shadow-[var(--shadow-elegant)] [&_button]:!border-border [&_button]:!bg-transparent [&_button]:!text-foreground [&_button:hover]:!bg-white/[0.05] [&_svg]:!fill-current" />
            <MiniMap
              className="!rounded-lg !border !border-border !bg-[oklch(0.22_0.035_270)]"
              maskColor="oklch(0.16 0.025 270 / 0.7)"
              nodeColor={() => "oklch(0.7 0.18 265)"}
              pannable
              zoomable
            />
          </ReactFlow>
        </div>

        {/* Config panel */}
        {selected && (
          <aside className="hidden xl:flex w-[360px] shrink-0 flex-col border-l border-border bg-sidebar/60 animate-fade-in">
            <div className="flex items-center justify-between border-b border-border p-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Configure</p>
                <p className="truncate text-sm font-semibold">{selected.data.title}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-white/[0.05]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-auto p-4 scrollbar-thin">
              <div className="space-y-2">
                <Label className="text-xs">Title</Label>
                <Input defaultValue={selected.data.title} className="glass border-border" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Endpoint</Label>
                <Input
                  defaultValue={selected.data.subtitle ?? ""}
                  className="glass border-border font-mono text-xs"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Headers</Label>
                <Textarea
                  rows={3}
                  defaultValue={`{\n  "Authorization": "Bearer {{secrets.STRIPE_KEY}}"\n}`}
                  className="glass border-border font-mono text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">Timeout (s)</Label>
                  <Input defaultValue="30" className="glass border-border" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Max retries</Label>
                  <Input defaultValue="3" className="glass border-border" />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg glass p-3">
                <div>
                  <p className="text-sm font-medium">Retry on failure</p>
                  <p className="text-xs text-muted-foreground">Exponential backoff</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div>
                <Label className="text-xs">Preview</Label>
                <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-border bg-[oklch(0.16_0.025_270)] p-3 font-mono text-[11px] leading-relaxed text-muted-foreground scrollbar-thin">
                  {jsonPreview}
                </pre>
              </div>
            </div>
            <div className="border-t border-border p-3">
              <Button variant="hero" className="w-full">
                <Save className="h-4 w-4" />
                Save node
              </Button>
            </div>
          </aside>
        )}
      </div>
    </AppShell>
  );
}
