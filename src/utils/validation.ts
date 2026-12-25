import { z } from "zod";

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

/** Runs a zod schema and returns either parsed data or one message per field. */
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown,
): { ok: true; data: z.output<S> } | { ok: false; errors: Record<string, string> } {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return { ok: false, errors };
}

export const emailSchema = z.string().trim().min(1, "Email is required").email("Enter a valid email address").max(255);
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .regex(/^\+?[\d\s-]{10,16}$/, "Enter a valid phone number");
export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(128);
export const requiredText = (label: string, max = 120) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);
