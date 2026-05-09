import { createFileRoute, Link } from "@tanstack/react-router";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Github } from "lucide-react";
import { motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, setAuthSession } from "@/lib/api";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — FLOW" },
      { name: "description", content: "Sign in to FLOW orchestration." },
    ],
  }),
  component: Login,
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

function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.auth.login({ email, password });
      setAuthSession(data.access_token, data.refresh_token);
      toast.success("Signed in successfully");
      router.navigate({ to: "/" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: branding */}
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
              Build distributed <span className="text-gradient">workflows</span> visually.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              FLOW orchestrates DAG-based workflows across distributed workers — webhook and cron
              triggered, with first-class pause and kill controls.
            </p>
          </div>
          <div className="relative h-72">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 280" fill="none">
              <path
                d="M 130 50 C 220 50 220 120 320 120"
                stroke="oklch(0.7 0.18 265)"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-dash"
              />
              <path
                d="M 130 200 C 220 200 220 130 320 130"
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
            <NodePreview x={20} y={20} kind="Webhook" label="On Stripe Event" delay={0.1} />
            <NodePreview x={20} y={170} kind="Cron" label="0 3 * * *" delay={0.2} />
            <NodePreview x={300} y={95} kind="HTTP" label="Fetch Charge" delay={0.3} />
            <NodePreview x={460} y={95} kind="Notify" label="Slack #payments" delay={0.4} />
          </div>
          <p className="text-xs text-muted-foreground">
            © 2026 FLOW Labs · trusted by engineers at Linear, Vercel, Retool.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm space-y-6 rounded-2xl glass-strong p-8"
        >
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sign in to your FLOW workspace</p>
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
          <form className="space-y-3" onSubmit={onSubmit}>
            <div className="space-y-1.5">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                placeholder="you@company.com"
                className="glass border-border"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Password</Label>
                <a className="text-[11px] text-muted-foreground hover:text-foreground">Forgot?</a>
              </div>
              <Input
                type="password"
                placeholder="••••••••"
                className="glass border-border"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="hero" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          <p className="text-center text-xs text-muted-foreground">
            New here?{" "}
            <Link to="/signup" className="text-foreground hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
