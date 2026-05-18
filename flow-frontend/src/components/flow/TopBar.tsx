import { Search, Command, Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export function TopBar({
  title,
  subtitle,
  action,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border bg-background/70 px-4 backdrop-blur-xl md:px-6">
      <div className="min-w-0 flex-1">
        {title && <h1 className="truncate text-sm font-semibold tracking-tight">{title}</h1>}
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="hidden md:flex items-center gap-2 rounded-md glass px-3 py-1.5 text-sm text-muted-foreground w-72">
        <Search className="h-4 w-4" />
        <span className="flex-1 text-xs">Search workflows, executions…</span>
        <kbd className="inline-flex items-center gap-0.5 rounded border border-border bg-background/60 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
          <Command className="h-3 w-3" />K
        </kbd>
      </div>
      <Button variant="ghost" size="icon" className="text-muted-foreground">
        <Bell className="h-4 w-4" />
      </Button>
      {action ?? (
        <Button asChild variant="hero" size="sm">
          <Link to="/workflows/builder">
            <Plus className="h-4 w-4" />
            New workflow
          </Link>
        </Button>
      )}
    </header>
  );
}
