"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { extractCardTemplateId, getSafeNextPath } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string; message?: string };

async function tryAutoClaimCard(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  destination: string,
) {
  const templateId = extractCardTemplateId(destination);
  if (!templateId) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single<{ role: string }>();
  if (profile?.role !== "customer") return;

  // Ignore duplicate (23505) or inactive-template errors; the card page handles them.
  await supabase.from("customer_cards").insert({ template_id: templateId, customer_id: userId });
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const destination = getSafeNextPath(String(formData.get("next") ?? ""));
  if (!email || !password) return { error: "Email and password are required." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  if (data.user) {
    await tryAutoClaimCard(supabase, data.user.id, destination);
  }

  redirect(destination);
}

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const destination = getSafeNextPath(String(formData.get("next") ?? ""));
  if (!fullName || !email) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const origin = (await headers()).get("origin") ?? "";
  const confirmUrl =
    destination !== "/dashboard"
      ? `${origin}/auth/confirm?next=${encodeURIComponent(destination)}`
      : `${origin}/auth/confirm`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: confirmUrl,
    },
  });
  if (error) return { error: error.message };

  // No session means the project requires email confirmation first.
  if (!data.session) {
    return { message: "Check your inbox to confirm your email, then sign in." };
  }

  if (data.user) {
    await tryAutoClaimCard(supabase, data.user.id, destination);
  }

  redirect(destination);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
