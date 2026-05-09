import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AppShell } from "@/components/flow/AppShell";
import { StatusBadge } from "@/components/flow/StatusBadge";
import { Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/executions")({
  head: () => ({
    meta: [
      { title: "Executions — FLOW" },
      { name: "description", content: "Monitor live and historical workflow executions." },
    ],
  }),
  beforeLoad: () => requireAuth(),
  component: ExecutionsLayout,
});

function ExecutionsLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const executionsQuery = useQuery({
    queryKey: ["executions"],
    queryFn: async () => {
      const records = await api.executions.listForCurrentUser();
      return records.map(api.ui.toExecutionRow);
    },
  });
  if (path !== "/executions") return <Outlet />;
  const executions = executionsQuery.data ?? [];
  return (
    <AppShell title="Executions" subtitle="Live observability across workers">
      <div className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by id, workflow…"
              className="pl-9 glass border-border h-10"
            />
          </div>
          <button className="inline-flex items-center gap-2 rounded-md glass px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
            <Filter className="h-4 w-4" />
            Status
          </button>
        </div>

        {executionsQuery.isLoading && (
          <div className="rounded-xl glass p-5 text-sm text-muted-foreground">
            Loading executions…
          </div>
        )}
        {executionsQuery.isError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
            {executionsQuery.error instanceof Error
              ? executionsQuery.error.message
              : "Failed to load executions"}
          </div>
        )}

        <div className="rounded-xl glass overflow-hidden">
          <div className="grid grid-cols-12 gap-3 border-b border-border bg-white/[0.02] px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <div className="col-span-4">Workflow</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Trigger</div>
            <div className="col-span-2">Started</div>
            <div className="col-span-1 text-right">Duration</div>
            <div className="col-span-1 text-right">Retries</div>
          </div>
          <div className="divide-y divide-border">
            {executions.map((e) => (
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
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
