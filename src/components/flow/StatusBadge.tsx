import { cn } from "@/lib/utils";
import { statusMeta, type ExecStatus } from "@/lib/flow/data";

export function StatusBadge({ status, className }: { status: ExecStatus; className?: string }) {
  const m = statusMeta[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        m.bg,
        m.text,
        m.ring,
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          m.dot,
          status === "running" && "animate-pulse-glow",
        )}
      />
      {m.label}
    </span>
  );
}
