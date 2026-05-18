import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Workflow, Activity, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/workflows", label: "Workflows", icon: Workflow },
  { to: "/executions", label: "Executions", icon: Activity },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to: string, exact?: boolean) =>
    exact ? path === to : path === to || path.startsWith(to + "/");
  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2 px-5 border-b border-sidebar-border">
        <div className="flex h-7 w-7 items-center justify-center rounded-md [background:var(--gradient-primary)] shadow-[var(--shadow-glow)]">
          <Sparkles className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-semibold tracking-tight">FLOW</span>
        <span className="ml-auto rounded-md border border-sidebar-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          v1.4
        </span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        {items.map((it) => {
          const active = isActive(it.to, it.exact);
          return (
            <Link
              key={it.to}
              to={it.to}
              className={cn(
                "group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-white/[0.06] text-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.06)]"
                  : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground",
              )}
            >
              <it.icon
                className={cn(
                  "h-4 w-4",
                  active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              {it.label}
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
              )}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-lg glass p-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full [background:var(--gradient-primary)] grid place-items-center text-xs font-semibold text-primary-foreground">
            AK
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Alex Kim</p>
            <p className="truncate text-xs text-muted-foreground">acme · production</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
