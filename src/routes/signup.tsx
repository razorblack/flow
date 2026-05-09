import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Github, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account — FLOW" },
      { name: "description", content: "Create a FLOW workspace account." },
    ],
  }),
  component: Signup,
});

function NodePreview({
  x,
  y,
  label,
  kind,
  delay = 0,
}: {
  x: number;
  y: number;
  label: string;
  kind: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      style={{ left: x, top: y }}
      className="absolute w-44 rounded-lg border border-border bg-[oklch(0.22_0.035_270)] p-2.5 shadow-[var(--shadow-elegant)]"
    >
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{kind}</p>
      <p className="text-sm font-semibold">{label}</p>
    </motion.div>
  );
}

function Signup() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault?.();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, first_name: firstName, last_name: lastName }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || "Signup failed");
      toast.success("Account created — please sign in");
      router.navigate("/login");
    } catch (err: any) {
      toast.error(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-border bg-sidebar lg:block">
        <div className="bg-grid absolute inset-0 opacity-40" />
        <div
          className="absolute inset-x-0 top-0 h-72"
          style={{ background: "var(--gradient-glow)" }}
        />
        <div className="relative z-10 flex h-full flex-col p-10">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md [background:var(--gradient-primary)] shadow-[var(--shadow-glow)]">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-base font-semibold tracking-tight">FLOW</span>
          </div>
          <div className="my-auto max-w-md">
            <h2 className="text-4xl font-semibold leading-tight tracking-tight">
              Spin up distributed <span className="text-gradient">workflow control</span> in
              minutes.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Create your FLOW workspace to manage DAG-based workflows, queue-backed executions, and
              first-class pause and stop controls.
            </p>
          </div>
          <div className="relative h-72">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 280" fill="none">
              <path
                d="M 120 55 C 220 55 220 120 320 120"
                stroke="oklch(0.7 0.18 265)"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-dash"
              />
              <path
                d="M 120 200 C 220 200 220 130 320 130"
                stroke="oklch(0.7 0.2 295)"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-dash"
              />
              <path
                d="M 480 120 C 540 120 540 120 600 120"
                stroke="oklch(0.72 0.18 155)"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-dash"
              />
            </svg>
            <NodePreview x={20} y={20} kind="Signup" label="Create workspace" delay={0.1} />
            <NodePreview x={20} y={170} kind="Auth" label="JWT + refresh token" delay={0.2} />
            <NodePreview x={300} y={95} kind="Flow" label="Build first DAG" delay={0.3} />
            <NodePreview x={460} y={95} kind="Workers" label="Scale execution" delay={0.4} />
          </div>
          <p className="text-xs text-muted-foreground">
            © 2026 FLOW Labs · orchestration for distributed teams.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm space-y-6 rounded-2xl glass-strong p-8"
        >
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Start using FLOW to orchestrate your workflows
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="glass" className="w-full">
              <Github className="h-4 w-4" />
              GitHub
            </Button>
            <Button variant="glass" className="w-full">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.62 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.83 3.86 14.69 3 12 3 6.98 3 3 7 3 12s3.98 9 9 9c5.2 0 8.62-3.65 8.62-8.79 0-.59-.06-1.04-.27-1.11Z"
                />
              </svg>
              Google
            </Button>
          </div>

          <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">First name</Label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                type="text"
                placeholder="Alex"
                className="glass border-border"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Last name</Label>
              <Input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                type="text"
                placeholder="Kim"
                className="glass border-border"
              />
            </div>

            <div className="space-y-3 col-span-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  placeholder="you@company.com"
                  className="glass border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Password</Label>
                <Input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  placeholder="Create a strong password"
                  className="glass border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Confirm password</Label>
                <Input
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  type="password"
                  placeholder="Repeat your password"
                  className="glass border-border"
                />
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                By creating an account you agree to FLOW&apos;s terms and acknowledge that
                workflows, executions, and logs are stored in PostgreSQL.
              </p>

              <Button type="submit" variant="hero" className="w-full" disabled={loading}>
                {loading ? "Creating..." : "Create account"}
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="text-foreground hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
