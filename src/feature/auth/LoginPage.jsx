import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import useAuth from "@/hooks/useAuth";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Loader2,
  Gamepad2,
  AlertCircle,
  MarkGlyph,
  CrosshairMark,
} from "@/components/icons";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const errs = {};
    if (!email.trim()) errs.email = "Email is required";
    if (!password) errs.password = "Password is required";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch {
      setError("That email or password isn't right. Ask your manager if you need a reset.");
      setShake(true);
      setTimeout(() => setShake(false), 400);
    } finally {
      setBusy(false);
    }
  };

  const Logo = ({ className }) =>
    !logoError ? (
      <img
        src="/icon.svg"
        alt=""
        onError={() => setLogoError(true)}
        className={className}
      />
    ) : (
      <MarkGlyph className={className} />
    );

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-[IBM Plex Sans,sans-serif]">
      <div className="grid min-h-screen md:grid-cols-2">
        {/* Brand / HUD panel */}
        <div className="relative hidden overflow-hidden border-r border-border bg-card md:flex md:flex-col md:justify-between">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(ellipse at center, transparent 35%, hsl(var(--card)) 90%)" }}
          />

          <div className="relative z-10 p-10">
            <span className="font-mono-ui text-xs uppercase tracking-widest text-muted-foreground">
              Staff Terminal
            </span>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center">
            <div className="animate-sniper-snap">
              <CrosshairMark className="h-56 w-56" />
            </div>
          </div>

          <div className="relative z-10 p-10">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background/60 text-primary">
                <Logo className="h-5 w-5" />
              </span>
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                Sniper PlayStation
              </h1>
            </div>
            <p className="max-w-xs text-sm text-muted-foreground">
              Station control for staff. Sign in to manage sessions, bookings, and billing.
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div className="relative flex items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-sm">
            {/* Compact header, mobile only */}
            <div className="mb-8 flex items-center gap-3 md:hidden">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
                <Logo className="h-6 w-6" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold leading-tight">
                  Sniper PlayStation
                </p>
                <p className="font-mono-ui text-xs uppercase tracking-widest text-muted-foreground">
                  Staff Terminal
                </p>
              </div>
            </div>

            <div className="mb-6">
              <p className="font-mono-ui text-xs uppercase tracking-widest text-primary">
                Sign In
              </p>
              <h2 className="font-display mt-1 text-2xl font-semibold tracking-tight">
                Welcome back
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Use the email and password your manager set up for you.
              </p>
            </div>

            <div className="relative">
              <span className="pointer-events-none absolute -left-px -top-px z-10 h-3 w-3 border-l border-t border-primary/50" />
              <span className="pointer-events-none absolute -right-px -top-px z-10 h-3 w-3 border-r border-t border-primary/50" />
              <span className="pointer-events-none absolute -bottom-px -left-px z-10 h-3 w-3 border-b border-l border-primary/50" />
              <span className="pointer-events-none absolute -bottom-px -right-px z-10 h-3 w-3 border-b border-r border-primary/50" />

              <Card className={`border-border shadow-xl shadow-black/20 ${shake ? "animate-sniper-shake" : ""}`}>
                <CardContent className="pt-6">
                  <form onSubmit={submit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-sm font-medium">
                        Email
                      </Label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="email"
                          type="email"
                          autoComplete="email"
                          autoFocus
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: "" });
                          }}
                          placeholder="you@sniperplaystation.com"
                          className="h-11 pl-10"
                        />
                        {fieldErrors.email && <p className="mt-1 text-xs text-destructive">{fieldErrors.email}</p>}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-sm font-medium">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: "" });
                          }}
                          placeholder="••••••••"
                          className="h-11 pl-10 pr-10"
                        />
                        {fieldErrors.password && <p className="mt-1 text-xs text-destructive">{fieldErrors.password}</p>}
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-4 w-4 rounded border-border bg-input accent-primary"
                      />
                      Keep me signed in on this device
                    </label>

                    {error && (
                      <div
                        role="alert"
                        aria-live="assertive"
                        className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {error}
                      </div>
                    )}

                    <Button type="submit" className="h-11 w-full text-sm font-semibold" disabled={busy}>
                      {busy ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Gamepad2 className="mr-2 h-4 w-4" />
                      )}
                      Sign in
                    </Button>
                  </form>

                  <Separator className="my-6" />

                  <p className="text-center text-xs leading-relaxed text-muted-foreground">
                    Can't sign in? Contact your manager or shift lead.
                  </p>
                </CardContent>
              </Card>
            </div>

            <p className="mt-8 text-center text-xs text-muted-foreground/60">
              Sniper PlayStation &copy; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
