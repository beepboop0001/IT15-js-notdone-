import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Coffee, ArrowLeft, Mail, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { api } from "@/lib/api";
import coffeeHero from "@/assets/coffee-hero.jpg";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — Brewlytics" },
      { name: "description", content: "Reset your Brewlytics account password." },
    ],
  }),
  component: ForgotPasswordPage,
});

type UserRole = "Owner" | "Manager" | "Accountant" | "Cashier";

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<UserRole>("Owner");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"role" | "contact" | "email" | "code" | "success">("role");
  const [verificationCode, setVerificationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedRole === "Cashier" || selectedRole === "Manager" || selectedRole === "Accountant") {
      setStep("contact");
    } else {
      setStep("email");
    }
  };

  const handleSendVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await api.post("/auth/send-password-reset", { email });
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", {
        email,
        code: verificationCode,
        newPassword,
      });
      setStep("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      {/* Hero */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[var(--accent)] to-[var(--secondary)] p-10 lg:flex">
        <div className="flex items-center gap-2 text-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Coffee className="h-5 w-5" />
          </div>
          <span className="font-display text-2xl font-semibold">Brewlytics</span>
        </div>
        <div className="relative">
          <img
            src={coffeeHero}
            alt="Cup of coffee with beans"
            width={1024}
            height={1024}
            className="mx-auto w-full max-w-md drop-shadow-xl"
          />
          <div className="mt-6 max-w-md">
            <h2 className="font-display text-3xl font-semibold leading-tight">
              Need help accessing your account?
            </h2>
            <p className="mt-3 text-muted-foreground">
              We'll help you reset your password based on your role in the organization.
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Brewlytics 2026</div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Coffee className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-semibold">Brewlytics</span>
          </div>

          <Link
            to="/login"
            className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>

          {/* Step 1: Select Role */}
          {step === "role" && (
            <>
              <h1 className="font-display text-3xl font-semibold">Forgot Password</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Select your role to continue with the password reset process.
              </p>

              <form onSubmit={handleRoleSubmit} className="mt-6 space-y-4">
                <div>
                  <Label>Your Role</Label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(["Owner", "Manager", "Accountant", "Cashier"] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setSelectedRole(role)}
                        className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                          selectedRole === role
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-card hover:bg-accent"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg">
                  Continue
                </Button>
              </form>
            </>
          )}

          {/* Step 2: Contact Message for Cashier/Manager/Accountant */}
          {step === "contact" && (
            <>
              <h1 className="font-display text-3xl font-semibold">Contact Your Supervisor</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Password reset for your role requires supervisor assistance.
              </p>

              <Alert className="mt-6">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {selectedRole === "Cashier" && (
                    <div>
                      <p className="font-medium mb-2">Contact your Branch Manager</p>
                      <p className="text-sm">
                        As a Cashier, your password can only be reset by your Branch Manager. 
                        Please contact them directly to request a password reset.
                      </p>
                    </div>
                  )}
                  {(selectedRole === "Manager" || selectedRole === "Accountant") && (
                    <div>
                      <p className="font-medium mb-2">Contact your Cafe Owner</p>
                      <p className="text-sm">
                        As a {selectedRole}, your password can only be reset by your Cafe Owner. 
                        Please contact them directly to request a password reset.
                      </p>
                    </div>
                  )}
                </AlertDescription>
              </Alert>

              <div className="mt-6 space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setStep("role")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => navigate({ to: "/login" })}
                >
                  Return to Sign In
                </Button>
              </div>
            </>
          )}

          {/* Step 3: Email Verification for Owner */}
          {step === "email" && (
            <>
              <h1 className="font-display text-3xl font-semibold">Reset Your Password</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Enter your email address and we'll send you a verification code.
              </p>

              <form onSubmit={handleSendVerification} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@example.com"
                    className="mt-1.5"
                    required
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Verification Code"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setStep("role")}
                >
                  Back
                </Button>
              </form>
            </>
          )}

          {/* Step 4: Enter Code and New Password */}
          {step === "code" && (
            <>
              <h1 className="font-display text-3xl font-semibold">Enter Verification Code</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We sent a 6-digit code to <strong>{email}</strong>
              </p>

              <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="code">Verification Code</Label>
                  <Input
                    id="code"
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="000000"
                    className="mt-1.5"
                    maxLength={6}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5"
                    required
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  {submitting ? "Resetting..." : "Reset Password"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setStep("email")}
                >
                  Back
                </Button>
              </form>
            </>
          )}

          {/* Step 5: Success */}
          {step === "success" && (
            <>
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                  <Mail className="h-8 w-8 text-success" />
                </div>
                <h1 className="mt-4 font-display text-3xl font-semibold">Password Reset Successful</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your password has been successfully reset. You can now sign in with your new password.
                </p>
              </div>

              <Button
                type="button"
                className="mt-6 w-full"
                size="lg"
                onClick={() => navigate({ to: "/login" })}
              >
                Sign In
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
