import "server-only";
import { SignJWT, importPKCS8 } from "jose";
import type { WalletCard } from "@/lib/types";

const REQUIRED_ENV = [
  "GOOGLE_WALLET_ISSUER_ID",
  "GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_WALLET_PRIVATE_KEY",
] as const;

export function isGoogleWalletConfigured() {
  return REQUIRED_ENV.every((name) => Boolean(process.env[name]));
}

const text = (value: string) => ({ defaultValue: { language: "en-US", value } });

// Class and object ids only allow alphanumerics, ".", "_" and "-".
const toId = (issuerId: string, suffix: string) => `${issuerId}.${suffix.replace(/[^\w.-]/g, "_")}`;

// Builds a "Save to Google Wallet" link. The signed JWT carries the generic pass class and
// object, so Google creates them on first save without a separate REST call.
export async function buildGoogleSaveUrl(card: WalletCard, origin: string): Promise<string> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID!;
  const { template } = card;
  const classId = toId(issuerId, `template_${template.id}`);

  const payload = {
    iss: process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL!,
    aud: "google",
    typ: "savetowallet",
    origins: [origin],
    payload: {
      genericClasses: [{ id: classId }],
      genericObjects: [
        {
          id: toId(issuerId, `card_${card.id}`),
          classId,
          state: "ACTIVE",
          hexBackgroundColor: template.background_color,
          cardTitle: text(template.business_name),
          subheader: text("Member"),
          header: text(card.holderName),
          textModulesData: [
            {
              id: "stamps",
              header: "Stamps",
              body: `${card.stamps} / ${template.stamps_required}`,
            },
            { id: "reward", header: "Reward", body: template.reward_description },
            { id: "program", header: "Program", body: template.name },
          ],
          barcode: { type: "QR_CODE", value: card.id },
        },
      ],
    },
  };

  const privateKey = await importPKCS8(
    process.env.GOOGLE_WALLET_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    "RS256",
  );
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(privateKey);

  return `https://pay.google.com/gp/v/save/${token}`;
}
