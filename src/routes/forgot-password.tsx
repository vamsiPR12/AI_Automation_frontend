import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Field } from "@/components/common/Fields";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { FormError, SubmitButton } from "@/components/layout/authForm";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/services/api";
import { authService } from "@/services/authService";
import { emailSchema, validate } from "@/utils/validation";

export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Forgot password", "Request a link to reset your AI Automation Platform password.", true),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { mode } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = validate(z.object({ email: emailSchema }), { email });
    if (!result.ok) return setError(result.errors["email"]);
    setError(undefined);
    setPending(true);
    try {
      await authService.forgotPassword(result.data.email);
      setSent(true);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to reset it."
      footer={<Link to="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>}
    >
      {sent ? (
        <div className="rounded-xl border bg-card p-6 text-center shadow-card">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-success-soft text-success"><MailCheck className="size-5" aria-hidden /></span>
          <p className="mt-3 text-sm font-medium">Check your inbox</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "demo"
              ? "Demo mode: no email was sent. Continue to the reset screen to preview it."
              : `If an account exists for ${email}, a reset link is on its way.`}
          </p>
          {mode === "demo" && (
            <Button asChild variant="outline" className="mt-4">
              <Link to="/reset-password" search={{ token: "demo" }}>Open reset screen</Link>
            </Button>
          )}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <Field label="Email" error={error} required>
            {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <SubmitButton pending={pending}>Send reset link</SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
