"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { signUpSchema, type SignUpInput } from "@/lib/validation/portal";

// Sign-up without a confirmation email, whatever Supabase's "Confirm email" setting says: the server creates the
// account already confirmed (service role) and signs the person in. Admins still see
// "Email not verified" until they open a reset link or use Google (verified_accounts, 0009).

export type SignUpResult = { ok: true } | { ok: false; error: string };

export async function createAccount(input: SignUpInput): Promise<SignUpResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { name, phone, email, password } = parsed.data;

  const admin = createAdminClient();
  const { error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name, phone } });
  if (createError) {
    if (createError.code === "email_exists" || /already (been )?registered/i.test(createError.message)) {
      return { ok: false, error: "This email already has an account. Sign in instead." };
    }
    console.error("createAccount:", createError.message);
    return { ok: false, error: "Couldn't create your account. Please try again." };
  }

  // Sign in on this response: a one-time token minted by the server (nothing is emailed), exchanged for the
  // session cookies.
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const { error: sessionError } = linkError
    ? { error: linkError }
    : await (await createClient()).auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (sessionError) {
    console.error("createAccount sign-in:", sessionError.message);
    return { ok: false, error: "Your account was created, but we couldn't sign you in. Sign in with your email and password." };
  }
  return { ok: true };
}
