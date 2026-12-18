"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { getWalletCard } from "@/lib/cards";
import { isUuid } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import { syncGoogleWalletCard, type GoogleWalletSyncStatus } from "@/lib/wallet/google";

export type TemplateFormState = { error?: string; success?: string };
export type StampActionResult = {
  error?: string;
  message?: string;
  walletSync?: GoogleWalletSyncStatus;
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function parseTemplateForm(formData: FormData) {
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

  return {
    values: {
      name,
      business_name: businessName,
      description: field("description") || null,
      reward_description: rewardDescription,
      stamps_required: stampsRequired,
      ...colors,
    },
  };
}

export async function createTemplate(
  _prev: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  const admin = await requireAdmin();
  const parsed = parseTemplateForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("card_templates")
    .insert({
      ...parsed.values,
      created_by: admin.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) return { error: error.message };

  revalidatePath("/admin");
  redirect(`/admin/cards/${data.id}`);
}

export async function updateTemplate(
  templateId: string,
  _prev: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  await requireAdmin();
  if (!isUuid(templateId)) return { error: "Invalid card ID." };

  const parsed = parseTemplateForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const isActive = formData.get("is_active") === "on";
  const supabase = await createClient();
  const { error } = await supabase
    .from("card_templates")
    .update({
      ...parsed.values,
      is_active: isActive,
    })
    .eq("id", templateId);
  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath(`/admin/cards/${templateId}`);
  revalidatePath("/dashboard");
  revalidatePath(`/cards/${templateId}`);
  return { success: "Card updated." };
}

export async function deleteTemplate(templateId: string) {
  await requireAdmin();
  if (!isUuid(templateId)) throw new Error("Invalid card ID.");

  const supabase = await createClient();
  const { error } = await supabase.from("card_templates").delete().eq("id", templateId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath(`/cards/${templateId}`);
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
  revalidatePath(`/cards/${templateId}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/cards/${templateId}`);
}

export async function addStamp(cardId: string): Promise<StampActionResult> {
  await requireAdmin();
  if (!isUuid(cardId)) return { error: "Invalid card ID." };

  const card = await getWalletCard(cardId);
  if (!card) return { error: "Card not found." };

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("customer_cards")
    .update({ stamps: card.stamps + 1 })
    .eq("id", cardId)
    .eq("stamps", card.stamps)
    .select("stamps, rewards_redeemed")
    .maybeSingle<{ stamps: number; rewards_redeemed: number }>();

  if (error) return { error: error.message };
  if (!updated) return { error: "Card was updated concurrently. Please try again." };

  const walletSync = await syncGoogleWalletCard({
    ...card,
    stamps: updated.stamps,
    rewards_redeemed: updated.rewards_redeemed,
  });

  revalidatePath("/admin/scan");
  revalidatePath(`/admin/cards/${card.template_id}`);
  revalidatePath("/dashboard");
  revalidatePath(`/cards/${card.template_id}`);

  return { message: "Stamp added.", walletSync };
}

export async function redeemReward(
  cardId: string,
  expectedStampsRequired: number,
): Promise<StampActionResult> {
  await requireAdmin();
  if (!isUuid(cardId)) return { error: "Invalid card ID." };

  const card = await getWalletCard(cardId);
  if (!card) return { error: "Card not found." };
  if (card.template.stamps_required !== expectedStampsRequired) {
    return {
      error: "The stamp requirement for this card changed. Review the updated card and try again.",
    };
  }
  if (card.stamps < card.template.stamps_required) {
    return { error: "Not enough stamps to redeem this reward." };
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("customer_cards")
    .update({
      stamps: card.stamps - card.template.stamps_required,
      rewards_redeemed: card.rewards_redeemed + 1,
    })
    .eq("id", cardId)
    .eq("stamps", card.stamps)
    .eq("rewards_redeemed", card.rewards_redeemed)
    .select("stamps, rewards_redeemed")
    .maybeSingle<{ stamps: number; rewards_redeemed: number }>();

  if (error) return { error: error.message };
  if (!updated) return { error: "Card was updated concurrently. Please try again." };

  const walletSync = await syncGoogleWalletCard({
    ...card,
    stamps: updated.stamps,
    rewards_redeemed: updated.rewards_redeemed,
  });

  revalidatePath("/admin/scan");
  revalidatePath(`/admin/cards/${card.template_id}`);
  revalidatePath("/dashboard");
  revalidatePath(`/cards/${card.template_id}`);

  return { message: "Reward redeemed!", walletSync };
}
