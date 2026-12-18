export type UserRole = "admin" | "customer";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
};

export type CardTemplate = {
  id: string;
  name: string;
  business_name: string;
  description: string | null;
  reward_description: string;
  stamps_required: number;
  background_color: string;
  foreground_color: string;
  label_color: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
};

export type CustomerCard = {
  id: string;
  template_id: string;
  customer_id: string;
  stamps: number;
  rewards_redeemed: number;
  created_at: string;
};

export type CustomerCardWithTemplate = CustomerCard & {
  template: CardTemplate;
};

export type WalletCard = CustomerCardWithTemplate & {
  holderName: string;
  holderEmail?: string;
};
