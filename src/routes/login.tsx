import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Field } from "@/components/common/Fields";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { FormError, GuestOnly, PasswordInput, SubmitButton } from "@/components/layout/authForm";
import { pageHead } from "@/components/layout/pageHead";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/services/api";
import { emailSchema, validate } from "@/utils/validation";

export const Route = createFileRoute("/login")({
  head: () => pageHead("Sign in", "Sign in to your AI Automation Platform workspace.", true),
  component: () => (
    <GuestOnly>
      <LoginPage />
    </GuestOnly>
  ),
});

const schema = z.object({ email: emailSchema, password: z.string().min(1, "Password is required") });

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = validate(schema, { email, password });
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    setPending(true);
    try {
      const session = await login({ ...result.data, rememberMe });
      await navigate({ to: session.business.onboardingCompleted ? "/dashboard" : "/onboarding" });
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your leads, calls and properties."
      footer={<>New to the platform? <Link to="/register" className="font-medium text-primary hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <Field label="Email" error={errors["email"]} required>
          {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />}
        </Field>
        <Field label="Password" error={errors["password"]} required>
          {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Checkbox id="remember" checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
            <Label htmlFor="remember" className="font-normal">Remember me</Label>
          </div>
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
        </div>
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>
    </AuthLayout>
  );
}
