import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Coffee, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [
      { title: "Verify Email — Brewlytics" },
      {
        name: "description",
        content: "Verify your email to create your cafe account.",
      },
    ],
  }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/auth/send-verification", { email: email.trim() });
      setStep("code");
      
      // In development, fetch the code from the dev endpoint
      if (import.meta.env.DEV) {
        try {
          const response = await api.get<{ code: string }>(`/auth/dev/verification-code/${encodeURIComponent(email.trim())}`);
          setDevCode(response.code);
        } catch {
          // Ignore errors in fetching dev code
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/auth/verify-email", { email: email.trim(), code: code.trim() });
      // Navigate to registration with verified email
      navigate({ to: "/register", search: { email: email.trim() } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/auth/send-verification", { email: email.trim() });
      setError(null);
      
      // In development, fetch the new code
      if (import.meta.env.DEV) {
        try {
          const response = await api.get<{ code: string }>(`/auth/dev/verification-code/${encodeURIComponent(email.trim())}`);
          setDevCode(response.code);
        } catch {
          // Ignore errors
        }
      }
      
      alert("Verification code resent!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend code.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Coffee className="h-5 w-5" />
          </div>
          <span className="font-display text-2xl font-semibold">Brewlytics</span>
        </Link>

        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          {step === "email" ? (
            <>
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Mail className="h-8 w-8 text-primary" />
              </div>
              <h1 className="font-display text-3xl font-semibold">Verify your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Enter your email address to receive a verification code.
              </p>

              <form onSubmit={handleSendCode} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@cafe.com"
                    className="mt-1.5"
                    required
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Verification Code"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link to="/login" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Mail className="h-8 w-8 text-primary" />
              </div>
              <h1 className="font-display text-3xl font-semibold">Enter verification code</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We sent a 6-digit code to <strong>{email}</strong>
              </p>

              {devCode && (
                <div className="mt-4 rounded-lg border-2 border-primary bg-primary/10 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">Development Mode</p>
                  <p className="mt-1 text-sm text-muted-foreground">Your verification code is:</p>
                  <p className="mt-2 font-mono text-3xl font-bold tracking-widest text-primary">{devCode}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    This is shown because you're in development mode. In production, the code will be sent to your email.
                  </p>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="code">Verification Code</Label>
                  <Input
                    id="code"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    className="mt-1.5 text-center text-2xl tracking-widest"
                    maxLength={6}
                    required
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={submitting || code.length !== 6}>
                  {submitting ? "Verifying..." : "Verify Email"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={submitting}
                    className="font-medium text-primary hover:underline disabled:opacity-50"
                  >
                    Resend code
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
