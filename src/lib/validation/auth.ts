import { z } from "zod";

/**
 * Shared authentication validation.
 *
 * The same schemas run in the browser (so people see problems immediately)
 * and inside every server function (so the browser is never trusted).
 * PocketBase applies its own rules on top of this, and stays authoritative.
 */

/** Shown to the user verbatim so the requirements are never a guess. */
export const PASSWORD_RULES_TEXT = "Use at least 10 characters, including a number and a letter.";

export const emailSchema = z
  .string()
  .trim()
  .min(1, { message: "Enter your email address." })
  .max(255, { message: "That email address is too long." })
  .email({ message: "Enter a valid email address, for example name@restaurant.co.za." });

export const passwordSchema = z
  .string()
  .min(10, { message: PASSWORD_RULES_TEXT })
  .max(200, { message: "That password is too long." })
  .refine((value) => /[0-9]/.test(value) && /[a-zA-Z]/.test(value), {
    message: PASSWORD_RULES_TEXT,
  });

export const mfaCodeSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{6}$/, { message: "Enter the 6 digit code from your authenticator app." });

export const loginSchema = z.object({
  email: emailSchema,
  // Login only checks that something was typed. Telling a person their own
  // existing password is "too weak" while signing in is confusing and can hint
  // at how accounts are stored.
  password: z.string().min(1, { message: "Enter your password." }).max(200),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Enter your full name." })
      .max(120, { message: "That name is too long." }),
    restaurantName: z
      .string()
      .trim()
      .min(2, { message: "Enter the restaurant name." })
      .max(160, { message: "That restaurant name is too long." }),
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Both passwords must match.",
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: passwordSchema,
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Both passwords must match.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { message: "Enter your current password." }).max(200),
    password: passwordSchema,
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Both passwords must match.",
  })
  .refine((data) => data.password !== data.currentPassword, {
    path: ["password"],
    message: "Choose a new password you have not used here.",
  });

export const mfaCodeInputSchema = z.object({ code: mfaCodeSchema });

export const mfaSetupConfirmSchema = z.object({
  handle: z.string().min(1),
  code: mfaCodeSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type MfaCodeInput = z.infer<typeof mfaCodeInputSchema>;
export type MfaSetupConfirmInput = z.infer<typeof mfaSetupConfirmSchema>;

/** Flattens a Zod error into the shape the auth forms render. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) result[key] = issue.message;
  }
  return result;
}
