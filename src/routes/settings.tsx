import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/flow/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Copy, KeyRound, Eye } from "lucide-react";
import { api } from "@/lib/api";
import { requireAuth } from "@/lib/auth-guard";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — FLOW" },
      { name: "description", content: "Profile, API keys, and workspace settings." },
    ],
  }),
  beforeLoad: () => requireAuth(),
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
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: api.users.me,
  });
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (meQuery.data) {
      setFirstName(meQuery.data.first_name ?? "");
      setLastName(meQuery.data.last_name ?? "");
      setEmail(meQuery.data.email ?? "");
    }
  }, [meQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () => api.users.update({ firstName, lastName }),
    onSuccess: () => {
      toast.success("Profile updated");
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () => api.users.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    },
  });

  return (
    <AppShell title="Settings" subtitle="Workspace · acme">
      <div className="mx-auto max-w-[1100px] space-y-10 p-4 md:p-6">
        {meQuery.isError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            {meQuery.error instanceof Error ? meQuery.error.message : "Failed to load profile"}
          </div>
        )}
        <Section title="Profile" desc="Your account information and display preferences.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-xs">First name</Label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="glass border-border"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Last name</Label>
              <Input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="glass border-border"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-xs">Email</Label>
              <Input value={email} disabled className="glass border-border" />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              variant="hero"
              size="sm"
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending}
            >
              Save changes
            </Button>
          </div>
        </Section>

        <Section title="Password" desc="Update your account password.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-xs">Current password</Label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="glass border-border"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">New password</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="glass border-border"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              variant="glass"
              size="sm"
              onClick={() => passwordMutation.mutate()}
              disabled={passwordMutation.isPending}
            >
              Update password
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
