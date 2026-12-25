import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Field } from "@/components/common/Fields";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { FormError, GuestOnly, PasswordInput, SubmitButton } from "@/components/layout/authForm";
import { pageHead } from "@/components/layout/pageHead";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/services/api";
import { emailSchema, passwordSchema, phoneSchema, requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Create account", "Create your AI Automation Platform account for your real estate business.", true),
  component: () => (
    <GuestOnly>
      <RegisterPage />
    </GuestOnly>
  ),
});

const schema = z
  .object({
    fullName: requiredText("Full name"),
    businessName: requiredText("Business name"),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

const EMPTY = { fullName: "", businessName: "", email: "", phone: "", password: "", confirmPassword: "" };

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = validate(schema, values);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    setPending(true);
    try {
      const { confirmPassword: _confirm, ...payload } = result.data;
      await register(payload);
      await navigate({ to: "/verify-email" });
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up your business workspace in a few minutes."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" error={errors["fullName"]} required>
            {(p) => <Input {...p} autoComplete="name" value={values.fullName} onChange={set("fullName")} />}
          </Field>
          <Field label="Business Name" error={errors["businessName"]} required>
            {(p) => <Input {...p} autoComplete="organization" value={values.businessName} onChange={set("businessName")} />}
          </Field>
        </div>
        <Field label="Email" error={errors["email"]} required>
          {(p) => <Input {...p} type="email" autoComplete="email" value={values.email} onChange={set("email")} />}
        </Field>
        <Field label="Phone Number" error={errors["phone"]} required>
          {(p) => <Input {...p} type="tel" autoComplete="tel" placeholder="+91 98480 12345" value={values.phone} onChange={set("phone")} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors["password"]} hint="At least 8 characters" required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={values.password} onChange={set("password")} />}
          </Field>
          <Field label="Confirm Password" error={errors["confirmPassword"]} required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} />}
          </Field>
        </div>
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>
    </AuthLayout>
  );
}
