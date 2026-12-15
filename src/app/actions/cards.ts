"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type TemplateFormState = { error?: string };

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export async function createTemplate(
  _prev: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  const admin = await requireAdmin();

  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const name = field("name");
  const businessName = field("business_name");
  const rewardDescription = field("reward_description");
  const stampsRequired = Number(field("stamps_required"));
  const colors = {
    background_color: field("background_color"),
    foreground_color: field("foreground_color"),
    label_color: field("label_color"),
  };

  if (!name || !businessName || !rewardDescription) {
    return { error: "Card name, business name and reward are required." };
  }
  if (!Number.isInteger(stampsRequired) || stampsRequired < 1 || stampsRequired > 50) {
    return { error: "Stamps required must be a whole number between 1 and 50." };
  }
  if (!Object.values(colors).every((color) => HEX_COLOR.test(color))) {
    return { error: "Colors must be hex values like #1e293b." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("card_templates").insert({
    name,
    business_name: businessName,
    description: field("description") || null,
    reward_description: rewardDescription,
    stamps_required: stampsRequired,
    ...colors,
    created_by: admin.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin");
  redirect("/admin");
}

export async function claimCard(formData: FormData) {
  const profile = await requireProfile();
  const templateId = String(formData.get("template_id") ?? "");

  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_cards")
    .insert({ template_id: templateId, customer_id: profile.id });
  // 23505: the customer already holds this card, which is fine.
  if (error && error.code !== "23505") throw new Error(error.message);

  revalidatePath("/dashboard");
}
