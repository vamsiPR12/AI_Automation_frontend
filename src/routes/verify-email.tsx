import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { FormError, SubmitButton } from "@/components/layout/authForm";
import { FullScreenLoader } from "@/components/layout/FullScreenLoader";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/services/api";
import { authService } from "@/services/authService";

export const Route = createFileRoute("/verify-email")({
  head: () => pageHead("Verify email", "Confirm your email address to finish creating your account."),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { status, user, business, mode, verifyEmail, logout } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);

  if (status === "loading") return <FullScreenLoader />;
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (user?.emailVerified) return <Navigate to={business?.onboardingCompleted ? "/dashboard" : "/onboarding"} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return setFormError("Enter the 6-digit code.");
    setFormError(null);
    setPending(true);
    try {
      await verifyEmail(code);
      await navigate({ to: "/onboarding" });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await authService.resendVerification();
      toast.success(mode === "demo" ? "Demo mode: no email is sent. Enter any 6 digits." : "A new code has been sent.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={`Enter the 6-digit code sent to ${user?.email ?? "your email"}.`}
      footer={<button type="button" className="font-medium text-primary hover:underline" onClick={() => void logout().then(() => navigate({ to: "/login" }))}>Use a different account</button>}
    >
      <form onSubmit={submit} className="space-y-5">
        <FormError message={formError} />
        <InputOTP maxLength={6} value={code} onChange={setCode} aria-label="Verification code">
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} className="size-11 bg-card text-base" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <SubmitButton pending={pending}>Verify email</SubmitButton>
        <Button type="button" variant="ghost" className="w-full" disabled={resending} onClick={() => void resend()}>
          Resend code
        </Button>
      </form>
    </AuthLayout>
  );
}
