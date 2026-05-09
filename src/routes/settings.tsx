import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/flow/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Copy, KeyRound, Eye } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — FLOW" },
      { name: "description", content: "Profile, API keys, and workspace settings." },
    ],
  }),
  component: Settings,
});

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      </div>
      <div className="lg:col-span-2 rounded-xl glass p-5 space-y-4">{children}</div>
    </section>
  );
}

function Settings() {
  return (
    <AppShell title="Settings" subtitle="Workspace · acme">
      <div className="mx-auto max-w-[1100px] space-y-10 p-4 md:p-6">
        <Section title="Profile" desc="Your account information and display preferences.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-xs">Name</Label>
              <Input defaultValue="Alex Kim" className="glass border-border" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Email</Label>
              <Input defaultValue="alex@acme.dev" className="glass border-border" />
            </div>
          </div>
          <div className="flex justify-end">
            <Button variant="hero" size="sm">
              Save changes
            </Button>
          </div>
        </Section>

        <Section title="API keys" desc="Programmatic access to the FLOW orchestration API.">
          {[
            { name: "production", key: "fl_live_••••••••••••••••XJ2k" },
            { name: "ci-runner", key: "fl_live_••••••••••••••••aP9m" },
          ].map((k) => (
            <div
              key={k.name}
              className="flex items-center gap-3 rounded-lg border border-border bg-white/[0.02] p-3"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                <KeyRound className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{k.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{k.key}</p>
              </div>
              <Button variant="ghost" size="icon">
                <Eye className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <div className="flex justify-end">
            <Button variant="glass" size="sm">
              Generate new key
            </Button>
          </div>
        </Section>

        <Section title="Webhook secret" desc="Used to verify inbound trigger payloads.">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-white/[0.02] p-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs text-muted-foreground">
                whsec_••••••••••••••••••••••••gT
              </p>
            </div>
            <Button variant="ghost" size="icon">
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="glass" size="sm">
              Rotate
            </Button>
          </div>
        </Section>

        <Section title="Appearance" desc="Theme and display preferences.">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Dark theme</p>
              <p className="text-xs text-muted-foreground">
                FLOW is optimized for low-light environments.
              </p>
            </div>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Reduce motion</p>
              <p className="text-xs text-muted-foreground">Disable execution pulse animations.</p>
            </div>
            <Switch />
          </div>
        </Section>
      </div>
    </AppShell>
  );
}
