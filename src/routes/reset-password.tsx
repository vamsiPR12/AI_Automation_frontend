import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Field } from "@/components/common/Fields";
import { stringSearch } from "@/components/common/search";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { FormError, PasswordInput, SubmitButton } from "@/components/layout/authForm";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/services/api";
import { authService } from "@/services/authService";
import { passwordSchema, validate } from "@/utils/validation";

export const Route = createFileRoute("/reset-password")({
  validateSearch: stringSearch(["token"] as const),
  head: () => pageHead("Reset password", "Choose a new password for your AI Automation Platform account.", true),
  component: ResetPasswordPage,
});

const schema = z
  .object({ password: passwordSchema, confirmPassword: z.string().min(1, "Confirm your password") })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = validate(schema, { password, confirmPassword });
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    if (!token) return setFormError("This reset link is missing its token. Request a new link.");
    setPending(true);
    try {
      await authService.resetPassword(token, result.data.password);
      setDone(true);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password you don't use elsewhere."
      footer={<Link to="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>}
    >
      {done ? (
        <div className="rounded-xl border bg-card p-6 text-center shadow-card">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-success-soft text-success"><CheckCircle2 className="size-5" aria-hidden /></span>
          <p className="mt-3 text-sm font-medium">Password updated</p>
          <p className="mt-1 text-sm text-muted-foreground">You can now sign in with your new password.</p>
          <Button asChild className="mt-4"><Link to="/login">Go to sign in</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={formError} />
          <Field label="New Password" error={errors["password"]} hint="At least 8 characters" required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <Field label="Confirm Password" error={errors["confirmPassword"]} required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />}
          </Field>
          <SubmitButton pending={pending}>Update password</SubmitButton>
        </form>
      )}
    </AuthLayout>
  );
}
